import type { FuzzyDate } from "@/domain/media";
import { titleSimilarity } from "../match";

/*
 * Traduce lo que Stremio dice que reproduce (`tt13706018:1:13`: serie de IMDb, temporada,
 * episodio) a una entrada de AniList y su número de episodio. No valen los números tal cual:
 * Stremio agrupa en una "temporada 1" de 25 episodios lo que en AniList son "SPY×FAMILY" (12) y
 * "SPY×FAMILY Part 2" (13).
 *
 * Se resuelve por fechas, sin tablas de correspondencias: el catálogo de Stremio da la fecha de
 * emisión de cada episodio y AniList da cuándo empezó y acabó cada entrada. El episodio es de la
 * entrada que se emitía ese día, y su número es su posición entre los que se emitieron en ella.
 *
 * Funciones puras: quién pide los datos a Stremio y a AniList es `lookup.ts`.
 */

/** Identificador de vídeo de Stremio, ya separado. */
export interface StremioId {
  type: "series" | "movie";
  /** Id de IMDb (`tt13706018`). */
  imdb: string;
  season: number | null;
  episode: number | null;
}

/** Solo se entienden los identificadores de IMDb (los únicos vistos con Stremio 5). */
export function parseStremioId(mediaType: string, id: string): StremioId | null {
  const [imdb, season, episode] = id.split(":");
  if (!imdb || !/^tt\d+$/.test(imdb)) return null;
  if (mediaType === "movie" && season === undefined) {
    return { type: "movie", imdb, season: null, episode: null };
  }
  const s = Number(season);
  const e = Number(episode);
  if (!Number.isInteger(s) || !Number.isInteger(e) || s < 0 || e < 1) return null;
  return { type: "series", imdb, season: s, episode: e };
}

/** Lo que hace falta de la ficha de una serie o película en el catálogo de Stremio. */
export interface StremioMeta {
  name: string;
  /** IMDb la clasifica como animación. Si no, no es anime (el One Piece de imagen real). */
  animation: boolean;
  /** Duración de un episodio (o de la película), en minutos. */
  runtimeMin: number | null;
  year: number | null;
  videos: { season: number; episode: number; released: number | null }[];
}

/** Lee la ficha del catálogo de Stremio (Cinemeta) sin fiarse de su forma. */
export function toStremioMeta(raw: unknown): StremioMeta | null {
  if (typeof raw !== "object" || raw === null) return null;
  const m = raw as Record<string, unknown>;
  if (typeof m.name !== "string" || !m.name) return null;
  const genres = [m.genres, m.genre].flatMap((g) => (Array.isArray(g) ? g : []));
  const int = (v: unknown) => {
    const n = Number.parseInt(String(v ?? ""), 10);
    return Number.isFinite(n) ? n : null;
  };
  const videos = (Array.isArray(m.videos) ? m.videos : []).flatMap((v: unknown) => {
    const video = v as Record<string, unknown> | null;
    const season = Number(video?.season);
    const episode = Number(video?.episode ?? video?.number);
    if (!Number.isInteger(season) || !Number.isInteger(episode)) return [];
    const released = typeof video?.released === "string" ? Date.parse(video.released) : Number.NaN;
    return [{ season, episode, released: Number.isFinite(released) ? released : null }];
  });
  return {
    name: m.name,
    animation: genres.some((g) => typeof g === "string" && g.toLowerCase() === "animation"),
    runtimeMin: int(m.runtime),
    year: int(m.releaseInfo) ?? int(m.year),
    videos,
  };
}

/** Un anime de AniList que podría ser lo que se reproduce. */
export interface Candidate {
  id: number;
  format: string | null;
  episodes: number | null;
  durationMin: number | null;
  status: string | null;
  start: FuzzyDate | null;
  end: FuzzyDate | null;
  /** Cuánto se parece su título al de Stremio (0 si entra solo por ser secuela de otro). */
  similarity: number;
}

/** Resultado de buscar en AniList, con lo justo para elegir. */
export interface SearchResult extends Omit<Candidate, "similarity"> {
  titles: string[];
  related: (Omit<Candidate, "similarity"> & { relation: string })[];
}

/** Relaciones que mantienen dentro de la misma franquicia. */
const FRANCHISE = new Set([
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "SIDE_STORY",
  "ALTERNATIVE",
  "SPIN_OFF",
  "SUMMARY",
  "COMPILATION",
  "CONTAINS",
]);

const MIN_SIMILARITY = 0.6;

/**
 * Variantes de un nombre para buscarlo en AniList: Stremio escribe "sû" donde AniList escribe
 * "suu", y añade coletillas como ": The Movie".
 */
export function searchNames(names: readonly (string | null | undefined)[]): string[] {
  const out: string[] = [];
  const add = (v: string) => {
    const clean = v.replace(/\s+/g, " ").trim();
    if (clean.length >= 2 && !out.includes(clean)) out.push(clean);
  };
  for (const name of names) {
    if (!name) continue;
    add(name);
    add(
      name
        .replace(/[ûū]/g, "uu")
        .replace(/[ôō]/g, "ou")
        .replace(/[ÛŪ]/g, "Uu")
        .replace(/[ÔŌ]/g, "Ou"),
    );
    add(name.normalize("NFKD").replace(/[̀-ͯ]/g, ""));
    add(name.replace(/\s*[:\-–—]?\s*\(?the movie\)?.*$/i, ""));
  }
  return out;
}

/** De lo que devuelve la búsqueda, lo que se parece al nombre y el resto de su franquicia. */
export function pickCandidates(
  names: readonly string[],
  results: readonly SearchResult[],
): Candidate[] {
  const byId = new Map<number, Candidate>();
  for (const result of results) {
    const similarity = Math.max(
      0,
      ...names.flatMap((n) => result.titles.map((t) => titleSimilarity(n, t))),
    );
    if (similarity < MIN_SIMILARITY) continue;
    const { titles: _titles, related, ...candidate } = result;
    byId.set(result.id, { ...candidate, similarity });
    for (const { relation, ...node } of related) {
      if (FRANCHISE.has(relation) && !byId.has(node.id))
        byId.set(node.id, { ...node, similarity: 0 });
    }
  }
  return [...byId.values()];
}

export interface Resolution {
  mediaId: number;
  episode: number;
}

const DAY = 24 * 60 * 60_000;
/** Margen entre la fecha de Stremio (UTC) y la de AniList (día de emisión en Japón). */
const TOLERANCE = 2 * DAY;
const SERIES_FORMATS = new Set(["TV", "TV_SHORT", "ONA"]);

function dateOf(d: FuzzyDate | null): number | null {
  return d?.month && d.day ? Date.UTC(d.year, d.month - 1, d.day) : null;
}

/** ¿Encaja la duración de AniList con la de Stremio? (descarta mini-animes y recopilaciones) */
function runtimeFits(candidate: Candidate, runtimeMin: number | null): boolean {
  if (!runtimeMin || !candidate.durationMin) return true;
  return candidate.durationMin >= runtimeMin * 0.6 && candidate.durationMin <= runtimeMin * 1.7;
}

/**
 * Fechas en las que se emitió una entrada de serie (con margen), o `null` si no es una serie o no
 * se sabe cuándo empezó. En emisión, sigue abierta; sin fecha de fin, se estima por sus episodios.
 */
export function airingWindow(
  candidate: Omit<Candidate, "similarity">,
): { start: number; end: number } | null {
  if (!candidate.format || !SERIES_FORMATS.has(candidate.format)) return null;
  const start = dateOf(candidate.start);
  if (start === null) return null;
  const end =
    dateOf(candidate.end) ??
    (candidate.status === "RELEASING"
      ? Number.POSITIVE_INFINITY
      : start + ((candidate.episodes ?? 13) + 2) * 7 * DAY);
  return { start: start - TOLERANCE, end: end + TOLERANCE };
}

/** Episodios normales de Stremio (sin especiales), en orden de temporada y episodio. */
export function regularVideos(meta: StremioMeta): StremioMeta["videos"] {
  return meta.videos
    .filter((v) => v.season > 0)
    .sort((a, b) => a.season - b.season || a.episode - b.episode);
}

/** El episodio `season`×`episode` de Stremio, como entrada y episodio de AniList. */
export function resolveSeries(
  meta: StremioMeta,
  candidates: readonly Candidate[],
  season: number,
  episode: number,
): Resolution | null {
  // Los especiales (temporada 0) no se pueden situar por fechas con garantías.
  if (!meta.animation || season < 1) return null;
  const regular = regularVideos(meta);
  const targetIndex = regular.findIndex((v) => v.season === season && v.episode === episode);
  const aired = regular[targetIndex]?.released ?? null;
  if (aired === null) return null;

  let best: { resolution: Resolution; cost: number; start: number } | null = null;
  for (const candidate of candidates) {
    const window = airingWindow(candidate);
    if (!window) continue;
    const { start, end } = window;
    if (aired < start || aired > end) continue;

    // Los episodios de Stremio que caen en las fechas de esta entrada, por su orden.
    const inWindow = (v: (typeof regular)[number]) =>
      v.released !== null && v.released >= start && v.released <= end;
    const first = regular.findIndex(inWindow);
    const last = regular.findLastIndex(inWindow);
    const number = targetIndex - first + 1;
    if (number < 1 || (candidate.episodes !== null && number > candidate.episodes)) continue;

    const count = last - first + 1;
    // Cuanto más se parezca el número de episodios emitidos al de la entrada, mejor.
    const surplus = candidate.episodes !== null ? Math.max(0, count - candidate.episodes) : 0;
    const missing =
      candidate.episodes !== null && candidate.status === "FINISHED"
        ? Math.max(0, candidate.episodes - count)
        : 0;
    const cost =
      surplus +
      missing +
      (runtimeFits(candidate, meta.runtimeMin) ? 0 : 50) +
      (candidate.format === "TV" ? 0 : 1);
    if (!best || cost < best.cost || (cost === best.cost && start > best.start)) {
      best = { resolution: { mediaId: candidate.id, episode: number }, cost, start };
    }
  }
  return best?.resolution ?? null;
}

/** Una película de Stremio, como entrada de AniList (episodio 1). */
export function resolveMovie(
  meta: StremioMeta,
  candidates: readonly Candidate[],
): Resolution | null {
  if (!meta.animation) return null;
  const options = candidates
    .filter((c) => c.similarity >= MIN_SIMILARITY && c.format === "MOVIE")
    // Stremio da el año del estreno fuera de Japón, que puede ir un par de años por detrás.
    .filter(
      (c) =>
        !meta.year || !c.start || (c.start.year >= meta.year - 3 && c.start.year <= meta.year + 1),
    )
    .filter((c) => {
      if (!meta.runtimeMin || !c.durationMin) return true;
      return Math.abs(c.durationMin - meta.runtimeMin) <= Math.max(15, meta.runtimeMin * 0.2);
    })
    .sort((a, b) => b.similarity - a.similarity);
  const best = options[0];
  return best ? { mediaId: best.id, episode: 1 } : null;
}

export function resolve(
  id: StremioId,
  meta: StremioMeta,
  candidates: readonly Candidate[],
): Resolution | null {
  if (id.type === "movie") return resolveMovie(meta, candidates);
  if (id.season === null || id.episode === null) return null;
  return resolveSeries(meta, candidates, id.season, id.episode);
}
