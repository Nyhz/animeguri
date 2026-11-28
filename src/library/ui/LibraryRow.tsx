import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Popover } from "radix-ui";
import type { CSSProperties } from "react";
import type { LibraryEntry } from "@/domain/library";
import { FORMAT_LABEL } from "@/domain/media";
import { formatScore, type ScoreFormat } from "@/domain/score";
import { readableAccent } from "@/lib/color";
import { formatCountdown } from "@/lib/time";
import { EpisodeStrip } from "@/ui/EpisodeStrip";
import { Tooltip } from "@/ui/Tooltip";
import { CompletionStamp } from "./CompletionStamp";
import { EntryContextMenu } from "./EntryContextMenu";
import { ProgressStepper } from "./ProgressStepper";
import { ScorePicker } from "./ScorePicker";
import { StatusPicker } from "./StatusPicker";

const DAY = 24 * 60 * 60 * 1000;

function formatUpdated(ms: number, now: number): string {
  const days = Math.floor((now - ms) / DAY);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 30) return `hace ${days} días`;
  return new Date(ms).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
}

interface LibraryRowProps {
  entry: LibraryEntry;
  format: ScoreFormat;
  now: number;
}

/**
 * Fila de la biblioteca como una tira: portada grande, el color del anime tiñendo el fondo,
 * la tira de episodios a lo ancho y las acciones siempre visibles.
 */
export function LibraryRow({ entry, format, now }: LibraryRowProps) {
  const { media } = entry;
  const accent = readableAccent(media.cover.color);
  const airing = media.nextAiring;

  return (
    <EntryContextMenu media={media} entry={entry}>
      <motion.li
        layout="position"
        className="group relative flex items-center gap-5 overflow-hidden rounded-2xl border border-ink-line/60 bg-ink-raised/50 p-2.5 pr-5 transition-colors hover:border-[var(--accent)]/50 focus-within:border-[var(--accent)]/70"
        style={{ "--accent": accent ?? undefined } as CSSProperties}
      >
        {/* Tinte con el color de la portada, que se intensifica al pasar por encima. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-40 transition-opacity group-hover:opacity-70"
          style={{
            background: `linear-gradient(90deg, color-mix(in oklab, ${media.cover.color ?? "#2f2a4a"} 35%, transparent), transparent)`,
          }}
        />

        <Link
          to="/anime/$id"
          params={{ id: media.id }}
          className="relative block h-24 w-16 shrink-0 overflow-hidden rounded-lg shadow-md shadow-black/40 outline-none"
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
          <CompletionStamp mediaId={media.id} size="sm" />
        </Link>

        <div className="relative min-w-0 flex-1">
          <Tooltip label={media.title.display} whenTruncated>
            <Link
              to="/anime/$id"
              params={{ id: media.id }}
              tabIndex={-1}
              className="line-clamp-1 font-bold group-hover:text-[var(--accent)]"
            >
              {media.title.display}
            </Link>
          </Tooltip>
          <p className="mt-0.5 truncate text-xs text-paper-muted">
            {[media.format && FORMAT_LABEL[media.format], media.seasonYear, media.studio]
              .filter(Boolean)
              .join(", ")}
            {airing && (
              <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-paper/80">
                Ep {airing.episode} en {formatCountdown(airing.airingAt - now)}
              </span>
            )}
          </p>
          <EpisodeStrip
            progress={entry.progress}
            total={media.episodes}
            className="mt-3 max-w-md"
          />
        </div>

        <div className="relative flex shrink-0 items-center gap-4">
          <ProgressStepper media={media} entry={entry} size="sm" />
          <RowScore media={media} entry={entry} format={format} />
          <StatusPicker media={media} entry={entry} variant="seal" />
          <span className="w-24 text-right text-xs text-paper-muted">
            {formatUpdated(entry.updatedAt, now)}
          </span>
        </div>
      </motion.li>
    </EntryContextMenu>
  );
}

/** Tu nota en la fila; al pulsarla se abre el selector de nota en un bocadillo. */
function RowScore({
  media,
  entry,
  format,
}: {
  media: LibraryEntry["media"];
  entry: LibraryEntry;
  format: ScoreFormat;
}) {
  return (
    <Popover.Root>
      <Tooltip label={entry.score > 0 ? "Cambiar tu nota" : "Ponerle nota"}>
        <Popover.Trigger className="grid h-9 w-14 place-items-center rounded-full border border-transparent transition-colors hover:border-ink-line hover:bg-ink-deep/60 data-[state=open]:border-[var(--accent)]">
          {entry.score > 0 ? (
            <span className="font-display text-lg">{formatScore(entry.score, format)}</span>
          ) : (
            <span className="text-xs text-paper-muted">Sin nota</span>
          )}
        </Popover.Trigger>
      </Tooltip>
      <Popover.Portal>
        <Popover.Content
          side="top"
          sideOffset={8}
          // Sin foco automático: el selector previsualiza la nota del botón enfocado y parecería
          // que la nota es 1.
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="z-50 rounded-2xl border border-ink-line bg-ink-raised p-3 shadow-2xl shadow-black/60"
          style={{ "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties}
        >
          <ScorePicker media={media} entry={entry} format={format} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
