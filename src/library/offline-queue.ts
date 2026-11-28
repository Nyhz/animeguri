import { useSyncExternalStore } from "react";
import { AniListError, RateLimitError } from "@/anilist/client";
import type { EntryPatch, LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { idbStorage } from "@/lib/idb-storage";
import { applyPatch, newEntry, removeEntry, upsertEntry } from "./entry-logic";

/*
 * Cola de cambios pendientes (SPEC §2.1): si AniList no responde (sin red, límite de peticiones,
 * caída), los cambios se quedan aquí, en local, y se envían solos cuando vuelve. Mientras tanto
 * la lista muestra el cambio como hecho.
 */

export type PendingOp = { kind: "save"; patch: EntryPatch } | { kind: "delete" };

export interface PendingChange {
  /** Cuenta que hizo el cambio: solo se envía con esa sesión. Sin él (versiones antiguas), con cualquiera. */
  viewerId?: number;
  media: MediaSummary;
  op: PendingOp;
  /** Sube cada vez que se le fusiona un cambio nuevo, para no borrar lo que llegó mientras se enviaba. */
  version?: number;
}

const STORAGE_KEY = "animeguri:pending-changes";
const listeners = new Set<() => void>();
// En memoria; se carga de IndexedDB al arrancar (`loadPendingQueue`) y cada cambio se escribe allí.
let queue: PendingChange[] = [];
let nextVersion = 1;

function parse(raw: string | null): PendingChange[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as PendingChange[]) : [];
  } catch {
    return [];
  }
}

/**
 * Carga la cola guardada. Se llama una vez al arrancar, antes de restaurar la sesión: la lista
 * superpone lo pendiente y el reenvío lo lee, así que tiene que estar en memoria antes.
 */
export async function loadPendingQueue(): Promise<void> {
  let saved: PendingChange[];
  try {
    saved = parse(await idbStorage.getItem(STORAGE_KEY));
  } catch {
    return; // Sin IndexedDB (tests) o sin acceso: la cola funciona solo en memoria.
  }
  // Lo que se hubiera encolado antes de terminar de cargar es más nuevo: va encima.
  let merged = saved;
  for (const change of queue) {
    const index = merged.findIndex((c) => c.media.id === change.media.id);
    merged =
      index === -1
        ? [...merged, change]
        : merged.map((c, i) => (i === index ? { ...change, op: mergeOp(c.op, change.op) } : c));
  }
  queue = merged;
  nextVersion = Math.max(nextVersion, ...queue.map((c) => (c.version ?? 0) + 1));
  persist();
}

function persist() {
  // Las escrituras de IndexedDB sobre el mismo almacén se aplican en orden.
  idbStorage.setItem(STORAGE_KEY, JSON.stringify(queue)).catch(() => {
    // Sin acceso al almacén: la cola sigue en memoria.
  });
  for (const l of listeners) l();
}

/** Un error que se arregla solo con esperar: sin red, límite de peticiones o fallo del servidor. */
export function isTransientError(error: unknown): boolean {
  if (error instanceof RateLimitError) return true;
  if (error instanceof AniListError) return error.status >= 500;
  if (error instanceof TypeError) return true; // fetch sin red
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** Combina un cambio nuevo con lo que ya hubiera pendiente para el mismo anime. */
export function mergeOp(previous: PendingOp | undefined, next: PendingOp): PendingOp {
  if (!previous || next.kind === "delete" || previous.kind === "delete") return next;
  return { kind: "save", patch: { ...previous.patch, ...next.patch } };
}

export function enqueueChange(viewerId: number, media: MediaSummary, op: PendingOp): void {
  const version = nextVersion++;
  const index = queue.findIndex((c) => c.media.id === media.id);
  if (index === -1) {
    queue = [...queue, { viewerId, media, op, version }];
  } else {
    const merged = mergeOp(queue[index]?.op, op);
    queue = queue.map((c, i) => (i === index ? { viewerId, media, op: merged, version } : c));
  }
  persist();
}

export function hasPending(mediaId: number): boolean {
  return queue.some((c) => c.media.id === mediaId);
}

export function pendingChanges(): readonly PendingChange[] {
  return queue;
}

/**
 * Quita un cambio ya enviado. Si mientras se enviaba se le fusionó otro (la versión ya no es la
 * misma), se queda en la cola para enviarse también.
 */
export function removePending(change: PendingChange): void {
  queue = queue.filter((c) => c.media.id !== change.media.id || c.version !== change.version);
  persist();
}

/** Descarta los cambios hechos con otra cuenta (no deben enviarse a la que ha entrado ahora). */
export function discardForeignPending(viewerId: number): void {
  const kept = queue.filter((c) => belongsTo(c, viewerId));
  if (kept.length === queue.length) return;
  queue = kept;
  persist();
}

function belongsTo(change: PendingChange, viewerId: number): boolean {
  return change.viewerId === undefined || change.viewerId === viewerId;
}

/** Aplica los cambios pendientes de una cuenta sobre la lista que devuelve el servidor. */
export function overlayPending(
  entries: LibraryEntry[],
  viewerId: number,
  changes = queue,
): LibraryEntry[] {
  let list = entries;
  for (const { media, op } of changes.filter((c) => belongsTo(c, viewerId))) {
    if (op.kind === "delete") {
      list = removeEntry(list, media.id);
    } else {
      const current = list.find((e) => e.mediaId === media.id);
      list = upsertEntry(list, current ? applyPatch(current, op.patch) : newEntry(media, op.patch));
    }
  }
  return list;
}

export function usePendingCount(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => queue.length,
  );
}
