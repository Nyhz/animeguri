import { motion } from "motion/react";
import { useState } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { formatScore, fromScoreFormat, type ScoreFormat, toScoreFormat } from "@/domain/score";
import { cn } from "@/lib/cn";
import { setScore } from "@/library/actions";

interface ScorePickerProps {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
  /** Escala elegida por el usuario en su cuenta. */
  format: ScoreFormat;
  /** Sin aviso al guardar (cuando el propio contexto ya lo confirma). */
  silent?: boolean;
}

/** Pasos que se muestran según la escala: 10 segmentos, 5 estrellas o 3 caras. */
function steps(format: ScoreFormat): { value: number; label: string }[] {
  if (format === "POINT_3") return [":(", ":|", ":)"].map((label, i) => ({ value: i + 1, label }));
  if (format === "POINT_5") return [1, 2, 3, 4, 5].map((v) => ({ value: v, label: "★" }));
  // POINT_10, POINT_10_DECIMAL y POINT_100 se eligen en pasos de 1 sobre 10.
  return Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
}

function stepFormat(format: ScoreFormat): ScoreFormat {
  return format === "POINT_3" || format === "POINT_5" ? format : "POINT_10";
}

/** Nota con un clic. Pulsar la nota actual la borra. Con teclado: 1–9, 0 = 10, Retroceso borra. */
export function ScorePicker({ media, entry, format, silent }: ScorePickerProps) {
  const [hover, setHover] = useState<number | null>(null);
  const score = entry?.score ?? 0;
  const sf = stepFormat(format);
  const current = toScoreFormat(score, sf);
  const shown = hover ?? current;
  const list = steps(format);

  return (
    <div className="flex items-center gap-3">
      <fieldset className="flex items-center gap-0.5" onMouseLeave={() => setHover(null)}>
        <legend className="sr-only">Nota</legend>
        {list.map((step) => {
          const active = step.value <= shown;
          return (
            <motion.button
              key={step.value}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.85 }}
              animate={{ scale: step.value === current ? [1, 1.25, 1] : 1 }}
              transition={{ type: "spring", stiffness: 600, damping: 20 }}
              aria-label={`Nota ${step.value}`}
              aria-pressed={step.value === current}
              onMouseEnter={() => setHover(step.value)}
              onFocus={() => setHover(step.value)}
              onBlur={() => setHover(null)}
              onClick={(e) => {
                e.stopPropagation();
                setScore(
                  media,
                  step.value === current ? 0 : fromScoreFormat(step.value, sf),
                  entry,
                  { silent },
                );
              }}
              className={cn(
                "grid place-items-center rounded-full text-xs font-medium transition-colors",
                list.length > 5 ? "h-7 w-3.5" : "size-9 text-base",
                active
                  ? "bg-[var(--accent)] text-ink"
                  : "bg-ink-line/60 text-paper-muted hover:text-paper",
              )}
            >
              {list.length > 5 ? "" : step.label}
            </motion.button>
          );
        })}
      </fieldset>
      <span className="min-w-16 tabular-nums">
        {hover === null && score === 0 ? (
          <span className="text-xs font-bold text-paper/70">Sin nota</span>
        ) : (
          <span className="font-display text-2xl text-[var(--accent)]">
            {formatScore(hover !== null ? fromScoreFormat(hover, sf) : score, format)}
          </span>
        )}
      </span>
    </div>
  );
}
