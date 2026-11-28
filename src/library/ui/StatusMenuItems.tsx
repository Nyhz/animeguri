import { ContextMenu, DropdownMenu } from "radix-ui";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { LIST_STATUSES, STATUS_LABEL, STATUS_SHORTCUT } from "@/domain/status";
import { changeProgress, removeFromList, setStatus } from "@/library/actions";
import { MENU_ITEM, MENU_SEPARATOR, MENU_SHORTCUT } from "@/ui/menu";
import { StatusIcon } from "@/ui/StatusIcon";

interface StatusMenuItemsProps {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
  /** Radix tiene dos familias de menú con la misma forma: desplegable y contextual. */
  kind: "dropdown" | "context";
  /** Añade "+1 episodio" (útil en el menú contextual de las tarjetas). */
  withProgress?: boolean;
}

/** Opciones de estado de un anime, con sus atajos. Sirve para el desplegable y el clic derecho. */
export function StatusMenuItems({ media, entry, kind, withProgress }: StatusMenuItemsProps) {
  const M = kind === "dropdown" ? DropdownMenu : ContextMenu;
  return (
    <>
      {LIST_STATUSES.map((status) => (
        <M.Item
          key={status}
          className={MENU_ITEM}
          disabled={entry?.status === status}
          onSelect={() => setStatus(media, status, entry)}
        >
          <StatusIcon status={status} size="xs" filled={entry?.status === status} />
          {STATUS_LABEL[status]}
          <span className={MENU_SHORTCUT}>{STATUS_SHORTCUT[status]}</span>
        </M.Item>
      ))}
      {withProgress && (
        <>
          <M.Separator className={MENU_SEPARATOR} />
          <M.Item
            className={MENU_ITEM}
            disabled={media.episodes !== null && (entry?.progress ?? 0) >= media.episodes}
            onSelect={() => changeProgress(media, 1, entry)}
          >
            Sumar un episodio
            <span className={MENU_SHORTCUT}>+</span>
          </M.Item>
        </>
      )}
      {entry && (
        <>
          <M.Separator className={MENU_SEPARATOR} />
          <M.Item
            className={`${MENU_ITEM} text-status-dropped`}
            onSelect={() => removeFromList(media)}
          >
            Quitar de mi lista
          </M.Item>
        </>
      )}
    </>
  );
}
