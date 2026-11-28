import { motion } from "motion/react";
import { cn } from "@/lib/cn";

interface EpisodeStripProps {
  progress: number;
  total: number | null;
  /** Color de lo visto. Por defecto, el acento del contexto. */
  color?: string;
  className?: string;
}

const MAX_SEGMENTS = 26;

/**
 * Progreso como tira de fotogramas: un segmento por episodio (hasta 26) o una barra continua
 * para series largas. Lo visto se rellena con un muelle al cambiar.
 */
export function EpisodeStrip({
  progress,
  total,
  color = "var(--accent)",
  className,
}: EpisodeStripProps) {
  const label = `${progress} de ${total ?? "?"} episodios vistos`;
  if (total && total <= MAX_SEGMENTS) {
    return (
      <div role="img" aria-label={label} className={cn("flex h-1.5 gap-[2px]", className)}>
        {Array.from({ length: total }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: un segmento por episodio, estable
            key={i}
            className="relative flex-1 overflow-hidden rounded-[1px] bg-paper/12"
          >
            <motion.span
              className="absolute inset-0 origin-left"
              style={{ backgroundColor: color }}
              initial={false}
              animate={{ scaleX: i < progress ? 1 : 0 }}
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 30,
                delay: i < progress ? 0 : 0,
              }}
            />
          </span>
        ))}
      </div>
    );
  }
  const ratio = total ? Math.min(1, progress / total) : progress > 0 ? 0.15 : 0;
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("h-1.5 overflow-hidden rounded-full bg-paper/12", className)}
    >
      <motion.div
        className="h-full origin-left rounded-full"
        style={{ backgroundColor: color }}
        initial={false}
        animate={{ scaleX: ratio }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      />
    </div>
  );
}
