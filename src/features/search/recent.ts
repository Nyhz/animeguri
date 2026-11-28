import type { MediaSummary } from "@/domain/media";
import { createLocalStore } from "@/lib/local-store";

/** Lo mínimo para listar un anime visto recientemente en la paleta de búsqueda. */
export interface RecentMedia {
  id: number;
  title: string;
  coverUrl: string | null;
  color: string | null;
  detail: string;
}

const MAX_RECENT = 8;

function isRecentList(v: unknown): v is RecentMedia[] {
  return (
    Array.isArray(v) && v.every((x) => typeof x?.id === "number" && typeof x?.title === "string")
  );
}

export const recentMedia = createLocalStore<RecentMedia[]>("animeguri:recent", [], isRecentList);

export function rememberMedia(media: MediaSummary, detail: string): void {
  recentMedia.set((list) =>
    [
      {
        id: media.id,
        title: media.title.display,
        coverUrl: media.cover.url,
        color: media.cover.color,
        detail,
      },
      ...list.filter((m) => m.id !== media.id),
    ].slice(0, MAX_RECENT),
  );
}
