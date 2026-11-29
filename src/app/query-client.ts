import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient } from "@tanstack/react-query";
import { removeOldestQuery } from "@tanstack/react-query-persist-client";
import { AniListError, RateLimitError } from "@/anilist/client";
import { idbStorage } from "@/lib/idb-storage";

const DAY = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // El rate limit es estricto: nada de refetch por foco y datos cacheados mucho tiempo.
      staleTime: 5 * 60 * 1000,
      gcTime: 7 * DAY,
      refetchOnWindowFocus: false,
      // El cliente de AniList ya reintenta 429/5xx/red; aquí no se reintenta otra vez.
      retry: (count, error) =>
        !(error instanceof AniListError || error instanceof RateLimitError) && count < 1,
    },
  },
});

/**
 * Caché persistente entre arranques (SPEC §4), en IndexedDB: sin el límite de ~5 MB de
 * `localStorage`. Si aun así no cabe, se descartan las consultas más antiguas.
 */
export const persister = createAsyncStoragePersister({
  storage: idbStorage,
  key: "animeguri:query-cache",
  retry: removeOldestQuery,
});

export const PERSIST_MAX_AGE = 7 * DAY;

/**
 * Súbelo cuando cambie la forma de algún dato cacheado. Incluye la versión de la app: tras una
 * actualización se empieza con la caché limpia, por si el cambio de forma se olvidó aquí.
 */
export const CACHE_VERSION = `5:${__APP_VERSION__}`;
