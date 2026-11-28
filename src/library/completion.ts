import { useSyncExternalStore } from "react";
import type { MediaSummary } from "@/domain/media";

/** Anime recién completado: lo muestra el panel de "lo has terminado" (nota, secuela, deshacer). */
export interface Completion {
  media: MediaSummary;
  undo: () => void;
  /** Para reabrir el panel si se completa otro anime mientras está abierto. */
  key: number;
}

let current: Completion | null = null;
let counter = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function openCompletion(media: MediaSummary, undo: () => void): void {
  current = { media, undo, key: ++counter };
  emit();
}

export function closeCompletion(): void {
  current = null;
  emit();
}

export function useCompletion(): Completion | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
