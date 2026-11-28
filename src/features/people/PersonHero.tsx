import { motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { BackLink } from "@/app/BackButton";
import { cn } from "@/lib/cn";
import { TiltCover } from "@/ui/TiltCover";

export interface HeroFact {
  label: string;
  value: ReactNode;
  /** Resalta la píldora (p. ej. "hoy es su cumpleaños"). */
  highlight?: boolean;
}

interface PersonHeroProps {
  name: string;
  nativeName: string | null;
  imageUrl: string | null;
  /** Fondo: banner o portada del anime más conocido de la persona. */
  backdropUrl: string | null;
  backdropColor: string | null;
  /** Línea pequeña sobre el nombre: "Personaje", "Actriz de voz"… */
  kicker: string;
  /** Nombres alternativos, ocupaciones… */
  chips?: string[];
  facts: HeroFact[];
  /** Contenido extra bajo los datos (contadores, acciones). */
  children?: ReactNode;
}

/**
 * Cabecera de personaje o de staff con el mismo lenguaje que la ficha de anime: fondo inmersivo
 * con su anime más conocido, retrato como carta que se inclina y el nombre como un cartel.
 */
export function PersonHero({
  name,
  nativeName,
  imageUrl,
  backdropUrl,
  backdropColor,
  kicker,
  chips = [],
  facts,
  children,
}: PersonHeroProps) {
  const [loaded, setLoaded] = useState(false);
  const color = backdropColor ?? "#2f2a4a";
  const visibleFacts = facts.filter(
    (f) => f.value !== null && f.value !== undefined && f.value !== "",
  );

  return (
    <header className="relative isolate overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-10">
        {backdropUrl && (
          <motion.img
            src={backdropUrl}
            alt=""
            onLoad={() => setLoaded(true)}
            initial={{ scale: 1.15 }}
            animate={{ scale: loaded ? 1.05 : 1.15 }}
            transition={{ duration: 1.6, ease: "easeOut" }}
            className={cn(
              "size-full object-cover blur-md transition-opacity duration-700",
              loaded ? "opacity-45" : "opacity-0",
            )}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(100deg, var(--color-ink) 22%, color-mix(in oklab, ${color} 28%, transparent) 65%, transparent), linear-gradient(0deg, var(--color-ink) 2%, transparent 50%)`,
          }}
        />
        <span className="screentone absolute inset-0 text-ink opacity-30" />
        {nativeName && (
          <span className="font-display tategaki absolute top-10 right-8 max-h-[85%] overflow-hidden text-[6.5rem] leading-none whitespace-nowrap text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.16)]">
            {nativeName}
          </span>
        )}
      </div>

      <BackLink />
      <div className="flex items-center gap-14 px-14 pt-32 pb-14">
        <motion.div
          initial={{ opacity: 0, rotate: -8, y: 20 }}
          animate={{ opacity: 1, rotate: -3, y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 18 }}
          className="group w-56 shrink-0"
        >
          <TiltCover
            className="aspect-[3/4.2] rounded-2xl shadow-[18px_24px_50px_-12px_rgba(0,0,0,0.8)] ring-2 ring-[var(--accent)]"
            style={{ backgroundColor: color }}
          >
            {imageUrl ? (
              <img src={imageUrl} alt="" draggable={false} className="size-full object-cover" />
            ) : (
              <span className="font-display grid size-full place-items-center text-7xl text-white/40">
                {name.slice(0, 1)}
              </span>
            )}
          </TiltCover>
        </motion.div>

        <motion.div
          className="min-w-0 flex-1"
          initial="hidden"
          animate="shown"
          variants={{ shown: { transition: { staggerChildren: 0.06 } } }}
        >
          <motion.p variants={rise} className="text-sm font-bold text-[var(--accent)]">
            {kicker}
          </motion.p>
          <motion.h1
            variants={rise}
            className="font-display mt-2 max-w-4xl text-[clamp(2.6rem,4.6vw,4.8rem)] leading-[1.02] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)] select-text"
          >
            {name}
          </motion.h1>
          {nativeName && (
            <motion.p variants={rise} className="mt-2 text-xl text-paper/70 select-text">
              {nativeName}
            </motion.p>
          )}
          {chips.length > 0 && (
            <motion.ul variants={rise} className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li
                  key={chip}
                  className="rounded-full border border-white/15 bg-ink/50 px-3 py-1 text-xs font-bold backdrop-blur-sm"
                >
                  {chip}
                </li>
              ))}
            </motion.ul>
          )}
          {visibleFacts.length > 0 && (
            <motion.dl variants={rise} className="mt-7 flex flex-wrap gap-3">
              {visibleFacts.map((f) => (
                <div
                  key={f.label}
                  className={cn(
                    "rounded-2xl border px-4 py-2.5 backdrop-blur-sm",
                    f.highlight
                      ? "border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_18%,transparent)]"
                      : "border-white/10 bg-ink/50",
                  )}
                >
                  <dt className="text-[0.7rem] text-paper-muted">{f.label}</dt>
                  <dd className="font-display mt-0.5 text-lg leading-tight select-text">
                    {f.value}
                  </dd>
                </div>
              ))}
            </motion.dl>
          )}
          {children && <motion.div variants={rise}>{children}</motion.div>}
        </motion.div>
      </div>
    </header>
  );
}

const rise = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 26 } },
};

export function PersonHeroSkeleton() {
  return (
    <div aria-busy className="flex items-center gap-14 px-14 pt-28 pb-14">
      <div className="aspect-[3/4.2] w-56 shrink-0 -rotate-3 animate-pulse rounded-2xl bg-ink-raised motion-reduce:animate-none" />
      <div className="flex-1 space-y-4">
        <div className="h-4 w-1/4 rounded-full bg-ink-raised" />
        <div className="h-16 w-2/3 rounded-xl bg-ink-raised" />
        <div className="h-5 w-1/5 rounded-full bg-ink-raised" />
      </div>
    </div>
  );
}
