import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { CSSProperties } from "react";
import type { LibraryEntry } from "@/domain/library";
import { FORMAT_LABEL } from "@/domain/media";
import { formatScore, type ScoreFormat } from "@/domain/score";
import { STATUS_LABEL } from "@/domain/status";
import { readableAccent } from "@/lib/color";
import { handleEntryShortcut } from "@/library/shortcuts";
import { MENU_CONTENT } from "@/ui/menu";
import { EntryContextMenu } from "./EntryContextMenu";
import { ProgressStepper } from "./ProgressStepper";
import { StatusDot } from "./StatusDot";
import { StatusMenuItems } from "./StatusMenuItems";

const DAY = 24 * 60 * 60 * 1000;

function formatUpdated(ms: number, now: number): string {
  const days = Math.floor((now - ms) / DAY);
  if (days <= 0) return "Hoy";
  if (days === 1) return "Ayer";
  if (days < 30) return `Hace ${days} días`;
  return new Date(ms).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
}

export const LIBRARY_ROW_GRID =
  "grid grid-cols-[minmax(0,1fr)_10rem_10rem_4rem_7rem] items-center gap-4";

export function LibraryRow({
  entry,
  format,
  now,
}: {
  entry: LibraryEntry;
  format: ScoreFormat;
  now: number;
}) {
  const { media } = entry;
  return (
    <EntryContextMenu media={media} entry={entry}>
      <li
        className={`${LIBRARY_ROW_GRID} group rounded-lg px-2 py-2 hover:bg-ink-raised/70 focus-within:bg-ink-raised/70`}
        style={{ "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties}
        onKeyDown={(e) => handleEntryShortcut(e, media, entry)}
      >
        <Link
          to="/anime/$id"
          params={{ id: media.id }}
          className="flex min-w-0 items-center gap-3 rounded outline-none"
        >
          <span
            className="block h-14 w-10 shrink-0 overflow-hidden rounded"
            style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
          >
            {media.cover.url && (
              <img
                src={media.cover.url}
                alt=""
                loading="lazy"
                className="size-full object-cover"
                draggable={false}
              />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium group-focus-within:text-[var(--accent)]">
              {media.title.display}
            </span>
            <span className="block truncate text-xs text-paper-muted">
              {[media.format && FORMAT_LABEL[media.format], media.seasonYear]
                .filter(Boolean)
                .join(", ")}
            </span>
          </span>
        </Link>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger className="inline-flex items-center gap-2 justify-self-start rounded-md px-2 py-1 text-sm hover:bg-ink-line">
            <StatusDot status={entry.status} />
            {entry.rewatching ? "Re-viendo" : STATUS_LABEL[entry.status]}
            <ChevronDown className="size-3.5 text-paper-muted" aria-hidden />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="start" sideOffset={4} className={MENU_CONTENT}>
              <StatusMenuItems media={media} entry={entry} kind="dropdown" />
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <ProgressStepper media={media} entry={entry} size="sm" />
        <span className="text-sm font-bold tabular-nums">{formatScore(entry.score, format)}</span>
        <span className="text-xs text-paper-muted">{formatUpdated(entry.updatedAt, now)}</span>
      </li>
    </EntryContextMenu>
  );
}
