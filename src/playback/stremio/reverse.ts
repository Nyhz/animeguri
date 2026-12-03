import { titleSimilarity } from "../match";
import {
  airingWindow,
  type Candidate,
  regularVideos,
  resolveMovie,
  type StremioMeta,
} from "./resolve";

/*
 * Lo contrario de `resolve.ts`: de una entrada de AniList y su episodio al vídeo de Stremio, para
 * abrirlo allí ("Ver en Stremio"). La serie se busca por título en el catálogo de Stremio y se
 * confirma por fechas; el episodio es el N-ésimo de los que Stremio emitió en las fechas de la
 * entrada, la misma regla que usa la ida (así un viaje de ida y vuelta da lo mismo).
 *
 * Funciones puras: quién pregunta al catálogo es `find.ts`.
 */

/** Lo que hace falta de la entrada de AniList para encontrarla en Stremio. */
export interface Target extends Omit<Candidate, "similarity"> {
  /** Títulos de la entrada (romaji, inglés, sinónimos) para comparar con el de Stremio. */
  titles: string[];
}

/** Qué abrir en Stremio. */
export type StremioLink =
  /** La ficha con ese episodio elegido: Stremio enseña sus fuentes y no reproduce nada. */
  | { kind: "episode"; imdb: string; season: number; episode: number }
  /** La serie, sin episodio elegido. */
  | { kind: "series"; imdb: string }
  | { kind: "movie"; imdb: string }
  /** No se ha encontrado: la búsqueda de Stremio con el título. */
  | { kind: "search"; query: string };

export function stremioUrl(link: StremioLink): string {
  switch (link.kind) {
    case "episode":
      return `stremio:///detail/series/${link.imdb}/${link.imdb}:${link.season}:${link.episode}`;
    case "series":
      return `stremio:///detail/series/${link.imdb}`;
    case "movie":
      return `stremio:///detail/movie/${link.imdb}/${link.imdb}`;
    case "search":
      return `stremio:///search?search=${encodeURIComponent(link.query)}`;
  }
}

const MIN_SIMILARITY = 0.6;

/**
 * La raíz de un título, sin temporada, parte ni arco: "SPY×FAMILY Part 2" → "SPY×FAMILY",
 * "Kimetsu no Yaiba: Yuukaku-hen" → "Kimetsu no Yaiba". Stremio agrupa las temporadas en una serie.
 */
export function titleRoot(title: string): string {
  let root = title.replace(/\s+/g, " ").trim();
  const patterns = [
    /\s*\([^)]*\)$/, // "(TV)"
    /\s+(?:the\s+)?final\s+season.*$/i,
    /\s+(?:season|part|cour)\s*\d+.*$/i,
    /\s+\d+(?:st|nd|rd|th)\s+(?:season|part|cour).*$/i,
    /\s+(?:ii|iii|iv|v|vi|\d)$/i,
  ];
  for (let changed = true; changed; ) {
    changed = false;
    for (const pattern of patterns) {
      const next = root.replace(pattern, "").trim();
      if (next !== root && next.length >= 2) {
        root = next;
        changed = true;
      }
    }
  }
  root = root.replace(/[\s:\-–—]+$/, "");
  // Lo que va detrás de ": " o " - " suele ser el arco o la coletilla.
  const cut = root.split(/:\s| [-–—] /)[0]?.trim();
  return cut && cut.length >= 3 ? cut : root;
}

/** Qué buscar en el catálogo de Stremio, de más a menos probable, sin repetir. */
export function catalogQueries(titles: readonly string[], max = 4): string[] {
  const out: string[] = [];
  const add = (t: string) => {
    const clean = t.replace(/\s+/g, " ").trim();
    if (clean.length >= 2 && !out.some((o) => o.toLowerCase() === clean.toLowerCase()))
      out.push(clean);
  };
  for (const t of titles) add(t);
  for (const t of titles) add(titleRoot(t));
  // Las raíces primero: con la temporada en el título, el catálogo a veces no encuentra nada.
  const roots = out.filter((q) => titles.some((t) => titleRoot(t) === q && t !== q));
  const rest = out.filter((q) => !roots.includes(q));
  return [...roots, ...rest].slice(0, max);
}

/** Un resultado de la búsqueda del catálogo de Stremio. */
export interface CatalogHit {
  imdb: string;
  name: string;
}

/** Lee la respuesta de la búsqueda (`{ metas: [{ id, name }] }`) sin fiarse de su forma. */
export function toCatalogHits(raw: unknown): CatalogHit[] {
  const metas = (raw as { metas?: unknown } | null)?.metas;
  if (!Array.isArray(metas)) return [];
  return metas.flatMap((m: unknown) => {
    const meta = m as { id?: unknown; name?: unknown } | null;
    return typeof meta?.id === "string" && /^tt\d+$/.test(meta.id) && typeof meta.name === "string"
      ? [{ imdb: meta.id, name: meta.name }]
      : [];
  });
}

/** Cuánto se parece un nombre de Stremio a la entrada (contando las raíces de sus títulos). */
export function nameSimilarity(name: string, target: Target): number {
  const names = [...target.titles, ...target.titles.map(titleRoot)];
  return Math.max(0, ...names.map((t) => titleSimilarity(name, t)));
}

/**
 * El episodio `episode` de la entrada, como temporada y episodio de Stremio: el que hace ese número
 * entre los emitidos en las fechas de la entrada. `null` si Stremio aún no lo tiene.
 */
export function stremioEpisode(
  meta: StremioMeta,
  target: Target,
  episode: number,
): { season: number; episode: number } | null {
  if (episode < 1 || (target.episodes !== null && episode > target.episodes)) return null;
  const window = airingWindow(target);
  if (!window) return null;
  const regular = regularVideos(meta);
  const inWindow = (v: StremioMeta["videos"][number]) =>
    v.released !== null && v.released >= window.start && v.released <= window.end;
  const first = regular.findIndex(inWindow);
  if (first === -1) return null;
  const video = regular[first + episode - 1];
  return video && inWindow(video) ? { season: video.season, episode: video.episode } : null;
}

/**
 * ¿Es esta serie de Stremio la de la entrada? Animación, nombre parecido y, si la entrada ya se ha
 * emitido, algún episodio en sus fechas. Devuelve una puntuación (0 = no es) para elegir entre
 * varias: pesa más tener episodios en sus fechas que el nombre.
 */
export function seriesScore(meta: StremioMeta, target: Target, now = Date.now()): number {
  if (!meta.animation) return 0;
  const similarity = nameSimilarity(meta.name, target);
  if (similarity < MIN_SIMILARITY) return 0;
  const window = airingWindow(target);
  const regular = regularVideos(meta);
  const aired = window
    ? regular.some(
        (v) => v.released !== null && v.released >= window.start && v.released <= window.end,
      )
    : false;
  if (aired) return 1 + similarity;
  // Una entrada que aún no ha empezado (o sin fechas) solo se puede reconocer por el nombre.
  const started = window !== null && window.start <= now;
  return started ? 0 : similarity >= 0.8 ? similarity : 0;
}

/** ¿Es esta película de Stremio la de la entrada? */
export function movieMatches(meta: StremioMeta, target: Target): boolean {
  const similarity = nameSimilarity(meta.name, target);
  return resolveMovie(meta, [{ ...target, similarity }]) !== null;
}
