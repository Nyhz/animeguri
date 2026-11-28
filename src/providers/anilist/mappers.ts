import { toFuzzyDate, toMediaSummary } from "@/catalog/media-summary";
import type { EntryPatch, LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { normalizeScore, type ScoreFormat } from "@/domain/score";
import type { ListStatus } from "@/domain/status";
import type { LibraryEntryFieldsFragment, MediaListStatus } from "@/graphql/generated/graphql";

/** Estado de AniList → estado del dominio + flag de re-visionado. */
export function fromAniListStatus(status: MediaListStatus | null | undefined): {
  status: ListStatus;
  rewatching: boolean;
} {
  switch (status) {
    case "CURRENT":
      return { status: "watching", rewatching: false };
    case "REPEATING":
      return { status: "watching", rewatching: true };
    case "COMPLETED":
      return { status: "completed", rewatching: false };
    case "PAUSED":
      return { status: "on_hold", rewatching: false };
    case "DROPPED":
      return { status: "dropped", rewatching: false };
    default:
      return { status: "planning", rewatching: false };
  }
}

/** Estado del dominio → estado de AniList. Re-ver solo existe sobre `watching`. */
export function toAniListStatus(status: ListStatus, rewatching = false): MediaListStatus {
  switch (status) {
    case "watching":
      return rewatching ? "REPEATING" : "CURRENT";
    case "completed":
      return "COMPLETED";
    case "on_hold":
      return "PAUSED";
    case "dropped":
      return "DROPPED";
    case "planning":
      return "PLANNING";
  }
}

const ANILIST_SCORE_FORMATS = new Set<string>([
  "POINT_100",
  "POINT_10_DECIMAL",
  "POINT_10",
  "POINT_5",
  "POINT_3",
]);

export function toScoreFormat(format: string | null | undefined): ScoreFormat {
  return format && ANILIST_SCORE_FORMATS.has(format) ? (format as ScoreFormat) : "POINT_10";
}

export function toLibraryEntry(
  e: LibraryEntryFieldsFragment,
  fallbackMedia?: MediaSummary,
): LibraryEntry {
  const media = e.media ? toMediaSummary(e.media) : fallbackMedia;
  if (!media) throw new Error(`La entrada ${e.id} de AniList no trae el anime`);
  return {
    mediaId: e.mediaId,
    ...fromAniListStatus(e.status),
    progress: e.progress ?? 0,
    score: normalizeScore(e.score ?? 0),
    notes: e.notes ?? "",
    startedAt: toFuzzyDate(e.startedAt),
    completedAt: toFuzzyDate(e.completedAt),
    rewatchCount: e.repeat ?? 0,
    updatedAt: (e.updatedAt ?? 0) * 1000,
    media,
  };
}

type FuzzyDateInput = { year: number | null; month: number | null; day: number | null };

const NO_DATE: FuzzyDateInput = { year: null, month: null, day: null };

/** Variables de `SaveMediaListEntry` para un patch. Los campos ausentes no se envían. */
export function toSaveVariables(mediaId: number, patch: EntryPatch) {
  return {
    mediaId,
    status:
      patch.status !== undefined ? toAniListStatus(patch.status, patch.rewatching) : undefined,
    progress: patch.progress,
    scoreRaw: patch.score !== undefined ? normalizeScore(patch.score) : undefined,
    notes: patch.notes,
    repeat: patch.rewatchCount,
    startedAt: patch.startedAt !== undefined ? (patch.startedAt ?? NO_DATE) : undefined,
    completedAt: patch.completedAt !== undefined ? (patch.completedAt ?? NO_DATE) : undefined,
  };
}
