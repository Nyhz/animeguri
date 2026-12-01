import { Link } from "@tanstack/react-router";
import { Check, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties } from "react";
import { setPaletteOpen } from "@/features/search/palette-store";
import { readableAccent } from "@/lib/color";
import { useEntry } from "@/library/hooks";
import { Tooltip } from "@/ui/Tooltip";
import { markNowPlaying, type UnknownPlaying, useNowPlaying } from "./detector";

/**
 * "Viendo ahora" en la barra superior: el anime y episodio que se está reproduciendo, con su
 * progreso y un botón para marcarlo como visto. Si no está en tu lista, ofrece buscarlo.
 */
export function NowPlayingPill() {
  const { now, unknown } = useNowPlaying();
  return (
    // Ocupa como mucho el hueco que deja la búsqueda centrada (que mide min(32rem, 55%)): si no,
    // con un título largo se montaba encima de ella.
    <div
      className="pointer-events-auto absolute left-10 flex min-w-0"
      style={{ maxWidth: "calc((100% - min(32rem, 55%)) / 2 - 3.5rem)" }}
    >
      <AnimatePresence mode="wait">
        {now ? (
          <Playing key={`now-${now.entry.mediaId}-${now.episode}`} />
        ) : unknown ? (
          <Unknown key={`unknown-${unknown.mediaId ?? unknown.title}`} unknown={unknown} />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const UNKNOWN_CLASS =
  "flex h-10 max-w-full min-w-0 items-center gap-2 rounded-full border border-ink-line bg-ink-raised/80 px-4 text-sm backdrop-blur-md hover:border-paper-muted";

/** Algo que suena y no está en tu lista: lleva a su ficha si se sabe cuál es, o a buscarlo. */
function Unknown({ unknown }: { unknown: UnknownPlaying }) {
  const motionProps = {
    initial: { opacity: 0, y: -8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
  };
  const content = (
    <>
      <Search className="size-4 shrink-0 text-paper-muted" aria-hidden />
      <span className="max-w-56 min-w-12 truncate">
        Viendo <span className="font-bold">{unknown.title}</span>
      </span>
      <span className="min-w-0 truncate text-paper-muted">no está en tu lista</span>
    </>
  );
  if (unknown.mediaId !== undefined) {
    return (
      <motion.div {...motionProps} className="flex min-w-0">
        <Link to="/anime/$id" params={{ id: unknown.mediaId }} className={UNKNOWN_CLASS}>
          {content}
        </Link>
      </motion.div>
    );
  }
  return (
    <motion.button
      type="button"
      {...motionProps}
      onClick={() => setPaletteOpen(true, unknown.title)}
      className={UNKNOWN_CLASS}
    >
      {content}
    </motion.button>
  );
}

function Playing() {
  const { now } = useNowPlaying();
  const entry = useEntry(now?.entry.mediaId ?? -1);
  if (!now) return null;
  const media = now.entry.media;
  const watched = now.episode !== null && (entry?.progress ?? 0) >= now.episode;
  const ratio =
    now.positionMs && now.durationMs ? Math.min(1, now.positionMs / now.durationMs) : null;
  const style = { "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties;
  const r = 15;
  const c = 2 * Math.PI * r;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      style={style}
      data-hint="now-playing"
      className="flex h-11 max-w-full min-w-0 items-center gap-2.5 rounded-full border border-[var(--accent)]/50 bg-ink-raised/85 py-1 pr-1.5 pl-1 shadow-lg shadow-black/40 backdrop-blur-md"
    >
      <Tooltip label={`Detectado en ${now.app || "el reproductor"}: ${now.rawTitle}`} side="bottom">
        <Link
          to="/anime/$id"
          params={{ id: media.id }}
          className="flex min-w-0 items-center gap-2.5 rounded-full outline-none"
        >
          <span className="relative grid size-9 shrink-0 place-items-center">
            {/* Anillo de progreso del episodio, si el reproductor da la posición. */}
            {ratio !== null && (
              <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r={r}
                  fill="none"
                  stroke="var(--color-ink-line)"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={r}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  strokeDashoffset={c * (1 - ratio)}
                  className="transition-[stroke-dashoffset] duration-1000"
                />
              </svg>
            )}
            <span
              className="block size-7 overflow-hidden rounded-full"
              style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
            >
              {media.cover.url && (
                <img src={media.cover.url} alt="" className="size-full object-cover" />
              )}
            </span>
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-[0.65rem] font-bold text-[var(--accent)]">
              <span className="size-1.5 animate-pulse rounded-full bg-hanko motion-reduce:animate-none" />
              {now.playing === false ? "En pausa" : "Viendo ahora"}
            </span>
            <span className="flex min-w-0 items-baseline gap-1.5 text-sm">
              <span className="max-w-48 min-w-0 truncate font-bold">{media.title.display}</span>
              {now.episode !== null && (
                <span className="shrink-0 rounded-full bg-ink px-1.5 text-xs font-bold text-[var(--accent)]">
                  ep {now.episode}
                </span>
              )}
            </span>
          </span>
        </Link>
      </Tooltip>
      {now.episode !== null && (
        <Tooltip
          label={
            watched ? "Ya lo tienes como visto" : `Marcar el episodio ${now.episode} como visto`
          }
          side="bottom"
        >
          <motion.button
            type="button"
            aria-label="Marcar como visto"
            disabled={watched}
            whileTap={{ scale: 0.85 }}
            onClick={markNowPlaying}
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-ink disabled:bg-ink-line disabled:text-status-completed"
          >
            <Check className="size-4" strokeWidth={3} />
          </motion.button>
        </Tooltip>
      )}
    </motion.div>
  );
}
