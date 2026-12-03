import type { EntryPatch, LibraryEntry } from "@/domain/library";
import { airedEpisodes, type MediaSummary } from "@/domain/media";
import { normalizeScore } from "@/domain/score";

/** Entrada nueva para un anime que aún no está en la lista. */
export function newEntry(media: MediaSummary, patch: EntryPatch, now = Date.now()): LibraryEntry {
  return applyPatch(
    {
      mediaId: media.id,
      status: "planning",
      rewatching: false,
      progress: 0,
      score: 0,
      notes: "",
      startedAt: null,
      completedAt: null,
      rewatchCount: 0,
      updatedAt: now,
      media,
    },
    patch,
    now,
  );
}

/** Aplica un patch respetando los límites (progreso entre 0 y los episodios, nota 0–100). */
export function applyPatch(entry: LibraryEntry, patch: EntryPatch, now = Date.now()): LibraryEntry {
  const next: LibraryEntry = { ...entry, ...patch, updatedAt: now };
  next.progress = clampProgress(next.progress, entry.media.episodes);
  next.score = normalizeScore(next.score);
  if (next.status !== "watching") next.rewatching = false;
  return next;
}

export function clampProgress(progress: number, episodes: number | null): number {
  const max = episodes ?? Number.POSITIVE_INFINITY;
  return Math.max(0, Math.min(Math.round(progress), max));
}

/** Patch que deshace `patch` sobre `previous` (los valores que había antes). */
export function inversePatch(previous: LibraryEntry, patch: EntryPatch): EntryPatch {
  const inverse: Record<string, unknown> = {};
  for (const key of Object.keys(patch) as (keyof EntryPatch)[]) {
    inverse[key] = previous[key];
  }
  // El estado de AniList combina status y rewatching: se restauran juntos.
  if ("status" in patch || "rewatching" in patch) {
    inverse.status = previous.status;
    inverse.rewatching = previous.rewatching;
  }
  return inverse as EntryPatch;
}

/** Todo lo editable de una entrada, para recrearla tal cual (deshacer un borrado). */
export function fullPatch(entry: LibraryEntry): EntryPatch {
  return {
    status: entry.status,
    rewatching: entry.rewatching,
    progress: entry.progress,
    score: entry.score,
    notes: entry.notes,
    startedAt: entry.startedAt,
    completedAt: entry.completedAt,
    rewatchCount: entry.rewatchCount,
  };
}

/** Sustituye o añade la entrada en la lista. */
export function upsertEntry(list: readonly LibraryEntry[], entry: LibraryEntry): LibraryEntry[] {
  const index = list.findIndex((e) => e.mediaId === entry.mediaId);
  if (index === -1) return [entry, ...list];
  const copy = list.slice();
  copy[index] = entry;
  return copy;
}

export function removeEntry(list: readonly LibraryEntry[], mediaId: number): LibraryEntry[] {
  return list.filter((e) => e.mediaId !== mediaId);
}

/**
 * El siguiente episodio por ver, o `null` si no hay ninguno que ver ahora: completado, al día con
 * lo emitido o sin empezar a emitirse. Sin entrada en la lista, el primero.
 */
export function nextToWatch(media: MediaSummary, entry: LibraryEntry | undefined): number | null {
  if (entry?.status === "completed" && !entry.rewatching) return null;
  if (media.status === "NOT_YET_RELEASED") return null;
  const next = (entry?.progress ?? 0) + 1;
  if (media.episodes !== null && next > media.episodes) return null;
  const aired = airedEpisodes(media);
  return aired > 0 && next > aired ? null : next;
}
