import { queryOptions, useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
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
