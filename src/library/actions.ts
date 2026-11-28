import { toast } from "sonner";
import { AniListError } from "@/anilist/client";
import { queryClient } from "@/app/query-client";
import type { EntryPatch, LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { type ListStatus, STATUS_LABEL } from "@/domain/status";
import { UnsupportedMediaError } from "@/providers/types";
import { celebrate } from "./celebrate";
import { openCompletion } from "./completion";
import {
  applyPatch,
  fullPatch,
  inversePatch,
  newEntry,
  removeEntry,
  upsertEntry,
} from "./entry-logic";
import { getSession, libraryKey, signInWithAniList, signOut } from "./session";

/*
 * Acciones sobre la lista (SPEC §2): se aplican al momento en la caché (optimistic update),
 * se envían en segundo plano en orden por anime y cada una ofrece "Deshacer".
 */

interface SaveOptions {
  /** Mensaje del toast con "Deshacer". Sin mensaje, el cambio es silencioso. */
  message?: string;
  /** Toasts con el mismo id se sustituyen (p. ej. varios +1 seguidos). */
  toastId?: string;
}

// Cambios en vuelo por anime: se encadenan para que lleguen en orden, y solo la respuesta del
// último cambio se escribe en la caché (las anteriores pisarían el valor optimista más nuevo).
const chains = new Map<number, Promise<unknown>>();
const pending = new Map<number, number>();

function enqueue<T>(mediaId: number, task: () => Promise<T>): Promise<T> {
  const previous = chains.get(mediaId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  chains.set(mediaId, next);
  void next
    .finally(() => {
      if (chains.get(mediaId) === next) chains.delete(mediaId);
    })
    .catch(() => undefined);
  return next;
}

function activeSession() {
  const session = getSession();
  if (session.status === "signed-in") return session;
  toast("Conecta tu cuenta de AniList para guardar tu lista.", {
    id: "sign-in-required",
    action: { label: "Conectar", onClick: () => void signInWithAniList() },
  });
  return null;
}

function readLibrary(viewerId: number): LibraryEntry[] {
  return queryClient.getQueryData<LibraryEntry[]>(libraryKey(viewerId)) ?? [];
}

function writeLibrary(viewerId: number, update: (list: LibraryEntry[]) => LibraryEntry[]): void {
  queryClient.setQueryData<LibraryEntry[]>(libraryKey(viewerId), (list) => update(list ?? []));
}

function handleFailure(viewerId: number, error: unknown, what: string): void {
  if (error instanceof AniListError && error.isUnauthorized) {
    void signOut("AniList ha cerrado la sesión. Vuelve a conectar tu cuenta.");
    return;
  }
  const detail =
    error instanceof UnsupportedMediaError
      ? "Este anime no existe en tu servicio de listas."
      : error instanceof Error
        ? error.message
        : String(error);
  toast.error(`No se ha podido ${what}.`, { description: detail });
  // La caché tiene un valor optimista que no se ha guardado: se recarga la lista real.
  void queryClient.invalidateQueries({ queryKey: libraryKey(viewerId) });
}

function track(mediaId: number, delta: 1 | -1): number {
  const n = (pending.get(mediaId) ?? 0) + delta;
  if (n <= 0) pending.delete(mediaId);
  else pending.set(mediaId, n);
  return n;
}

/** Crea o modifica la entrada de un anime. Devuelve cómo deshacer el cambio (o nada sin sesión). */
export function saveEntry(
  media: MediaSummary,
  patch: EntryPatch,
  options: SaveOptions = {},
): (() => void) | undefined {
  const session = activeSession();
  if (!session) return undefined;
  const viewerId = session.viewer.id;
  void queryClient.cancelQueries({ queryKey: libraryKey(viewerId) });

  const previous = readLibrary(viewerId).find((e) => e.mediaId === media.id);
  const optimistic = previous ? applyPatch(previous, patch) : newEntry(media, patch);
  writeLibrary(viewerId, (list) => upsertEntry(list, optimistic));

  const undo = () => {
    if (previous) saveEntry(media, inversePatch(previous, patch));
    else deleteEntry(media);
  };
  if (options.message) {
    toast(options.message, { id: options.toastId, action: { label: "Deshacer", onClick: undo } });
  }

  track(media.id, 1);
  enqueue(media.id, () => session.provider.saveEntry(media, patch)).then(
    (saved) => {
      if (track(media.id, -1) === 0) writeLibrary(viewerId, (list) => upsertEntry(list, saved));
    },
    (error: unknown) => {
      track(media.id, -1);
      handleFailure(viewerId, error, "guardar el cambio");
    },
  );
  return undo;
}

/** Quita un anime de la lista. Se puede deshacer. */
export function deleteEntry(media: MediaSummary, options: { message?: string } = {}): void {
  const session = activeSession();
  if (!session) return;
  const viewerId = session.viewer.id;
  const previous = readLibrary(viewerId).find((e) => e.mediaId === media.id);
  if (!previous) return;
  writeLibrary(viewerId, (list) => removeEntry(list, media.id));

  if (options.message) {
    toast(options.message, {
      action: { label: "Deshacer", onClick: () => saveEntry(media, fullPatch(previous)) },
    });
  }

  track(media.id, 1);
  enqueue(media.id, () => session.provider.deleteEntry(media)).then(
    () => track(media.id, -1),
    (error: unknown) => {
      track(media.id, -1);
      handleFailure(viewerId, error, "quitar el anime de la lista");
    },
  );
}

// --- Acciones con nombre (las que usa la UI) -------------------------------------------------

export function setStatus(media: MediaSummary, status: ListStatus, current?: LibraryEntry): void {
  if (current?.status === status) return;
  const patch: EntryPatch = { status, rewatching: false };
  // Marcar como completado deja el progreso en el último episodio.
  if (status === "completed") {
    if (media.episodes) patch.progress = media.episodes;
    if (!current?.completedAt) patch.completedAt = today();
  }
  if (status === "watching" && !current?.startedAt) patch.startedAt = today();
  if (status === "completed") {
    const undo = saveEntry(media, patch);
    celebrate(media.id);
    if (undo) openCompletion(media, undo);
    return;
  }
  saveEntry(media, patch, {
    message: current ? `Movido a ${STATUS_LABEL[status]}` : `Añadido a ${STATUS_LABEL[status]}`,
  });
}

function today() {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}

/**
 * Suma o resta episodios, con los flujos que se adelantan al usuario (SPEC §2.5):
 * - Empezar un anime (desde fuera de la lista o desde Plan to Watch) lo pasa a Watching.
 * - Llegar al último episodio lo pasa a Completed, con su fecha, y lo celebra.
 */
export function changeProgress(media: MediaSummary, delta: number, current?: LibraryEntry): void {
  const from = current?.progress ?? 0;
  const max = media.episodes ?? Number.POSITIVE_INFINITY;
  const to = Math.max(0, Math.min(from + delta, max));
  if (to === from) return;

  const patch: EntryPatch = { progress: to };
  const status = current?.status;
  if (!current || ((status === "planning" || status === "on_hold") && delta > 0)) {
    patch.status = "watching";
    if (!current?.startedAt) patch.startedAt = today();
  }
  const finished = media.episodes !== null && to === media.episodes && status !== "completed";
  if (finished) {
    patch.status = "completed";
    patch.rewatching = false;
    if (!current?.completedAt) patch.completedAt = today();
    if (current?.rewatching) patch.rewatchCount = (current.rewatchCount ?? 0) + 1;
  }

  const total = media.episodes ? ` de ${media.episodes}` : "";
  if (finished) {
    // Terminar una serie tiene su propio momento: panel con nota, secuela y deshacer.
    toast.dismiss(`progress-${media.id}`);
    const undo = saveEntry(media, patch);
    celebrate(media.id);
    if (undo) openCompletion(media, undo);
    return;
  }
  saveEntry(media, patch, {
    message:
      patch.status === "watching" ? `Empezado: episodio ${to}${total}` : `Episodio ${to}${total}`,
    toastId: `progress-${media.id}`,
  });
}

export function setScore(
  media: MediaSummary,
  score: number,
  current?: LibraryEntry,
  options: { silent?: boolean } = {},
): void {
  if (current?.score === score) return;
  const patch: EntryPatch = current ? { score } : { status: "planning", score };
  if (options.silent) {
    saveEntry(media, patch);
    return;
  }
  saveEntry(media, patch, {
    message: score ? "Nota guardada" : "Nota borrada",
    toastId: `score-${media.id}`,
  });
}

export function setNotes(media: MediaSummary, notes: string, current?: LibraryEntry): void {
  if ((current?.notes ?? "") === notes) return;
  saveEntry(media, current ? { notes } : { status: "planning", notes });
}

export function removeFromList(media: MediaSummary): void {
  deleteEntry(media, { message: `${media.title.display} quitado de tu lista` });
}
