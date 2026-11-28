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
import {
  discardForeignPending,
  enqueueChange,
  hasPending,
  isTransientError,
  pendingChanges,
  removePending,
} from "./offline-queue";
import { getSession, libraryKey, SESSION_EXPIRED, signInWithAniList, signOut } from "./session";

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
// Guardado de cada anime que espera turno (aún no enviado): los cambios nuevos se fusionan en él,
// así diez clics seguidos en "+1" son una petición en vuelo y otra con el resultado final.
const waiting = new Map<number, { patch: EntryPatch }>();

/** El cambio no se envía porque hay otros de este anime esperando conexión: va detrás de ellos. */
class QueuedBehindPending extends Error {}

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

/**
 * Sesión con la que guardar, o nada (con un aviso). También exige la lista cargada: sin ella no
 * se sabe si el anime ya está en la lista ni por qué episodio va, y un "+1" lo crearía de cero
 * pisando la entrada real.
 */
function activeSession() {
  const session = getSession();
  if (session.status !== "signed-in") {
    toast("Conecta tu cuenta de AniList para guardar tu lista.", {
      id: "sign-in-required",
      action: { label: "Conectar", onClick: () => void signInWithAniList() },
    });
    return null;
  }
  if (!queryClient.getQueryData(libraryKey(session.viewer.id))) {
    toast("Tu lista aún se está cargando", {
      id: "library-loading",
      description: "Espera un momento y vuelve a intentarlo.",
    });
    return null;
  }
  return session;
}

function readLibrary(viewerId: number): LibraryEntry[] {
  return queryClient.getQueryData<LibraryEntry[]>(libraryKey(viewerId)) ?? [];
}

/** Modifica la lista en caché. Si no está cargada no hace nada (no se inventa una lista). */
function writeLibrary(viewerId: number, update: (list: LibraryEntry[]) => LibraryEntry[]): void {
  queryClient.setQueryData<LibraryEntry[]>(libraryKey(viewerId), (list) => list && update(list));
}

function handleFailure(viewerId: number, error: unknown, what: string): void {
  if (error instanceof AniListError && error.isUnauthorized) {
    if (getSession().status === "signed-in") void signOut(SESSION_EXPIRED);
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
  refreshLibrary(viewerId);
}

// Recarga pendiente hasta que terminen los guardados en vuelo (si no, la lista que llegase
// podría ser anterior a ellos y los desharía en pantalla).
let refreshAfterSaves: number | null = null;

function refreshLibrary(viewerId: number): void {
  if (pending.size > 0) {
    refreshAfterSaves = viewerId;
    return;
  }
  void queryClient.invalidateQueries({ queryKey: libraryKey(viewerId) });
}

function track(mediaId: number, delta: 1 | -1): number {
  const n = (pending.get(mediaId) ?? 0) + delta;
  if (n <= 0) pending.delete(mediaId);
  else pending.set(mediaId, n);
  if (pending.size === 0 && refreshAfterSaves !== null) {
    const viewerId = refreshAfterSaves;
    refreshAfterSaves = null;
    void queryClient.invalidateQueries({ queryKey: libraryKey(viewerId) });
  }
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

  // Si ya hay cambios de este anime esperando conexión, este va detrás para respetar el orden.
  if (hasPending(media.id)) {
    enqueueChange(viewerId, media, { kind: "save", patch });
    return undo;
  }
  // Si ya hay un guardado de este anime esperando turno, este se suma a él.
  const slot = waiting.get(media.id);
  if (slot) {
    slot.patch = { ...slot.patch, ...patch };
    return undo;
  }
  const next = { patch };
  waiting.set(media.id, next);
  track(media.id, 1);
  enqueue(media.id, () => {
    if (waiting.get(media.id) === next) waiting.delete(media.id);
    // Comprobado al enviar, no al pulsar: si el cambio anterior acabó en la cola sin conexión,
    // este tiene que ir detrás de él (si no, al reenviarse la cola el progreso retrocedería).
    if (hasPending(media.id)) return Promise.reject(new QueuedBehindPending());
    return session.provider.saveEntry(media, next.patch);
  }).then(
    (saved) => {
      if (track(media.id, -1) === 0) writeLibrary(viewerId, (list) => upsertEntry(list, saved));
    },
    (error: unknown) => {
      track(media.id, -1);
      if (error instanceof QueuedBehindPending) {
        enqueueChange(viewerId, media, { kind: "save", patch: next.patch });
      } else if (isTransientError(error)) {
        enqueueChange(viewerId, media, { kind: "save", patch: next.patch });
        notifyOffline();
      } else {
        handleFailure(viewerId, error, "guardar el cambio");
      }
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

  // Los guardados posteriores no pueden fusionarse con uno anterior al borrado.
  waiting.delete(media.id);
  void queryClient.cancelQueries({ queryKey: libraryKey(viewerId) });
  if (hasPending(media.id)) {
    enqueueChange(viewerId, media, { kind: "delete" });
    return;
  }
  track(media.id, 1);
  enqueue(media.id, () =>
    hasPending(media.id)
      ? Promise.reject(new QueuedBehindPending())
      : session.provider.deleteEntry(media),
  ).then(
    () => track(media.id, -1),
    (error: unknown) => {
      track(media.id, -1);
      if (error instanceof QueuedBehindPending) {
        enqueueChange(viewerId, media, { kind: "delete" });
      } else if (isTransientError(error)) {
        enqueueChange(viewerId, media, { kind: "delete" });
        notifyOffline();
      } else {
        handleFailure(viewerId, error, "quitar el anime de la lista");
      }
    },
  );
}

// --- Cambios pendientes (sin conexión) -------------------------------------------------------

function notifyOffline(): void {
  toast("AniList no responde", {
    id: "offline",
    description: "Tus cambios se guardan aquí y se enviarán solos en cuanto vuelva la conexión.",
  });
}

let flushing = false;

/** Envía los cambios pendientes en orden. Se detiene si AniList sigue sin responder. */
export async function flushPending(): Promise<void> {
  const session = getSession();
  if (flushing || session.status !== "signed-in" || pendingChanges().length === 0) return;
  flushing = true;
  const viewerId = session.viewer.id;
  // Lo que se hizo con otra cuenta no se envía a esta.
  discardForeignPending(viewerId);
  let sent = 0;
  try {
    for (const change of [...pendingChanges()]) {
      try {
        if (change.op.kind === "save") {
          const saved = await session.provider.saveEntry(change.media, change.op.patch);
          removePending(change);
          if (!hasPending(change.media.id))
            writeLibrary(viewerId, (list) => upsertEntry(list, saved));
        } else {
          await session.provider.deleteEntry(change.media);
          removePending(change);
        }
        sent++;
      } catch (error) {
        if (isTransientError(error)) break;
        // Sesión caducada o revocada: se para sin borrar nada; se enviará al volver a conectar.
        if (error instanceof AniListError && error.isUnauthorized) {
          handleFailure(viewerId, error, "guardar los cambios pendientes");
          break;
        }
        removePending(change);
        handleFailure(viewerId, error, `guardar el cambio de ${change.media.title.display}`);
      }
    }
  } finally {
    flushing = false;
  }
  if (sent > 0 && pendingChanges().length === 0) {
    toast.success("Conexión recuperada", {
      id: "offline",
      description:
        sent === 1
          ? "Se ha guardado el cambio pendiente."
          : `Se han guardado ${sent} cambios pendientes.`,
    });
  }
}

/** Reintenta los cambios pendientes al recuperar la red y cada 30 s mientras queden. */
export function startOfflineSync(): () => void {
  const onOnline = () => void flushPending();
  window.addEventListener("online", onOnline);
  const timer = setInterval(() => {
    if (pendingChanges().length) void flushPending();
  }, 30_000);
  return () => {
    window.removeEventListener("online", onOnline);
    clearInterval(timer);
  };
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
    if (!undo) return;
    celebrate(media.id);
    openCompletion(media, undo);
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
    if (!undo) return;
    celebrate(media.id);
    openCompletion(media, undo);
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
  // Vaciarlas es el único cambio de notas que avisa: así se puede deshacer un borrado sin querer.
  const cleared = notes === "" && Boolean(current?.notes);
  saveEntry(
    media,
    current ? { notes } : { status: "planning", notes },
    cleared ? { message: "Notas borradas", toastId: `notes-${media.id}` } : {},
  );
}

export function removeFromList(media: MediaSummary): void {
  deleteEntry(media, { message: `${media.title.display} quitado de tu lista` });
}

/**
 * Cerrar sesión desde la UI. Si quedan cambios sin enviar, primero lo avisa: se guardan para esta
 * cuenta, pero se descartarían si luego se entra con otra.
 */
export function requestSignOut(): void {
  const session = getSession();
  const count =
    session.status === "signed-in"
      ? pendingChanges().filter((c) => c.viewerId === undefined || c.viewerId === session.viewer.id)
          .length
      : 0;
  if (count === 0) {
    void signOut();
    return;
  }
  toast.warning(
    count === 1
      ? "Tienes 1 cambio sin enviar a AniList"
      : `Tienes ${count} cambios sin enviar a AniList`,
    {
      id: "sign-out-pending",
      description:
        "Se enviarán cuando vuelvas a entrar con esta cuenta. Si entras con otra, se descartarán.",
      action: { label: "Cerrar sesión", onClick: () => void signOut() },
      duration: 10_000,
    },
  );
}
