import { Clapperboard, LoaderCircle, Play, Search, Tv } from "lucide-react";
import { ContextMenu } from "radix-ui";
import type { ReactNode } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { stremioLabel, useStremio } from "@/playback/stremio/use-stremio";
import { MENU_CONTENT, MENU_ITEM, MENU_SEPARATOR } from "@/ui/menu";
import { StatusMenuItems } from "./StatusMenuItems";

interface EntryContextMenuProps {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
  children: ReactNode;
}

/** Clic derecho sobre cualquier tarjeta de anime: ver en Stremio, mover de lista, +1, quitar. */
export function EntryContextMenu({ media, entry, children }: EntryContextMenuProps) {
  if (media.type !== "ANIME") return children;
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content className={MENU_CONTENT}>
          <p className="truncate px-2.5 pt-1 pb-1.5 text-xs text-paper-muted">
            {media.title.display}
          </p>
          <StremioItem media={media} />
          <ContextMenu.Separator className={MENU_SEPARATOR} />
          <StatusMenuItems media={media} entry={entry} kind="context" withProgress />
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

const ICONS = { episode: Play, series: Tv, movie: Clapperboard, search: Search } as const;

/**
 * "Ver en Stremio". Solo existe con el menú abierto, así que la búsqueda en el catálogo de Stremio
 * se hace al abrirlo (una vez por anime: luego queda guardada), nunca por cada tarjeta.
 */
function StremioItem({ media }: { media: MediaSummary }) {
  const { action, pending, open } = useStremio(media);
  const Icon = pending ? LoaderCircle : ICONS[action.link.kind];
  return (
    <ContextMenu.Item className={MENU_ITEM} onSelect={() => void open()}>
      <span className="grid size-5 place-items-center rounded-md bg-[#7b5bf5] text-white">
        <Icon
          className={pending ? "size-3 animate-spin motion-reduce:animate-none" : "size-3"}
          strokeWidth={3}
          aria-hidden
        />
      </span>
      Ver en Stremio
      <span className="ml-auto text-xs text-paper-muted">
        {pending ? "…" : stremioLabel(action)}
      </span>
    </ContextMenu.Item>
  );
}
