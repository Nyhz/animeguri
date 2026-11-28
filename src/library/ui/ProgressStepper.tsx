import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { changeProgress } from "@/library/actions";
import { Odometer } from "@/ui/Odometer";
import { Tooltip } from "@/ui/Tooltip";

interface ProgressStepperProps {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
  size?: "sm" | "md";
}

/**
 * Episodios vistos. El +1 es la acción más repetida de la app: botón grande con acento, rebote
 * y un "+1" que sube; el número gira como un cuentakilómetros.
 */
export function ProgressStepper({ media, entry, size = "md" }: ProgressStepperProps) {
  const progress = entry?.progress ?? 0;
  const max = media.episodes;
  const sm = size === "sm";
  const [bursts, setBursts] = useState<number[]>([]);
  const nextId = useRef(0);

  function add(delta: number) {
    changeProgress(media, delta, entry);
    if (delta > 0) {
      const id = nextId.current++;
      setBursts((b) => [...b, id]);
      setTimeout(() => setBursts((b) => b.filter((x) => x !== id)), 700);
    }
  }

  return (
    <div
      className={cn(
        "relative inline-flex items-center rounded-full border border-ink-line bg-ink-deep/70 backdrop-blur-sm",
        sm ? "gap-0.5 p-0.5" : "gap-1 p-1",
      )}
    >
      <Tooltip label="Restar un episodio" shortcut="-">
        <motion.button
          type="button"
          aria-label="Restar un episodio"
          disabled={progress <= 0}
          whileTap={{ scale: 0.85 }}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            add(-1);
          }}
          className={cn(
            "grid place-items-center rounded-full text-paper-muted transition-colors hover:bg-ink-line hover:text-paper disabled:opacity-30 disabled:hover:bg-transparent",
            sm ? "size-7" : "size-9",
          )}
        >
          <Minus className="size-4" />
        </motion.button>
      </Tooltip>

      <span className={cn("min-w-14 text-center", sm ? "text-xs" : "text-sm")}>
        <Odometer value={progress} className={cn("font-display", sm ? "text-sm" : "text-lg")} />
        <span className="text-paper-muted"> / {max ?? "?"}</span>
      </span>

      <Tooltip
        label={max !== null && progress + 1 === max ? "Último episodio" : "Sumar un episodio"}
        shortcut="+"
      >
        <motion.button
          type="button"
          aria-label="Sumar un episodio"
          disabled={max !== null && progress >= max}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.82, rotate: -8 }}
          transition={{ type: "spring", stiffness: 600, damping: 18 }}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            add(1);
          }}
          className={cn(
            "relative grid place-items-center rounded-full bg-[var(--accent)] text-ink shadow-[0_0_0_0_var(--accent)] transition-shadow hover:shadow-[0_0_18px_-2px_var(--accent)] disabled:bg-ink-line disabled:text-paper-muted disabled:shadow-none",
            sm ? "size-7" : "size-9",
          )}
        >
          <Plus className="size-4" strokeWidth={3} />
          <AnimatePresence>
            {bursts.map((id) => (
              <motion.span
                key={id}
                aria-hidden
                className="font-display pointer-events-none absolute -top-1 text-sm text-[var(--accent)]"
                initial={{ y: 0, opacity: 1, scale: 0.8 }}
                animate={{ y: -30, opacity: 0, scale: 1.2 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, ease: "easeOut" }}
              >
                +1
              </motion.span>
            ))}
          </AnimatePresence>
        </motion.button>
      </Tooltip>
    </div>
  );
}
