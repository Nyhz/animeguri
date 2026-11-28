import { useSyncExternalStore } from "react";

// Estado global mínimo de la paleta, para abrirla desde el atajo o desde cualquier botón.
let open = false;
let initialTerm = "";
const listeners = new Set<() => void>();

/** Abre o cierra la paleta; `term` la abre ya con esa búsqueda escrita. */
export function setPaletteOpen(next: boolean, term = ""): void {
  open = next;
  initialTerm = next ? term : "";
  for (const l of listeners) l();
}

/** Término con el que se pidió abrir la paleta (se consume al abrir). */
export function takeInitialTerm(): string {
  const term = initialTerm;
  initialTerm = "";
  return term;
}

export function usePaletteOpen(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => open,
  );
}

export const IS_MAC =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
export const PALETTE_SHORTCUT = IS_MAC ? "⌘K" : "Ctrl K";
