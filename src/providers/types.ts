import type { EntryPatch, LibraryEntry, Viewer } from "@/domain/library";
import type { MediaRef, MediaSummary } from "@/domain/media";

export type ListProviderId = "anilist" | "mal";

/**
 * Dónde vive la lista del usuario. La UI solo habla con la lista a través de esta interfaz
 * (SPEC §3), de modo que AniList y MyAnimeList son intercambiables.
 *
 * Todas las notas entran y salen en la escala interna 0–100; cada implementación convierte.
 */
export interface ListProvider {
  readonly id: ListProviderId;

  /** Usuario de la sesión actual. Falla si el token no es válido. */
  getViewer(signal?: AbortSignal): Promise<Viewer>;

  /** Toda la lista del usuario, en una sola carga. */
  getLibrary(signal?: AbortSignal): Promise<LibraryEntry[]>;

  /**
   * Crea o actualiza la entrada de un anime y devuelve cómo ha quedado.
   * Recibe el `MediaSummary` (con `idMal`) porque MAL necesita traducir el id y la entrada
   * devuelta incluye los datos del anime. Si el proveedor no lo tiene, lanza `UnsupportedMediaError`.
   */
  saveEntry(media: MediaSummary, patch: EntryPatch): Promise<LibraryEntry>;

  /** Quita el anime de la lista. No falla si no estaba. */
  deleteEntry(media: MediaRef): Promise<void>;
}

/** El proveedor no puede guardar este anime (p. ej. no existe en MAL). */
export class UnsupportedMediaError extends Error {
  constructor(
    readonly provider: ListProviderId,
    readonly media: MediaRef,
  ) {
    super(`${provider} no tiene el anime ${media.id}`);
    this.name = "UnsupportedMediaError";
  }
}
