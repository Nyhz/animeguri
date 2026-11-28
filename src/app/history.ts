import { type AnyRouter, useLocation } from "@tanstack/react-router";
import { useEffect, useSyncExternalStore } from "react";

/*
 * Historial con nombre: cada entrada del historial del router (por su índice) recuerda su href y
 * el título de la página, para que el botón "Volver" diga a dónde vuelve ("← Sousou no Frieren").
 */

const hrefByIndex = new Map<number, string>();
const titleByHref = new Map<string, string>();
let currentIndex = 0;
const listeners = new Set<() => void>();
interface PreviousPage {
  /** Hay una página anterior dentro de la app. */
  canGoBack: boolean;
  /**
   * Anime del que se partió: el más reciente antes de la página actual dentro de una cadena de
   * fichas seguidas (anime → personaje → actor…). Es a donde lleva el botón "Volver".
   */
  origin: { index: number; title: string | null } | null;
}

let snapshot: PreviousPage = { canGoBack: false, origin: null };

/** Fichas: anime (y sus subpáginas), personaje y staff. */
export function isDetail(href: string | undefined): boolean {
  return href !== undefined && /^\/(anime|character|staff)\//.test(href);
}

function isAnimePage(href: string | undefined): boolean {
  return href !== undefined && /^\/anime\/\d+\/?$/.test(href);
}

/** Índice del anime de origen, recorriendo hacia atrás mientras sigan siendo fichas. */
export function findOrigin(hrefs: ReadonlyMap<number, string>, current: number): number | null {
  if (!isDetail(hrefs.get(current))) return null;
  for (let i = current - 1; i >= 0; i--) {
    const href = hrefs.get(i);
    if (!isDetail(href)) return null;
    if (isAnimePage(href)) return i;
  }
  return null;
}

function emit() {
  const originIndex = findOrigin(hrefByIndex, currentIndex);
  const originHref = originIndex !== null ? hrefByIndex.get(originIndex) : undefined;
  snapshot = {
    canGoBack: hrefByIndex.has(currentIndex - 1),
    origin:
      originIndex !== null
        ? { index: originIndex, title: originHref ? (titleByHref.get(originHref) ?? null) : null }
        : null,
  };
  for (const l of listeners) l();
}

function indexOf(state: unknown): number | null {
  const index = (state as { __TSR_index?: unknown } | undefined)?.__TSR_index;
  return typeof index === "number" ? index : null;
}

/** Empieza a seguir la navegación. Se llama una vez al arrancar. */
export function trackHistory(router: AnyRouter): () => void {
  const initial = router.state.location;
  currentIndex = indexOf(initial.state) ?? 0;
  hrefByIndex.set(currentIndex, initial.href);
  return router.subscribe("onResolved", ({ toLocation }) => {
    const index = indexOf(toLocation.state);
    currentIndex = index ?? currentIndex + 1;
    hrefByIndex.set(currentIndex, toLocation.href);
    // Una navegación nueva descarta el "adelante" que hubiera.
    for (const i of hrefByIndex.keys())
      if (i > currentIndex && index === null) hrefByIndex.delete(i);
    emit();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Página anterior dentro de la app (para el botón "Volver"). */
export function usePreviousPage() {
  return useSyncExternalStore(subscribe, () => snapshot);
}

/** Registra el título de la página actual (lo usa el botón "Volver" de la siguiente). */
export function usePageTitle(title: string | null | undefined): void {
  const href = useLocation({ select: (l) => l.href });
  useEffect(() => {
    if (!title) return;
    titleByHref.set(href, title);
    document.title = `${title} · Animeguri`;
    emit();
  }, [href, title]);
}

/** Un paso atrás (atajos de teclado y botón "atrás" del ratón). */
export function goBack(): void {
  if (snapshot.canGoBack) window.history.back();
}

/** Vuelve al anime de origen, saltando las fichas intermedias del historial. */
export function goBackToOrigin(): void {
  const origin = snapshot.origin;
  if (origin) window.history.go(origin.index - currentIndex);
}
