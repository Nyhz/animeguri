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
  /** Se ha llegado aquí desde una ficha a otra ficha: es cuando se muestra "Volver". */
  showBackLink: boolean;
  title: string | null;
}

let snapshot: PreviousPage = { title: null, canGoBack: false, showBackLink: false };

/** Fichas: anime (y sus subpáginas), personaje y staff. */
function isDetail(href: string | undefined): boolean {
  return href !== undefined && /^\/(anime|character|staff)\//.test(href);
}

function emit() {
  const previousHref = hrefByIndex.get(currentIndex - 1);
  const currentHref = hrefByIndex.get(currentIndex);
  snapshot = {
    canGoBack: previousHref !== undefined,
    showBackLink: isDetail(previousHref) && isDetail(currentHref),
    title: previousHref ? (titleByHref.get(previousHref) ?? null) : null,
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

export function goBack(): void {
  if (snapshot.canGoBack) window.history.back();
}
