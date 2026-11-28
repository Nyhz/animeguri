import { useSyncExternalStore } from "react";
import { AniListError, RateLimitError } from "@/anilist/client";
import type { EntryPatch, LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { applyPatch, newEntry, removeEntry, upsertEntry } from "./entry-logic";

/*
 * Cola de cambios pendientes (SPEC §2.1): si AniList no responde (sin red, límite de peticiones,
 * caída), los cambios se quedan aquí, en local, y se envían solos cuando vuelve. Mientras tanto
 * la lista muestra el cambio como hecho.
 */

export type PendingOp = { kind: "save"; patch: EntryPatch } | { kind: "delete" };

export interface PendingChange {
  media: MediaSummary;
  op: PendingOp;
}

const STORAGE_KEY = "animeguri:pending-changes";
const listeners = new Set<() => void>();
let queue: PendingChange[] = load();

function load(): PendingChange[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as PendingChange[]) : [];
  } catch {
    return [];
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Sin espacio: la cola sigue en memoria.
  }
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

export function enqueueChange(media: MediaSummary, op: PendingOp): void {
  const index = queue.findIndex((c) => c.media.id === media.id);
  if (index === -1) {
    queue = [...queue, { media, op }];
  } else {
    const merged = mergeOp(queue[index]?.op, op);
    queue = queue.map((c, i) => (i === index ? { media, op: merged } : c));
  }
  persist();
}

export function hasPending(mediaId: number): boolean {
  return queue.some((c) => c.media.id === mediaId);
}

export function pendingChanges(): readonly PendingChange[] {
  return queue;
}

export function removePending(mediaId: number): void {
  queue = queue.filter((c) => c.media.id !== mediaId);
  persist();
}

/** Aplica los cambios pendientes sobre la lista que devuelve el servidor. */
export function overlayPending(entries: LibraryEntry[], changes = queue): LibraryEntry[] {
  let list = entries;
  for (const { media, op } of changes) {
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
