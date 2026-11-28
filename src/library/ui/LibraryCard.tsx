import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import type { CSSProperties } from "react";
import type { LibraryEntry } from "@/domain/library";
import { formatScore, type ScoreFormat } from "@/domain/score";
import { readableAccent } from "@/lib/color";
import { handleEntryShortcut } from "@/library/shortcuts";
import { coverLayoutId } from "@/ui/MediaCard";
import { EntryContextMenu } from "./EntryContextMenu";
import { ProgressStepper } from "./ProgressStepper";

interface LibraryCardProps {
  entry: LibraryEntry;
  format: ScoreFormat;
}

/** Tarjeta de la biblioteca: portada con progreso, y -/+ al pasar el ratón o con el foco. */
export function LibraryCard({ entry, format }: LibraryCardProps) {
  const { media } = entry;
  const total = media.episodes;
  const ratio = total ? Math.min(1, entry.progress / total) : entry.progress > 0 ? 1 : 0;

  return (
    <EntryContextMenu media={media} entry={entry}>
      <article
        className="group relative"
        style={{ "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties}
        onKeyDown={(e) => handleEntryShortcut(e, media, entry)}
      >
        <Link to="/anime/$id" params={{ id: media.id }} className="block rounded-lg outline-none">
          <motion.div
            layoutId={coverLayoutId(media.id)}
            className="relative aspect-[2/3] overflow-hidden rounded-lg ring-1 ring-ink-line transition-shadow group-focus-within:ring-2 group-focus-within:ring-[var(--accent)] group-hover:ring-2 group-hover:ring-[var(--accent)]"
            style={{ backgroundColor: media.cover.color ?? "var(--color-ink-raised)" }}
          >
            {media.cover.url && (
              <img
                src={media.cover.url}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                className="size-full object-cover"
              />
            )}
            {entry.score > 0 && (
              <span className="absolute top-2 right-2 rounded-md bg-ink/85 px-1.5 py-0.5 text-xs font-bold backdrop-blur-sm">
                {formatScore(entry.score, format)}
              </span>
            )}
            <span className="absolute inset-x-0 bottom-0 h-1 bg-ink/60">
              <span
                className="block h-full bg-[var(--accent)] transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${ratio * 100}%` }}
              />
            </span>
          </motion.div>
          <h3 className="mt-2.5 line-clamp-2 text-sm leading-snug font-medium">
            {media.title.display}
          </h3>
        </Link>
        <p className="mt-0.5 text-xs text-paper-muted tabular-nums group-focus-within:hidden group-hover:hidden">
          {entry.rewatching && "Re-viendo, "}
          {entry.progress} / {total ?? "?"} episodios
        </p>
        <div className="mt-1 hidden group-focus-within:block group-hover:block">
          <ProgressStepper media={media} entry={entry} size="sm" />
        </div>
      </article>
    </EntryContextMenu>
  );
}
