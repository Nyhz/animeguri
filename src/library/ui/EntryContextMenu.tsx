import { ContextMenu } from "radix-ui";
import type { ReactNode } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { MENU_CONTENT } from "@/ui/menu";
import { StatusMenuItems } from "./StatusMenuItems";

interface EntryContextMenuProps {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
  children: ReactNode;
}

/** Clic derecho sobre cualquier tarjeta de anime: mover de lista, +1, quitar. */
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
          <StatusMenuItems media={media} entry={entry} kind="context" withProgress />
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
