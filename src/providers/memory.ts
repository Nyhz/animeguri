import type { EntryPatch, LibraryEntry, Viewer } from "@/domain/library";
import type { MediaRef, MediaSummary } from "@/domain/media";
import { applyPatch, newEntry, removeEntry, upsertEntry } from "@/library/entry-logic";
import type { ListProvider } from "./types";

interface MemoryProviderOptions {
  viewer: Viewer;
  entries?: LibraryEntry[];
  /** Latencia simulada, para ver la UI optimista como con una red real. */
  latencyMs?: number;
  /** Probabilidad (0–1) de que un guardado falle, para probar el rollback. */
  failureRate?: number;
}

/** Proveedor de listas en memoria: modo demo (`pnpm demo`) y tests. */
export function createMemoryProvider(options: MemoryProviderOptions): ListProvider & {
  entries: () => LibraryEntry[];
} {
  let entries = options.entries ?? [];
  const wait = () => new Promise((r) => setTimeout(r, options.latencyMs ?? 0));
  const maybeFail = () => {
    // Sin red, falla como fallaría fetch, para probar la cola de cambios pendientes.
    if (typeof navigator !== "undefined" && !navigator.onLine)
      throw new TypeError("Sin conexión (demo)");
    if (Math.random() < (options.failureRate ?? 0)) throw new Error("Fallo simulado del modo demo");
  };

  return {
    id: "anilist",
    entries: () => entries,
    async getViewer() {
      await wait();
      return options.viewer;
    },
    async getLibrary() {
      await wait();
      return entries;
    },
    async saveEntry(media: MediaSummary, patch: EntryPatch) {
      await wait();
      maybeFail();
      const current = entries.find((e) => e.mediaId === media.id);
      const saved = current ? applyPatch(current, patch) : newEntry(media, patch);
      entries = upsertEntry(entries, saved);
      return saved;
    },
    async deleteEntry(media: MediaRef) {
      await wait();
      maybeFail();
      entries = removeEntry(entries, media.id);
    },
  };
}
