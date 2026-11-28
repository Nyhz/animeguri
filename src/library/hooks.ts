import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import type { LibraryEntry } from "@/domain/library";
import { LIST_STATUSES, type ListStatus } from "@/domain/status";
import type { ListProvider } from "@/providers/types";
import { overlayPending } from "./offline-queue";
import { libraryKey, useSession } from "./session";
import { unwatchedCount } from "./sort";

export function libraryQuery(provider: ListProvider, viewerId: number) {
  return queryOptions({
    queryKey: libraryKey(viewerId),
    // Lo pendiente de guardar (sin conexión) se superpone a lo que dice el servidor.
    queryFn: async ({ signal }) => overlayPending(await provider.getLibrary(signal), viewerId),
    // La lista solo cambia desde esta app (o desde anilist.co): se refresca al arrancar.
    staleTime: 10 * 60 * 1000,
  });
}

/** Biblioteca del usuario con sesión, transformada con `select` (memoizado por TanStack Query). */
function useLibrarySelect<T>(select: (entries: LibraryEntry[]) => T) {
  const session = useSession();
  const signedIn = session.status === "signed-in";
  return useQuery({
    ...(signedIn
      ? libraryQuery(session.provider, session.viewer.id)
      : { queryKey: libraryKey(-1), queryFn: () => [] as LibraryEntry[] }),
    enabled: signedIn,
    select,
  });
}

const identity = (entries: LibraryEntry[]) => entries;

export function useLibrary() {
  return useLibrarySelect(identity);
}

/** Entrada de un anime en la lista, o `undefined` si no está. */
export function useEntry(mediaId: number): LibraryEntry | undefined {
  const select = useCallback(
    (entries: LibraryEntry[]) => entries.find((e) => e.mediaId === mediaId),
    [mediaId],
  );
  return useLibrarySelect(select).data;
}

function countByStatus(entries: LibraryEntry[]): Record<ListStatus, number> {
  const counts = Object.fromEntries(LIST_STATUSES.map((s) => [s, 0])) as Record<ListStatus, number>;
  for (const e of entries) counts[e.status] += 1;
  return counts;
}

export function useStatusCounts(): Record<ListStatus, number> | undefined {
  return useLibrarySelect(countByStatus).data;
}

/** Mapa mediaId → estado, para marcar en las tarjetas del catálogo lo que ya está en la lista. */
function statusMap(entries: LibraryEntry[]): Map<number, ListStatus> {
  return new Map(entries.map((e) => [e.mediaId, e.status]));
}

export function useStatusMap(): Map<number, ListStatus> | undefined {
  return useLibrarySelect(statusMap).data;
}

/** Cuántos anime que estás viendo tienen episodios emitidos sin ver (aviso del calendario). */
function freshCount(entries: LibraryEntry[]): number {
  return entries.filter((e) => e.status === "watching" && unwatchedCount(e) > 0).length;
}

export function useFreshCount(): number {
  return useLibrarySelect(freshCount).data ?? 0;
}

/** El próximo episodio que se emite de algo de tu lista (ms epoch), o nada. */
function nextAiringAt(entries: LibraryEntry[]): number | null {
  const now = Date.now();
  let next: number | null = null;
  for (const e of entries) {
    const at = e.media.nextAiring?.airingAt;
    if (at !== undefined && at > now && (next === null || at < next)) next = at;
  }
  return next;
}

/** Margen para que AniList haya pasado ya al episodio siguiente. */
const AIRING_GRACE_MS = 3 * 60_000;
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/**
 * Recarga la lista cuando se emite un episodio de algo que tienes en ella: así "episodios
 * nuevos" (raíl, calendario, filtros) sube sin esperar a reiniciar la app. Una petición por
 * emisión, no un sondeo.
 */
export function useAiringRefresh(): void {
  const session = useSession();
  const queryClient = useQueryClient();
  const nextAt = useLibrarySelect(nextAiringAt).data ?? null;
  const viewerId = session.status === "signed-in" ? session.viewer.id : null;
  useEffect(() => {
    if (nextAt === null || viewerId === null) return;
    const delay = Math.min(nextAt - Date.now() + AIRING_GRACE_MS, MAX_TIMEOUT_MS);
    const timer = setTimeout(
      () => void queryClient.invalidateQueries({ queryKey: libraryKey(viewerId) }),
      Math.max(0, delay),
    );
    return () => clearTimeout(timer);
  }, [nextAt, viewerId, queryClient]);
}
