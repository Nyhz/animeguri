import type { CSSProperties } from "react";
import { useState } from "react";
import { FORMAT_LABEL, type MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { formatCountdown } from "@/lib/time";

interface MediaCardProps {
  media: MediaSummary;
  /** Hora actual para la cuenta atrás; la pasa el padre para no tener un timer por tarjeta. */
  now: number;
}

export function MediaCard({ media, now }: MediaCardProps) {
  const [loaded, setLoaded] = useState(false);
  const accent = media.cover.color ?? undefined;
  const subtitle = [media.studio, media.format ? FORMAT_LABEL[media.format] : null]
    .filter(Boolean)
    .join(", ");

  return (
    <article className="group" style={{ "--accent": accent } as CSSProperties}>
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-lg ring-1 ring-ink-line transition-[box-shadow,transform] duration-200 group-hover:-translate-y-0.5 group-hover:ring-2 group-hover:ring-[var(--accent)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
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
        {media.nextAiring && (
          <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/95 via-ink/70 to-transparent px-2.5 pt-8 pb-2 text-xs font-medium">
            Ep {media.nextAiring.episode} en{" "}
            {formatCountdown(media.nextAiring.airingAt.getTime() - now)}
          </p>
        )}
      </div>
      <h3 className="mt-2.5 line-clamp-2 text-sm leading-snug font-medium">
        {media.title.display}
      </h3>
      {subtitle && <p className="mt-0.5 truncate text-xs text-paper-muted">{subtitle}</p>}
    </article>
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
