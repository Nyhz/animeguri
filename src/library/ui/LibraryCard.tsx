import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import type { CSSProperties } from "react";
import type { LibraryEntry } from "@/domain/library";
import { formatScore, type ScoreFormat } from "@/domain/score";
import { readableAccent } from "@/lib/color";
import { formatCountdown } from "@/lib/time";
import { EpisodeStrip } from "@/ui/EpisodeStrip";
import { coverLayoutId, handOffCover } from "@/ui/MediaCard";
import { TiltCover } from "@/ui/TiltCover";
import { Tooltip } from "@/ui/Tooltip";
import { CompletionStamp } from "./CompletionStamp";
import { EntryContextMenu } from "./EntryContextMenu";
import { ProgressStepper } from "./ProgressStepper";
import { StatusPicker } from "./StatusPicker";

interface LibraryCardProps {
  entry: LibraryEntry;
  format: ScoreFormat;
  now: number;
}

/**
 * Tarjeta de la biblioteca: la portada manda. Se inclina con el ratón, lleva la tira de episodios
 * y, al pasar por encima o con el foco, una píldora con -/+ y el sello para cambiar de lista.
 */
export function LibraryCard({ entry, format, now }: LibraryCardProps) {
  const { media } = entry;
  const airing = media.nextAiring;
  const behind = airing ? airing.episode - 1 - entry.progress : 0;

  return (
    <EntryContextMenu media={media} entry={entry}>
      <motion.article
        layout="position"
        className="group relative"
        style={{ "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties}
      >
        <div className="relative">
          <Link
            to="/anime/$id"
            params={{ id: media.id }}
            onClick={() => handOffCover(media)}
            className="block rounded-xl outline-none"
          >
            <TiltCover
              layoutId={coverLayoutId(media.id)}
              className="aspect-[2/3] rounded-xl shadow-lg shadow-black/40 ring-1 ring-white/5 transition-shadow group-has-[:focus-visible]:ring-2 group-has-[:focus-visible]:ring-[var(--accent)] group-hover:shadow-2xl group-hover:shadow-black/60"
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
              <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
              {entry.score > 0 && (
                <span className="font-display absolute top-2.5 right-2.5 grid min-w-9 place-items-center rounded-lg bg-ink/85 px-1.5 py-1 text-sm backdrop-blur-sm">
                  {formatScore(entry.score, format)}
                </span>
              )}
              {behind > 0 && (
                <span className="absolute top-2.5 left-2.5 rounded-full bg-hanko px-2 py-0.5 text-[0.7rem] font-bold text-white shadow">
                  {behind} sin ver
                </span>
              )}
              <EpisodeStrip
                progress={entry.progress}
                total={media.episodes}
                className="absolute inset-x-3 bottom-3"
              />
              <CompletionStamp mediaId={media.id} />
            </TiltCover>
          </Link>

          {/* Acciones rápidas sobre la portada: aparecen con hover o foco. */}
          <div className="pointer-events-none absolute inset-x-2.5 bottom-6 flex items-end justify-between gap-2 opacity-0 transition-all duration-200 group-has-[:focus-visible]:opacity-100 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 group-has-[:focus-visible]:translate-y-0">
            <span className="pointer-events-auto">
              <ProgressStepper media={media} entry={entry} size="sm" />
            </span>
            <span className="pointer-events-auto">
              <StatusPicker media={media} entry={entry} variant="seal" />
            </span>
          </div>
        </div>

        <Tooltip label={media.title.display} whenTruncated>
          <Link
            to="/anime/$id"
            params={{ id: media.id }}
            onClick={() => handOffCover(media)}
            tabIndex={-1}
            className="mt-3 line-clamp-2 text-sm leading-snug font-bold hover:text-[var(--accent)]"
          >
            {media.title.display}
          </Link>
        </Tooltip>
        <p className="mt-0.5 text-xs text-paper-muted">
          {airing
            ? `Ep ${airing.episode} en ${formatCountdown(airing.airingAt - now)}`
            : entry.rewatching
              ? `Re-viendo, ep ${entry.progress}`
              : `Ep ${entry.progress} de ${media.episodes ?? "?"}`}
        </p>
      </motion.article>
    </EntryContextMenu>
  );
}
