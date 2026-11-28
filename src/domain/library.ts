import type { FuzzyDate, MediaId, MediaSummary } from "./media";
import type { Score, ScoreFormat } from "./score";
import type { ListStatus } from "./status";

/** Una entrada de la lista del usuario, independiente del proveedor. */
export interface LibraryEntry {
  mediaId: MediaId;
  status: ListStatus;
  /** Re-viendo (AniList `REPEATING`, MAL `is_rewatching`). Solo tiene sentido con `watching`. */
  rewatching: boolean;
  /** Episodios vistos. */
  progress: number;
  score: Score;
  notes: string;
  startedAt: FuzzyDate | null;
  completedAt: FuzzyDate | null;
  rewatchCount: number;
  /** Última modificación, en ms desde epoch. */
  updatedAt: number;
  /** Datos del anime para pintar la biblioteca sin pedir el catálogo. */
  media: MediaSummary;
}

/** Cambios aplicables a una entrada. Los campos ausentes no se tocan. */
export type EntryPatch = Partial<
  Pick<
    LibraryEntry,
    | "status"
    | "rewatching"
    | "progress"
    | "score"
    | "notes"
    | "startedAt"
    | "completedAt"
    | "rewatchCount"
  >
>;

/** Usuario con sesión iniciada en un proveedor de listas. */
export interface Viewer {
  id: number;
  name: string;
  avatarUrl: string | null;
  /** Escala de nota que el usuario ha elegido en su cuenta. */
  scoreFormat: ScoreFormat;
}
