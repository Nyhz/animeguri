import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { formatCountdown } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { changeProgress } from "@/library/actions";
import { SectionTitle } from "@/ui/SectionTitle";
import { Tooltip } from "@/ui/Tooltip";

const MAX_FRAMES = 60;

/** Episodios ya emitidos según el estado de emisión. */
export function airedEpisodes(media: MediaSummary): number {
  if (media.nextAiring) return media.nextAiring.episode - 1;
  if (media.status === "NOT_YET_RELEASED") return 0;
  return media.episodes ?? 0;
}

/**
 * La serie como un rollo de película: un fotograma por episodio. Pulsar un fotograma marca como
 * vistos todos hasta él (pulsar el último visto lo desmarca). Al pasar el ratón se previsualiza
 * hasta dónde quedaría marcado. Los episodios aún no emitidos no se pueden marcar, y el rollo
 * arranca desplazado hasta el siguiente episodio por ver.
 */
export function EpisodeFilm({
  media,
  entry,
}: {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
}) {
  const now = useNow(30_000);
  const [hover, setHover] = useState<number | null>(null);
  const reel = useRef<HTMLDivElement>(null);
  const progress = entry?.progress ?? 0;
  const startAt = useRef(progress + 1);

  // Al abrir la ficha, el rollo se centra en el siguiente episodio por ver (en series largas
  // quedaría fuera de la vista). Solo al montar: marcar episodios no debe mover el rollo.
  useEffect(() => {
    const container = reel.current;
    const frame = container?.querySelector<HTMLElement>(`[data-episode="${startAt.current}"]`);
    if (!container || !frame) return;
    container.scrollLeft = frame.offsetLeft - container.clientWidth / 2 + frame.offsetWidth / 2;
  }, []);
  const aired = airedEpisodes(media);
  const total = media.episodes ?? Math.max(aired + (media.nextAiring ? 1 : 0), progress);
  if (total <= 0) return null;

  const unwatched = Math.max(0, aired - progress);
  const hint =
    progress >= total && media.episodes
      ? "La has terminado."
      : unwatched > 0
        ? `Te quedan ${unwatched} ${unwatched === 1 ? "episodio emitido" : "episodios emitidos"} por ver.`
        : media.nextAiring
          ? `Estás al día. El episodio ${media.nextAiring.episode} sale en ${formatCountdown(media.nextAiring.airingAt - now)}.`
          : "Pulsa un episodio para marcar hasta ahí.";

  function setTo(episode: number) {
    if (episode > aired && episode > progress) return;
    const target = episode === progress ? episode - 1 : episode;
    changeProgress(media, target - progress, entry);
  }

  if (total > MAX_FRAMES) {
    // Series muy largas: barra continua en vez de fotogramas.
    const ratio = Math.min(1, progress / total);
    return (
      <section>
        <SectionTitle kanji="話" title="Episodios" hint={hint} />
        <div className="h-3 overflow-hidden rounded-full bg-ink-raised">
          <motion.div
            className="h-full origin-left rounded-full bg-[var(--accent)]"
            initial={false}
            animate={{ scaleX: ratio }}
          />
        </div>
        <p className="mt-2 text-sm text-paper-muted">
          {progress} de {total} vistos. Usa el contador de arriba.
        </p>
      </section>
    );
  }

  const preview = hover ?? progress;
  return (
    <section>
      <SectionTitle kanji="話" title="Episodios" hint={hint} />
      {/* biome-ignore lint/a11y/noStaticElementInteractions: solo limpia la previsualización del hover */}
      <div
        ref={reel}
        className="relative overflow-x-auto rounded-2xl bg-ink-deep px-4 py-5 shadow-inner shadow-black/60"
        onMouseLeave={() => setHover(null)}
      >
        {/* Perforaciones del rollo, arriba y abajo. */}
        <Sprockets className="top-1.5" />
        <Sprockets className="bottom-1.5" />
        <ol className="relative flex min-w-max gap-1.5">
          {Array.from({ length: total }, (_, i) => {
            const episode = i + 1;
            const watched = episode <= progress;
            const inPreview = hover !== null && episode <= preview;
            const isAired = episode <= aired;
            const isNext = media.nextAiring?.episode === episode;
            const locked = !isAired && !watched;
            const label = watched
              ? episode === progress
                ? `Episodio ${episode}. Pulsa para desmarcarlo`
                : `Episodio ${episode}, visto`
              : isNext && media.nextAiring
                ? `Episodio ${episode}, sale en ${formatCountdown(media.nextAiring.airingAt - now)}`
                : isAired
                  ? `Marcar hasta el episodio ${episode}`
                  : `Episodio ${episode}, aún no emitido`;
            return (
              <li key={episode}>
                <Tooltip label={label}>
                  <motion.button
                    type="button"
                    data-episode={episode}
                    aria-label={label}
                    aria-pressed={watched}
                    aria-disabled={locked || undefined}
                    onMouseEnter={() => setHover(locked ? null : episode)}
                    onFocus={() => setHover(locked ? null : episode)}
                    onClick={() => setTo(episode)}
                    whileHover={locked ? undefined : { y: -3 }}
                    whileTap={locked ? undefined : { scale: 0.88 }}
                    animate={watched ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                    className={cn(
                      "relative grid h-14 w-11 place-items-center rounded-md text-xs font-bold transition-colors aria-disabled:cursor-default",
                      watched && !hover
                        ? "bg-[var(--accent)] text-ink"
                        : inPreview
                          ? "bg-[color-mix(in_oklab,var(--accent)_70%,transparent)] text-ink"
                          : watched
                            ? "bg-[color-mix(in_oklab,var(--accent)_35%,transparent)] text-paper"
                            : isAired
                              ? "border-2 border-[color-mix(in_oklab,var(--accent)_55%,transparent)] text-paper"
                              : "border-2 border-dashed border-ink-line text-paper-muted",
                    )}
                  >
                    {episode}
                    {isNext && (
                      <span className="absolute -top-1 -right-1 size-2.5 animate-ping rounded-full bg-hanko motion-reduce:animate-none" />
                    )}
                  </motion.button>
                </Tooltip>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Sprockets({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute inset-x-3 h-1.5", className)}
      style={{
        backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.12) 2px, transparent 2.5px)",
        backgroundSize: "14px 6px",
      }}
    />
  );
}
