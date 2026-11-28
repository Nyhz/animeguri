import { useSyncExternalStore } from "react";
import { AniListError } from "@/anilist/client";
import { ANILIST_AUTHORIZE_URL } from "@/anilist/config";
import { anilist } from "@/anilist/instance";
import { setAniListToken } from "@/anilist/token";
import { queryClient } from "@/app/query-client";
import type { Viewer } from "@/domain/library";
import { isDesktop, oauth, openInBrowser, secrets } from "@/platform/desktop";
import { createAniListProvider } from "@/providers/anilist/provider";
import type { ListProvider } from "@/providers/types";

export type Session =
  | { status: "restoring" }
  | { status: "signed-out"; error?: string }
  | { status: "signing-in" }
  | { status: "signed-in"; provider: ListProvider; viewer: Viewer; demo: boolean };

let session: Session = { status: "restoring" };
const listeners = new Set<() => void>();

function setSession(next: Session): void {
  session = next;
  for (const l of listeners) l();
}

export function getSession(): Session {
  return session;
}

export function useSession(): Session {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => session,
  );
}

export const SESSION_EXPIRED = "AniList ha cerrado la sesión. Vuelve a conectar tu cuenta.";

export function libraryKey(viewerId: number) {
  return ["library", viewerId] as const;
}

// --- Persistencia ---------------------------------------------------------------------------

const VIEWER_CACHE_KEY = "animeguri:viewer";

interface StoredToken {
  token: string;
  /** ms desde epoch. */
  expiresAt: number;
}

function parseStoredToken(raw: string | null): StoredToken | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredToken>;
    return typeof value.token === "string" && typeof value.expiresAt === "number"
      ? { token: value.token, expiresAt: value.expiresAt }
      : null;
  } catch {
    return null;
  }
}

function cachedViewer(): Viewer | null {
  try {
    const raw = localStorage.getItem(VIEWER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Viewer) : null;
  } catch {
    return null;
  }
}

// --- Ciclo de vida --------------------------------------------------------------------------

/** Restaura la sesión al arrancar. Muestra la sesión al instante con el usuario cacheado. */
export async function restoreSession(): Promise<void> {
  if (import.meta.env.VITE_DEMO === "1") {
    const { createDemoSession } = await import("./demo");
    setSession({ status: "signed-in", ...(await createDemoSession()), demo: true });
    return;
  }
  if (!isDesktop) {
    setSession({ status: "signed-out" });
    return;
  }
  try {
    const stored = parseStoredToken(await secrets.get("anilist-token"));
    if (!stored || stored.expiresAt <= Date.now()) {
      if (stored) await secrets.delete("anilist-token");
      setSession(
        stored
          ? { status: "signed-out", error: "La sesión de AniList ha caducado." }
          : { status: "signed-out" },
      );
      return;
    }
    setAniListToken(stored.token);
    const provider = createAniListProvider(anilist);
    const cached = cachedViewer();
    if (cached) setSession({ status: "signed-in", provider, viewer: cached, demo: false });
    await refreshViewer(provider);
  } catch (error) {
    if (error instanceof AniListError && error.isUnauthorized) {
      await signOut(SESSION_EXPIRED);
    } else if (session.status === "restoring") {
      // Sin red y sin usuario cacheado: no podemos mostrar la lista.
      setSession({
        status: "signed-out",
        error: `No se ha podido conectar con AniList: ${String(error)}`,
      });
    }
  }
}

async function refreshViewer(provider: ListProvider): Promise<void> {
  const viewer = await provider.getViewer();
  localStorage.setItem(VIEWER_CACHE_KEY, JSON.stringify(viewer));
  setSession({ status: "signed-in", provider, viewer, demo: false });
  // Con sesión y conexión, se envía lo que quedara pendiente de otra vez.
  const { flushPending } = await import("./actions");
  void flushPending();
}

/** Login con AniList: abre el navegador y espera el redirect en el loopback (SPEC §6). */
export async function signInWithAniList(): Promise<void> {
  if (!isDesktop) {
    setSession({
      status: "signed-out",
      error: "El inicio de sesión solo funciona en la app de escritorio.",
    });
    return;
  }
  setSession({ status: "signing-in" });
  try {
    const callback = oauth.waitCallback();
    // Deja que el servidor de loopback empiece a escuchar antes de abrir el navegador.
    await new Promise((r) => setTimeout(r, 300));
    await openInBrowser(ANILIST_AUTHORIZE_URL);
    const params = await callback;

    if (params.error) throw new Error(params.error_description ?? params.error);
    const token = params.access_token;
    if (!token) throw new Error("AniList no ha devuelto ningún token.");
    const expiresIn = Number(params.expires_in) || 365 * 24 * 60 * 60;

    await secrets.set(
      "anilist-token",
      JSON.stringify({ token, expiresAt: Date.now() + expiresIn * 1000 } satisfies StoredToken),
    );
    setAniListToken(token);
    await refreshViewer(createAniListProvider(anilist));
  } catch (error) {
    const message = String(error);
    if (message.includes("cancelled")) {
      setSession({ status: "signed-out" });
    } else if (message.includes("timeout")) {
      setSession({
        status: "signed-out",
        error: "Se ha agotado el tiempo para conectar con AniList.",
      });
    } else {
      setAniListToken(null);
      setSession({
        status: "signed-out",
        error: `No se ha podido conectar con AniList: ${message}`,
      });
    }
  }
}

export function cancelSignIn(): void {
  if (session.status === "signing-in") void oauth.cancel();
}

export async function signOut(error?: string): Promise<void> {
  // Primero lo síncrono: varias peticiones fallidas a la vez no deben cerrar la sesión dos veces.
  setAniListToken(null);
  localStorage.removeItem(VIEWER_CACHE_KEY);
  queryClient.removeQueries({ queryKey: ["library"] });
  setSession(error ? { status: "signed-out", error } : { status: "signed-out" });
  if (isDesktop) await secrets.delete("anilist-token").catch(() => undefined);
}

/**
 * Si cualquier consulta (lista o catálogo, que también lleva el token) descubre que la sesión ya
 * no vale, se cierra y se repite lo que había fallado, ya sin token.
 */
queryClient.getQueryCache().subscribe((event) => {
  if (event.type !== "updated" || event.action.type !== "error") return;
  const { error } = event.action;
  if (!(error instanceof AniListError && error.isUnauthorized)) return;
  if (session.status !== "signed-in" || session.demo) return;
  void signOut(SESSION_EXPIRED);
  void queryClient.refetchQueries({
    type: "active",
    predicate: (q) => q.state.status === "error",
  });
});
