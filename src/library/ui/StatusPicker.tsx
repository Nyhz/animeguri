import { ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { STATUS_LABEL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { MENU_CONTENT, useMenuFocusReturn } from "@/ui/menu";
import { StatusIcon, StatusPill } from "@/ui/StatusIcon";
import { Tooltip } from "@/ui/Tooltip";
import { StatusMenuItems } from "./StatusMenuItems";

interface StatusPickerProps {
  media: MediaSummary;
  entry: LibraryEntry;
  /**
   * `seal`: solo el sello; `pill`: la etiqueta de color con icono y nombre (sobre las portadas
   * del catálogo); `full`: sello y nombre con desplegable (ficha, filas).
   */
  variant?: "seal" | "pill" | "full";
}

/** Sello del estado actual que abre el menú para cambiarlo. Se estampa de nuevo al cambiar. */
export function StatusPicker({ media, entry, variant = "full" }: StatusPickerProps) {
  const label = entry.rewatching ? "Re-viendo" : STATUS_LABEL[entry.status];
  const focus = useMenuFocusReturn();
  return (
    <DropdownMenu.Root>
      <Tooltip label={variant === "seal" ? `${label}. Cambiar de lista` : "Cambiar de lista"}>
        <DropdownMenu.Trigger
          {...focus.trigger}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "inline-flex items-center gap-2.5 outline-none",
            variant === "pill" && "rounded-full focus-visible:ring-2 focus-visible:ring-paper",
            variant === "full" &&
              "h-11 rounded-full border border-ink-line bg-ink-deep/70 pr-3.5 pl-1.5 text-sm font-bold backdrop-blur-sm transition-colors hover:border-[var(--color-status)] focus-visible:border-[var(--color-status)]",
          )}
          style={{ "--color-status": `var(--color-status-${entry.status})` } as React.CSSProperties}
        >
          {variant === "pill" ? (
            <StatusPill
              status={entry.status}
              className="shadow-lg shadow-black/40 transition-transform hover:scale-105"
            />
          ) : (
            <StatusIcon status={entry.status} size="sm" pop />
          )}
          {variant === "full" && (
            <>
              {label}
              <ChevronDown className="size-4 text-paper-muted" aria-hidden />
            </>
          )}
        </DropdownMenu.Trigger>
      </Tooltip>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          {...focus.content}
          align="start"
          sideOffset={8}
          className={MENU_CONTENT}
        >
          <StatusMenuItems media={media} entry={entry} kind="dropdown" />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
