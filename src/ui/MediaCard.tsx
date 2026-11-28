import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { FORMAT_LABEL, type MediaSummary } from "@/domain/media";
import { STATUS_LABEL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { readableAccent } from "@/lib/color";
import { formatCountdown } from "@/lib/time";
import { setStatus } from "@/library/actions";
import { useEntry } from "@/library/hooks";
import { handleEntryShortcut } from "@/library/shortcuts";
import { EntryContextMenu } from "@/library/ui/EntryContextMenu";
import { StatusDot } from "@/library/ui/StatusDot";

interface MediaCardProps {
  media: MediaSummary;
  /** Hora actual para la cuenta atrás; la pasa el padre para no tener un timer por tarjeta. */
  now?: number;
  /** Contexto de la tarjeta encima del título: "Secuela", "Principal"… */
  label?: string | undefined;
  /** Sustituye a la línea de estudio y formato. */
  subtitle?: ReactNode;
}

/** `layoutId` compartido entre la portada de la tarjeta y la de la ficha (transición). */
export function coverLayoutId(id: number): string {
  return `cover-${id}`;
}

export function MediaCard({ media, now, label, subtitle }: MediaCardProps) {
  const [loaded, setLoaded] = useState(false);
  const accent = media.cover.color ?? undefined;
  const defaultSubtitle = [
    media.studio,
    media.format ? FORMAT_LABEL[media.format] : null,
    media.seasonYear,
  ]
    .filter(Boolean)
    .join(", ");
  const isAnime = media.type === "ANIME";
  const entry = useEntry(media.id);

  const body = (
    <>
      <motion.div
        layoutId={isAnime ? coverLayoutId(media.id) : undefined}
        className="relative aspect-[2/3] overflow-hidden rounded-lg ring-1 ring-ink-line transition-shadow duration-200 group-hover:ring-2 group-hover:ring-[var(--accent)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]"
        style={{ backgroundColor: accent ?? "var(--color-ink-raised)" }}
      >
        {media.cover.url && (
          <img
            src={media.cover.url}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={() => setLoaded(true)}
            className={cn(
              "size-full object-cover transition-opacity duration-300 motion-reduce:transition-none",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        )}
        {isAnime && entry && (
          <span
            className="absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-ink/85 py-1 pr-2.5 pl-2 text-[0.7rem] font-medium backdrop-blur-sm"
            title={`En tu lista: ${STATUS_LABEL[entry.status]}`}
          >
            <StatusDot status={entry.status} />
            {STATUS_LABEL[entry.status]}
          </span>
        )}
        {now !== undefined && media.nextAiring && (
          <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/95 via-ink/70 to-transparent px-2.5 pt-8 pb-2 text-xs font-medium">
            Ep {media.nextAiring.episode} en {formatCountdown(media.nextAiring.airingAt - now)}
          </p>
        )}
      </motion.div>
      {label && <p className="mt-2.5 text-xs font-medium text-[var(--accent)]">{label}</p>}
      <h3
        className={cn("line-clamp-2 text-sm leading-snug font-medium", label ? "mt-0.5" : "mt-2.5")}
      >
        {media.title.display}
      </h3>
      {(subtitle ?? defaultSubtitle) && (
        <p className="mt-0.5 truncate text-xs text-paper-muted">{subtitle ?? defaultSubtitle}</p>
      )}
    </>
  );

  const style = { "--accent": readableAccent(accent) ?? undefined } as CSSProperties;
  if (!isAnime) {
    // Manga y novelas solo aparecen como relación; no tienen ficha en la app.
    return (
      <article className="group opacity-80" style={style}>
        {body}
      </article>
    );
  }
  return (
    <EntryContextMenu media={media} entry={entry}>
      <article
        className="group relative"
        style={style}
        onKeyDown={(e) => handleEntryShortcut(e, media, entry)}
      >
        <Link to="/anime/$id" params={{ id: media.id }} className="block rounded-lg outline-none">
          {body}
        </Link>
        {!entry && (
          <button
            type="button"
            aria-label={`Añadir ${media.title.display} a Plan to Watch`}
            title="Añadir a Plan to Watch (P)"
            onClick={() => setStatus(media, "planning")}
            className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-ink/85 text-paper opacity-0 backdrop-blur-sm transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-[var(--accent)] hover:text-ink focus-visible:opacity-100"
          >
            <Plus className="size-4" />
          </button>
        )}
      </article>
    </EntryContextMenu>
  );
}

export function MediaCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="aspect-[2/3] rounded-lg bg-ink-raised" />
      <div className="mt-2.5 h-3.5 w-4/5 rounded bg-ink-raised" />
      <div className="mt-1.5 h-3 w-1/2 rounded bg-ink-raised" />
    </div>
  );
}

export const MEDIA_GRID = "grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-5 gap-y-8";
export const MEDIA_GRID_SMALL =
  "grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-4 gap-y-6";
