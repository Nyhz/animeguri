import { anilist } from "@/anilist/instance";
import { queryClient } from "@/app/query-client";
import { toFuzzyDate, toMediaSummary } from "@/catalog/media-summary";
import { compact } from "@/catalog/people";
import type { MediaSummary } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import type { StremioCandidateFieldsFragment } from "@/graphql/generated/graphql";
import { parseEpisodeTitle } from "../parse";
import type { StremioVideo } from "../types";
import {
  type Candidate,
  parseStremioId,
  pickCandidates,
  type Resolution,
  resolve,
  type SearchResult,
  type StremioMeta,
  searchNames,
  toStremioMeta,
} from "./resolve";

/*
 * Pide lo que hace falta para traducir un vídeo de Stremio a AniList (ver `resolve.ts`): la ficha
 * de la serie en el catálogo de Stremio (fechas de cada episodio) y los anime de AniList que se
 * llaman así, con sus secuelas. Una petición a cada sitio por serie, y se guarda: el resto de
 * episodios de esa serie se resuelven sin red.
 */

/** Catálogo público de Stremio (Cinemeta). Solo se le envía el id de IMDb. */
export const CINEMETA = "https://v3-cinemeta.strem.io";

export const StremioCandidateFields = graphql(`
  fragment StremioCandidateFields on Media {
    id
    idMal
    type
    title {
      userPreferred
      romaji
      english
      native
    }
    coverImage {
      extraLarge
      large
      color
    }
    bannerImage
    format
    status
    episodes
    season
    seasonYear
    averageScore
    genres
    duration
    startDate {
      year
      month
      day
    }
    endDate {
      year
      month
      day
    }
  }
`);

const FranchiseDocument = graphql(`
  query StremioFranchise($search: String!) {
    Page(page: 1, perPage: 10) {
      media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
        ...StremioCandidateFields
        synonyms
        relations {
          edges {
            relationType(version: 2)
            node {
              ...StremioCandidateFields
            }
          }
        }
      }
    }
  }
`);

/** Lo guardado de una serie de Stremio: su ficha y los anime de AniList que pueden ser. */
interface Series {
  meta: StremioMeta | null;
  candidates: Candidate[];
  media: Record<number, MediaSummary>;
}

/** Para pintarlo en "Viendo ahora" (sin estudio ni próxima emisión: la ficha los pide aparte). */
function toSummary(m: StremioCandidateFieldsFragment): MediaSummary {
  return toMediaSummary({ ...m, studios: null, nextAiringEpisode: null });
}

function toNode(m: StremioCandidateFieldsFragment): Omit<Candidate, "similarity"> {
  return {
    id: m.id,
    format: m.format ?? null,
    episodes: m.episodes ?? null,
    durationMin: m.duration ?? null,
    status: m.status ?? null,
    start: toFuzzyDate(m.startDate),
    end: toFuzzyDate(m.endDate),
  };
}

async function fetchSeries(
  type: "series" | "movie",
  imdb: string,
  hints: readonly string[],
  signal: AbortSignal,
): Promise<Series> {
  const response = await fetch(`${CINEMETA}/meta/${type}/${imdb}.json`, { signal });
  if (!response.ok) throw new Error(`El catálogo de Stremio respondió ${response.status}`);
  const body = (await response.json()) as { meta?: unknown };
  const meta = toStremioMeta(body.meta);
  // Si no es animación no hay nada que buscar en AniList.
  if (!meta?.animation) return { meta, candidates: [], media: {} };

  const names = searchNames([meta.name, ...hints]);
  for (const search of names) {
    const data = await anilist.request(FranchiseDocument, { search }, { signal });
    const media: Record<number, MediaSummary> = {};
    const results: SearchResult[] = compact(data.Page?.media).map((m) => {
      media[m.id] = toSummary(m);
      const related = compact(m.relations?.edges).flatMap((edge) => {
        const { node, relationType } = edge;
        if (node?.type !== "ANIME" || !relationType) return [];
        media[node.id] ??= toSummary(node);
        return [{ ...toNode(node), relation: relationType }];
      });
      const titles = compact([
        m.title?.romaji,
        m.title?.english,
        m.title?.native,
        ...(m.synonyms ?? []),
      ]);
      return { ...toNode(m), titles, related };
    });
    const candidates = pickCandidates(names, results);
    if (candidates.length) {
      const kept: Record<number, MediaSummary> = {};
      for (const candidate of candidates) {
        const summary = media[candidate.id];
        if (summary) kept[candidate.id] = summary;
      }
      return { meta, candidates, media: kept };
    }
  }
  return { meta, candidates: [], media: {} };
}

const HOUR = 60 * 60_000;

function seriesQuery(type: "series" | "movie", imdb: string, hints: readonly string[]) {
  return {
    // Bajo "catalog": se guarda entre arranques como el resto del catálogo.
    queryKey: ["catalog", "stremio", type, imdb] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) => fetchSeries(type, imdb, hints, signal),
    // Una serie en emisión gana episodios y temporadas: se vuelve a pedir de vez en cuando.
    staleTime: 6 * HOUR,
  };
}

export type StremioLookup =
  /** Aún se está preguntando. */
  | { status: "pending" }
  /** Se sabe qué anime y qué episodio es. */
  | { status: "found"; media: MediaSummary; episode: number }
  /** Stremio dice que no es animación: no es anime. */
  | { status: "not-anime" }
  /** No se ha podido traducir (id que no se entiende, anime que AniList no encuentra, sin red…). */
  | { status: "unknown"; reason: string };

/** Cuánto se espera antes de volver a intentar una consulta que falló. */
const RETRY_MS = 60_000;

/**
 * Qué anime y episodio de AniList es un vídeo de Stremio. No espera: contesta con lo que ya se
 * sabe y, si falta algo, lo pide por detrás (la siguiente lectura lo encontrará).
 */
export function lookupStremio(video: StremioVideo): StremioLookup {
  const id = parseStremioId(video.mediaType, video.id);
  if (!id) return { status: "unknown", reason: "identificador que no es de IMDb" };
  // El nombre del fichero suele llevar el título en romaji: sirve si el de Stremio no aparece.
  const fromFile = video.filename ? parseEpisodeTitle(video.filename)?.title : null;
  const options = seriesQuery(id.type, id.imdb, fromFile ? [fromFile] : []);
  const state = queryClient.getQueryState<Series>(options.queryKey);

  const stale = !state?.dataUpdatedAt || Date.now() - state.dataUpdatedAt > options.staleTime;
  const failedRecently = state?.status === "error" && Date.now() - state.errorUpdatedAt < RETRY_MS;
  if (stale && state?.fetchStatus !== "fetching" && !failedRecently) {
    void queryClient.prefetchQuery(options);
  }

  const series = state?.data;
  if (!series) {
    return state?.status === "error"
      ? { status: "unknown", reason: "sin respuesta del catálogo" }
      : { status: "pending" };
  }
  if (!series.meta) return { status: "unknown", reason: "Stremio no conoce ese id" };
  if (!series.meta.animation) return { status: "not-anime" };
  const resolution: Resolution | null = resolve(id, series.meta, series.candidates);
  const media = resolution ? series.media[resolution.mediaId] : undefined;
  if (!resolution || !media) return { status: "unknown", reason: "sin correspondencia en AniList" };
  return { status: "found", media, episode: resolution.episode };
}
