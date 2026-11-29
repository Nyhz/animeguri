import { Clock } from "lucide-react";
import { motion } from "motion/react";
import { type CSSProperties, useEffect, useRef } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { formatCountdown } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { changeProgress } from "@/library/actions";
import { SectionTitle } from "@/ui/SectionTitle";
import { STICKER, STICKER_TILT, stickerTilt } from "@/ui/sticker";
import { Tooltip } from "@/ui/Tooltip";

/** A partir de aquí, una barra en vez de una pegatina por episodio. */
const MAX_STICKERS = 60;
const WEEK = 7 * 24 * 3_600_000;

/** Episodios ya emitidos según el estado de emisión. */
export function airedEpisodes(media: MediaSummary): number {
  if (media.nextAiring) return media.nextAiring.episode - 1;
  if (media.status === "NOT_YET_RELEASED") return 0;
  return media.episodes ?? 0;
}

const shortDate = (ms: number) =>
  new Date(ms).toLocaleDateString("es", { day: "numeric", month: "short" }).replace(".", "");

/** "el jueves" si sale esta semana; si no, "el 4 dic". */
function whenAiring(ms: number, now: number): string {
  return ms - now < WEEK
    ? `el ${new Date(ms).toLocaleDateString("es", { weekday: "long" })}`
    : `el ${shortDate(ms)}`;
}

/**
 * Los episodios como una línea de pegatinas: cada episodio visto es una pegatina del color del
 * anime, pegada un poco ladeada; el siguiente que toca, una pegatina blanca con un aviso; los que
 * faltan por salir, huecos con su fecha. Pulsar una pegatina marca hasta ahí (pulsar la última
 * vista la despega). La línea arranca desplazada hasta el siguiente episodio por ver.
 */
export function EpisodeFilm({
  media,
  entry,
}: {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
}) {
  const now = useNow(30_000);
  const reel = useRef<HTMLDivElement>(null);
  const progress = entry?.progress ?? 0;
  const startAt = useRef(progress + 1);
  // Progreso anterior: las pegatinas nuevas caen una detrás de otra desde ahí.
  const previous = useRef(progress);
  useEffect(() => {
    previous.current = progress;
  }, [progress]);

  // Al abrir la ficha, la línea se centra en el siguiente episodio por ver (en series largas
  // quedaría fuera de la vista). Solo al montar: marcar episodios no debe mover la línea.
  useEffect(() => {
    const container = reel.current;
    const sticker = container?.querySelector<HTMLElement>(`[data-episode="${startAt.current}"]`);
    if (!container || !sticker) return;
    container.scrollLeft = sticker.offsetLeft - container.clientWidth / 2 + sticker.offsetWidth / 2;
  }, []);

  const aired = airedEpisodes(media);
  const total = media.episodes ?? Math.max(aired + (media.nextAiring ? 1 : 0), progress);
  if (total <= 0) return null;

  const next = media.nextAiring;
  const unwatched = Math.max(0, aired - progress);
  const hint =
    progress >= total && media.episodes
      ? "La has terminado."
      : unwatched > 0
        ? `Te quedan ${unwatched} ${unwatched === 1 ? "episodio emitido" : "episodios emitidos"} por ver.`
        : next
          ? `Estás al día. El episodio ${next.episode} sale en ${formatCountdown(next.airingAt - now)}.`
          : "Pulsa un episodio para marcar hasta ahí.";

  function setTo(episode: number) {
    if (episode > aired && episode > progress) return;
    const target = episode === progress ? episode - 1 : episode;
    changeProgress(media, target - progress, entry);
  }

  /** Fecha de un episodio que aún no ha salido: la del próximo y, de ahí, una por semana. */
  function airingOf(episode: number): number | null {
    if (!next || episode < next.episode) return null;
    return next.airingAt + (episode - next.episode) * WEEK;
  }

  const stickers = (
    <div className="flex items-center gap-4">
      {next && (
        <span
          className={cn(
            "inline-flex items-center gap-2 rounded-xl border-[2.5px] bg-paper px-3.5 py-1.5 text-sm font-black text-ink",
            STICKER,
            STICKER_TILT,
          )}
          style={{ "--tilt": "3deg" } as CSSProperties}
        >
          <Clock className="size-4" strokeWidth={3} aria-hidden />
          El {next.episode} sale {whenAiring(next.airingAt, now)}
        </span>
      )}
      <span
        className={cn(
          "grid size-[4.75rem] place-items-center rounded-full border-[3.5px] bg-[var(--accent)] text-center text-ink",
          STICKER,
          STICKER_TILT,
        )}
        style={{ "--tilt": "-9deg" } as CSSProperties}
      >
        <span className="font-display text-2xl leading-none">
          {progress}
          <span className="block text-[0.7rem]">
            {media.episodes ? `de ${media.episodes}` : "vistos"}
          </span>
        </span>
      </span>
    </div>
  );

  if (total > MAX_STICKERS) {
    // Series muy largas: una barra-pegatina en vez de una pegatina por episodio.
    const ratio = Math.min(1, progress / total);
    return (
      <section>
        <SectionTitle kanji="話" title="Episodios" hint={hint} action={stickers} />
        <div className={cn("h-5 overflow-hidden rounded-full border-[3px] bg-ink-deep", STICKER)}>
          <motion.div
            className="h-full origin-left bg-[var(--accent)]"
            initial={false}
            animate={{ scaleX: ratio }}
          />
        </div>
        <p className="mt-3 text-sm text-paper-muted">
          {progress} de {total} vistos. Usa el contador de arriba.
        </p>
      </section>
    );
  }

  return (
    <section>
      <SectionTitle kanji="話" title="Episodios" hint={hint} action={stickers} />
      {/* Hueco arriba y a los lados para el aviso "¡Toca!", la inclinación y la sombra. */}
      <div
        ref={reel}
        data-hint="episodes"
        className="relative -mx-2 overflow-x-auto px-2 pt-5 pb-2"
      >
        <span
          aria-hidden
          className="absolute top-[3.25rem] right-6 left-6 border-t-[3px] border-dashed border-ink-line"
        />
        <ol className="relative flex min-w-max gap-3">
          {Array.from({ length: total }, (_, i) => {
            const episode = i + 1;
            const watched = episode <= progress;
            const isAired = episode <= aired;
            const isNext = episode === progress + 1 && isAired;
            const locked = !isAired && !watched;
            const airsAt = airingOf(episode);
            const date = airsAt ? shortDate(airsAt) : null;
            const fresh = watched && episode > previous.current;
            const label = watched
              ? episode === progress
                ? `Episodio ${episode}. Pulsa para despegarlo`
                : `Episodio ${episode}, visto`
              : locked
                ? airsAt
                  ? `Episodio ${episode}, sale ${whenAiring(airsAt, now)}${next && episode > next.episode ? " (aprox.)" : ""}`
                  : `Episodio ${episode}, aún no emitido`
                : `Marcar hasta el episodio ${episode}`;
            return (
              <li key={episode} className="relative flex w-[4.5rem] flex-col items-center gap-2.5">
                <Tooltip label={label}>
                  <motion.button
                    type="button"
                    data-episode={episode}
                    aria-label={label}
                    aria-pressed={watched}
                    aria-disabled={locked || undefined}
                    onClick={() => setTo(episode)}
                    initial={false}
                    animate={
                      fresh
                        ? { scale: [0.3, 1.12, 1], opacity: [0, 1, 1] }
                        : { scale: 1, opacity: 1 }
                    }
                    transition={{
                      duration: 0.45,
                      delay: fresh ? (episode - previous.current - 1) * 0.05 : 0,
                    }}
                    className={cn(
                      "font-display grid size-[4.5rem] place-items-center rounded-[18px] text-2xl leading-none",
                      watched && [
                        "border-[3.5px] bg-[var(--accent)] text-ink",
                        STICKER,
                        STICKER_TILT,
                      ],
                      isNext && ["border-[3.5px] bg-paper text-ink", STICKER, STICKER_TILT],
                      !watched &&
                        !isNext &&
                        isAired &&
                        "border-[3px] border-dashed border-[color-mix(in_oklab,var(--accent)_60%,transparent)] bg-ink-raised text-paper transition-colors hover:border-[var(--accent)]",
                      locked &&
                        "cursor-default border-[3px] border-dashed border-ink-line bg-ink text-xl text-paper-muted/60",
                    )}
                    style={{ "--tilt": stickerTilt(i, 2) } as CSSProperties}
                  >
                    {episode}
                  </motion.button>
                </Tooltip>
                {isNext && (
                  <motion.span
                    aria-hidden
                    className={cn(
                      "absolute -top-4 -right-2 rounded-lg border-2 bg-hanko px-2 py-0.5 text-[0.65rem] font-black text-white",
                      STICKER,
                    )}
                    animate={{ rotate: [-4, 5, -4] }}
                    transition={{
                      duration: 2.2,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "easeInOut",
                    }}
                  >
                    ¡TOCA!
                  </motion.span>
                )}
                <span
                  className={cn(
                    "text-[0.7rem] font-bold whitespace-nowrap",
                    watched ? "text-[var(--accent)]" : isNext ? "text-paper" : "text-paper-muted",
                  )}
                >
                  {watched
                    ? "✓ visto"
                    : isNext
                      ? "te toca"
                      : isAired
                        ? "emitido"
                        : (date ?? "pronto")}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
