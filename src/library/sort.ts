import type { LibraryEntry } from "@/domain/library";
import { LIST_STATUSES, type ListStatus } from "@/domain/status";
import { createLocalStore } from "@/lib/local-store";

export const SORT_KEYS = [
  "updated",
  "title",
  "score",
  "average",
  "progress",
  "season",
  "airing",
] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABEL: Record<SortKey, string> = {
  updated: "Actualizado hace poco",
  title: "Título",
  score: "Tu nota",
  average: "Nota media",
  progress: "Progreso",
  season: "Temporada",
  airing: "Próximo episodio",
};

const byTitle = (a: LibraryEntry, b: LibraryEntry) =>
  a.media.title.display.localeCompare(b.media.title.display, "es", { sensitivity: "base" });

/** Orden de la biblioteca. Los empates se resuelven por título para que sea estable. */
export function sortEntries(entries: readonly LibraryEntry[], key: SortKey): LibraryEntry[] {
  const compare: Record<SortKey, (a: LibraryEntry, b: LibraryEntry) => number> = {
    updated: (a, b) => b.updatedAt - a.updatedAt,
    title: () => 0,
    score: (a, b) => b.score - a.score,
    average: (a, b) => (b.media.averageScore ?? -1) - (a.media.averageScore ?? -1),
    progress: (a, b) => ratio(b) - ratio(a),
    season: (a, b) => seasonValue(b) - seasonValue(a),
    // Lo que sale antes primero; lo que no se emite, al final.
    airing: (a, b) =>
      (a.media.nextAiring?.airingAt ?? Infinity) - (b.media.nextAiring?.airingAt ?? Infinity),
  };
  return [...entries].sort((a, b) => compare[key](a, b) || byTitle(a, b));
}

function ratio(e: LibraryEntry): number {
  return e.media.episodes ? e.progress / e.media.episodes : e.progress > 0 ? 0.5 : 0;
}

const SEASON_INDEX = { WINTER: 0, SPRING: 1, SUMMER: 2, FALL: 3 } as const;

function seasonValue(e: LibraryEntry): number {
  const year = e.media.seasonYear ?? 0;
  return year * 4 + (e.media.season ? SEASON_INDEX[e.media.season] : 0);
}

export interface LibraryFilters {
  airing: boolean;
  unwatched: boolean;
  format: "all" | "tv" | "movie" | "other";
}

export const NO_FILTERS: LibraryFilters = { airing: false, unwatched: false, format: "all" };

/** Episodios ya emitidos que aún no has visto. */
export function unwatchedCount(e: LibraryEntry): number {
  const aired = e.media.nextAiring
    ? e.media.nextAiring.episode - 1
    : e.media.status === "FINISHED"
      ? (e.media.episodes ?? 0)
      : 0;
  return Math.max(0, aired - e.progress);
}

export function filterEntries(entries: readonly LibraryEntry[], f: LibraryFilters): LibraryEntry[] {
  return entries.filter((e) => {
    if (f.airing && e.media.status !== "RELEASING") return false;
    if (f.unwatched && unwatchedCount(e) === 0) return false;
    const format = e.media.format;
    if (f.format === "tv" && format !== "TV" && format !== "TV_SHORT") return false;
    if (f.format === "movie" && format !== "MOVIE") return false;
    if (f.format === "other" && (format === "TV" || format === "TV_SHORT" || format === "MOVIE"))
      return false;
    return true;
  });
}

/** Orden elegido en cada lista, recordado entre sesiones. */
export const librarySort = createLocalStore<Record<ListStatus, SortKey>>(
  "animeguri:library-sort",
  Object.fromEntries(LIST_STATUSES.map((s) => [s, "updated"])) as Record<ListStatus, SortKey>,
  (v): v is Record<ListStatus, SortKey> =>
    typeof v === "object" &&
    v !== null &&
    LIST_STATUSES.every((s) =>
      (SORT_KEYS as readonly string[]).includes((v as Record<string, string>)[s] ?? ""),
    ),
);
