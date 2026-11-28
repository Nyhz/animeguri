import { ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { STATUS_LABEL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { MENU_CONTENT } from "@/ui/menu";
import { StatusIcon } from "@/ui/StatusIcon";
import { Tooltip } from "@/ui/Tooltip";
import { StatusMenuItems } from "./StatusMenuItems";

interface StatusPickerProps {
  media: MediaSummary;
  entry: LibraryEntry;
  /** `seal`: solo el sello (tarjetas); `full`: sello y nombre (ficha, filas). */
  variant?: "seal" | "full";
}

/** Sello del estado actual que abre el menú para cambiarlo. Se estampa de nuevo al cambiar. */
export function StatusPicker({ media, entry, variant = "full" }: StatusPickerProps) {
  const label = entry.rewatching ? "Re-viendo" : STATUS_LABEL[entry.status];
  return (
    <DropdownMenu.Root>
      <Tooltip label={variant === "seal" ? `${label}. Cambiar de lista` : "Cambiar de lista"}>
        <DropdownMenu.Trigger
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "inline-flex items-center gap-2.5 outline-none",
            variant === "full" &&
              "h-11 rounded-full border border-ink-line bg-ink-deep/70 pr-3.5 pl-1.5 text-sm font-bold backdrop-blur-sm transition-colors hover:border-[var(--color-status)] focus-visible:border-[var(--color-status)]",
          )}
          style={{ "--color-status": `var(--color-status-${entry.status})` } as React.CSSProperties}
        >
          <StatusIcon status={entry.status} size={variant === "full" ? "sm" : "sm"} pop />
          {variant === "full" && (
            <>
              {label}
              <ChevronDown className="size-4 text-paper-muted" aria-hidden />
            </>
          )}
        </DropdownMenu.Trigger>
      </Tooltip>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={8} className={MENU_CONTENT}>
          <StatusMenuItems media={media} entry={entry} kind="dropdown" />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
