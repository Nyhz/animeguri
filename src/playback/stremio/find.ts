import { queryOptions } from "@tanstack/react-query";
import { queryClient } from "@/app/query-client";
import { mediaDetailQuery } from "@/catalog/media-detail";
import { compact } from "@/catalog/people";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { nextToWatch } from "@/library/entry-logic";
import { CINEMETA } from "./lookup";
import { type StremioMeta, toStremioMeta } from "./resolve";
import {
  catalogQueries,
  movieMatches,
  nameSimilarity,
  type StremioLink,
  seriesScore,
  stremioEpisode,
  type Target,
  toCatalogHits,
} from "./reverse";

/*
 * Busca un anime de AniList en el catálogo de Stremio (Cinemeta) para abrirlo allí (ver
 * `reverse.ts`). Al catálogo solo se le envía el título; las fechas de la entrada salen de su ficha
 * de AniList (la misma petición que la página del anime, así que casi siempre ya está guardada).
 * Se guarda por anime: el episodio se calcula sin red cada vez que cambia el progreso.
 */

export type StremioMatch =
  | { kind: "series"; imdb: string; meta: StremioMeta; target: Target }
  | { kind: "movie"; imdb: string }
  | { kind: "none" };

const SERIES_FORMATS = new Set(["TV", "TV_SHORT", "ONA"]);
/** Resultados de cada búsqueda que se miran a fondo (cada uno es una petición de su ficha). */
const HITS_PER_QUERY = 3;
const HOUR = 60 * 60_000;

/** ¿Se puede buscar en Stremio? Solo series y películas: los OVA y especiales van a la búsqueda. */
export function searchableInStremio(media: MediaSummary): boolean {
  return media.format === "MOVIE" || (media.format !== null && SERIES_FORMATS.has(media.format));
}

async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`El catálogo de Stremio respondió ${response.status}`);
  return response.json();
}

async function find(media: MediaSummary, signal: AbortSignal): Promise<StremioMatch> {
  if (!searchableInStremio(media)) return { kind: "none" };
  const type = media.format === "MOVIE" ? "movie" : "series";
  const detail = await queryClient.query(mediaDetailQuery(media.id));
  const titles = compact([media.title.romaji, media.title.english]);
  const target: Target = {
    id: media.id,
    format: media.format,
    episodes: media.episodes,
    durationMin: detail.duration,
    status: media.status,
    start: detail.startDate,
    end: detail.endDate,
    titles: [...titles, ...detail.synonyms],
  };
  // Si la entrada lleva el nombre de un arco, la anterior de la franquicia da el de la serie.
  const family = detail.relations
    .filter((r) => r.relation === "PREQUEL" || r.relation === "PARENT")
    .flatMap((r) => compact([r.media.title.romaji, r.media.title.english]));

  const seen = new Set<string>();
  let best: { score: number; imdb: string; meta: StremioMeta } | null = null;
  for (const query of catalogQueries([...titles, ...family])) {
    const search = `${CINEMETA}/catalog/${type}/top/search=${encodeURIComponent(query)}.json`;
    const hits = toCatalogHits(await getJson(search, signal))
      .filter((h) => !seen.has(h.imdb) && nameSimilarity(h.name, target) >= 0.6)
      .slice(0, HITS_PER_QUERY);
    for (const hit of hits) {
      seen.add(hit.imdb);
      const body = (await getJson(`${CINEMETA}/meta/${type}/${hit.imdb}.json`, signal)) as {
        meta?: unknown;
      } | null;
      const meta = toStremioMeta(body?.meta);
      if (!meta) continue;
      if (type === "movie") {
        if (movieMatches(meta, target)) return { kind: "movie", imdb: hit.imdb };
        continue;
      }
      const score = seriesScore(meta, target);
      if (score > (best?.score ?? 0)) best = { score, imdb: hit.imdb, meta };
    }
    // Con episodios en las fechas de la entrada ya no hace falta seguir buscando.
    if (best && best.score > 1) break;
  }
  return best ? { kind: "series", imdb: best.imdb, meta: best.meta, target } : { kind: "none" };
}

export function stremioMatchQuery(media: MediaSummary) {
  return queryOptions({
    // Bajo "catalog": se guarda entre arranques como el resto del catálogo.
    queryKey: ["catalog", "stremio", "match", media.id] as const,
    queryFn: ({ signal }) => find(media, signal),
    // Una serie en emisión gana episodios en Stremio: se vuelve a mirar de vez en cuando.
    staleTime: 6 * HOUR,
    retry: 1,
  });
}

/** Qué abrir en Stremio y, si es un episodio, cuál es en AniList (para decirlo en el botón). */
export interface StremioAction {
  link: StremioLink;
  episode: number | null;
}

/**
 * El siguiente episodio sin ver; si no hay ninguno por ver o Stremio aún no lo tiene, la serie; si
 * no se ha encontrado, la búsqueda de Stremio con el título.
 */
export function stremioAction(
  media: MediaSummary,
  entry: LibraryEntry | undefined,
  match: StremioMatch | undefined,
): StremioAction {
  const query = media.title.english ?? media.title.romaji ?? media.title.display;
  if (!match || match.kind === "none") return { link: { kind: "search", query }, episode: null };
  if (match.kind === "movie") return { link: { kind: "movie", imdb: match.imdb }, episode: null };
  const next = nextToWatch(media, entry);
  const video = next === null ? null : stremioEpisode(match.meta, match.target, next);
  return video
    ? { link: { kind: "episode", imdb: match.imdb, ...video }, episode: next }
    : { link: { kind: "series", imdb: match.imdb }, episode: null };
}
