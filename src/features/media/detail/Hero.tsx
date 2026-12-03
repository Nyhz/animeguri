import { motion } from "motion/react";
import { forwardRef, useState } from "react";
import { BackLink } from "@/app/BackButton";
import type { MediaDetail } from "@/catalog/types";
import { FORMAT_LABEL, MEDIA_STATUS_LABEL, type MediaSummary, SEASON_LABEL } from "@/domain/media";
import { ExternalLink } from "@/lib/external-link";
import { ListActions } from "@/library/ui/ListActions";
import { Tooltip } from "@/ui/Tooltip";
import { BlurayCase } from "./BlurayCase";
import { StremioButton } from "./StremioButton";

/**
 * Cabecera inmersiva: el banner teñido con el color del anime de fondo, el estuche a la
 * izquierda y, a la derecha, el título como un cartel con tu seguimiento debajo.
 */
/**
 * Se pinta en cuanto hay un resumen del anime (el de la tarjeta pulsada), géneros incluidos;
 * "Dónde verlo" reserva su sitio hasta que llega la ficha completa (`detail`).
 */
export const Hero = forwardRef<
  HTMLElement,
  { media: MediaSummary; detail: MediaDetail | undefined; onCoverSettled?: () => void }
>(function Hero({ media, detail, onCoverSettled }, ref) {
  const m = media;
  const [bannerLoaded, setBannerLoaded] = useState(false);
  const backdrop = m.bannerUrl ?? m.cover.url;
  const color = m.cover.color ?? "#2f2a4a";
  const chips = [
    m.format && FORMAT_LABEL[m.format],
    m.season && m.seasonYear ? `${SEASON_LABEL[m.season]} ${m.seasonYear}` : m.seasonYear,
    m.episodes && `${m.episodes} episodios`,
    m.status && MEDIA_STATUS_LABEL[m.status],
  ].filter(Boolean);
  const alt = [m.title.english, m.title.romaji].find((t) => t && t !== m.title.display);
  // Los géneros vienen ya en el resumen de la tarjeta: se pintan desde el primer fotograma.
  const genres = detail?.genres ?? m.genres ?? [];

  return (
    <header ref={ref} className="relative isolate overflow-hidden">
      {/* Fondo: banner (o portada) difuminado y teñido, trama de puntos y el título nativo gigante. */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {backdrop && (
          <motion.img
            src={backdrop}
            alt=""
            onLoad={() => setBannerLoaded(true)}
            initial={{ scale: 1.15 }}
            animate={{ scale: bannerLoaded ? 1.05 : 1.15 }}
            transition={{ duration: 1.6, ease: "easeOut" }}
            className={`size-full object-cover transition-opacity duration-700 ${m.bannerUrl ? "blur-[2px]" : "blur-2xl"} ${bannerLoaded ? "opacity-55" : "opacity-0"}`}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(100deg, var(--color-ink) 18%, color-mix(in oklab, ${color} 30%, transparent) 60%, transparent), linear-gradient(0deg, var(--color-ink) 2%, transparent 45%)`,
          }}
        />
        <span className="screentone absolute inset-0 text-ink opacity-30" />
        {m.title.native && [...m.title.native].length <= 16 && (
          <span className="font-display tategaki absolute top-10 right-8 max-h-[85%] overflow-hidden text-[6.5rem] leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.16)]">
            {m.title.native}
          </span>
        )}
      </div>

      <BackLink />
      <div className="flex items-center gap-14 px-14 pt-32 pb-14">
        <BlurayCase media={m} onSettled={onCoverSettled} />

        <div className="min-w-0 flex-1">
          <motion.div
            initial="hidden"
            animate="shown"
            variants={{ shown: { transition: { staggerChildren: 0.06 } } }}
          >
            <motion.ul variants={rise} className="flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li
                  key={String(chip)}
                  className="rounded-full border border-white/15 bg-ink/50 px-3 py-1 text-xs font-bold backdrop-blur-sm"
                >
                  {chip}
                </li>
              ))}
            </motion.ul>

            <motion.h1
              variants={rise}
              className={`font-display mt-5 max-w-4xl leading-[1.05] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)] select-text ${titleSize(m.title.display)}`}
            >
              {m.title.display}
            </motion.h1>
            {alt && (
              <motion.p variants={rise} className="mt-3 text-lg text-paper/70 select-text">
                {alt}
              </motion.p>
            )}

            {genres.length > 0 && (
              <motion.p variants={rise} className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {genres.map((g) => (
                  <span key={g} className="text-[var(--accent)]">
                    {g}
                  </span>
                ))}
              </motion.p>
            )}

            <motion.div variants={rise}>
              <ListActions media={m} />
            </motion.div>

            {/* Siempre ocupa su sitio (fantasmas mientras llega la ficha, o un aviso si no hay
                dónde verlo): si apareciera después, la cabecera entera saltaría. */}
            <motion.div variants={rise} className="mt-6 flex h-10 items-center gap-3">
              <span className="text-xs text-paper-muted">Dónde verlo</span>
              <StremioButton media={m} />
              <span aria-hidden className="h-6 w-px bg-white/15" />
              {!detail ? (
                <div className="flex gap-2" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="size-10 animate-pulse rounded-xl bg-white/8 motion-reduce:animate-none"
                    />
                  ))}
                </div>
              ) : detail.streaming.length === 0 ? (
                <span className="text-xs text-paper/50">Sin plataformas oficiales en AniList</span>
              ) : (
                <div className="flex gap-2">
                  {detail.streaming.map((l) => (
                    <Tooltip key={l.url} label={`Ver en ${l.site}`}>
                      <motion.span
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.9 }}
                        className="inline-block"
                      >
                        <ExternalLink
                          href={l.url}
                          aria-label={`Ver en ${l.site}`}
                          className="grid size-10 place-items-center rounded-xl shadow-lg shadow-black/40 ring-1 ring-white/10"
                          style={{ backgroundColor: l.color ?? "var(--color-ink-raised)" }}
                        >
                          {l.iconUrl ? (
                            <img src={l.iconUrl} alt="" className="size-5" />
                          ) : (
                            <span className="text-xs font-bold">{l.site.slice(0, 2)}</span>
                          )}
                        </ExternalLink>
                      </motion.span>
                    </Tooltip>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </header>
  );
});

/** Los títulos largos (muy comunes en anime) bajan de tamaño para no ocupar media pantalla. */
function titleSize(title: string): string {
  if (title.length <= 24) return "text-[clamp(2.4rem,4.2vw,4.4rem)]";
  if (title.length <= 48) return "text-[clamp(2.1rem,3.3vw,3.4rem)]";
  return "text-[clamp(1.8rem,2.5vw,2.6rem)]";
}

const rise = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 26 } },
};
