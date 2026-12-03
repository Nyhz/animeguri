import { motion } from "motion/react";
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import {
  formatScore,
  fromScoreFormat,
  type ScoreFormat,
  supportsHalfPoints,
  toScoreFormat,
} from "@/domain/score";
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

/**
 * Nota. Las escalas sobre 10 y sobre 100 se ponen en una cinta washi (con medio punto si la escala
 * lo guarda); las de 5 estrellas y 3 caras, con un botón por valor.
 */
export function ScorePicker(props: ScorePickerProps) {
  return props.format === "POINT_3" || props.format === "POINT_5" ? (
    <SymbolPicker {...props} />
  ) : (
    <WashiTape {...props} />
  );
}

/* ---------------------------------------------------------------------------------------------- */

/** Bordes rasgados de la cinta (los dos extremos). */
const TAPE_EDGE =
  "polygon(0 8%,2% 0,1% 22%,3% 38%,0 55%,2% 72%,0 88%,3% 100%,97% 100%,100% 90%,98% 74%,100% 58%,97% 42%,100% 26%,98% 10%,100% 0,3% 0)";
const TAPE_PAPER =
  "repeating-linear-gradient(-45deg, color-mix(in oklab, var(--color-tape) 92%, var(--color-ink)) 0 6px, var(--color-tape) 6px 12px)";
/** Muelle para que la pegatina viaje y se asiente con un pequeño rebote. */
const SPRING = "cubic-bezier(.3,1.4,.5,1)";

/**
 * Cinta washi pegada algo torcida, con las rayas impresas como una cinta métrica. La pegatina con
 * la nota se arrastra (se despega: se levanta y se le dobla la esquina) o se lleva con un clic a
 * cualquier punto; encaja de medio en medio y, al soltarla, se pega con un golpe. Pulsar la nota
 * que ya tienes la borra.
 */
function WashiTape({ media, entry, format, silent }: ScorePickerProps) {
  const halves = supportsHalfPoints(format);
  const unit: ScoreFormat = halves ? "POINT_10_DECIMAL" : "POINT_10";
  const step = halves ? 0.5 : 1;
  const current = toScoreFormat(entry?.score ?? 0, unit);
  const scaleRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ start: number; value: number; moved: boolean } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  // Cambia en cada nota puesta: vuelve a montar la pegatina para que "se pegue" con un golpe.
  const [landing, setLanding] = useState(0);
  const value = drag?.value ?? current;

  const label = (v: number) => (v === 0 ? null : formatScore(fromScoreFormat(v, unit), format));

  /** La raya más cercana al puntero (nunca 0: la nota se borra pulsando la que ya tienes). */
  function valueAt(clientX: number): number {
    const box = scaleRef.current?.getBoundingClientRect();
    if (!box) return current;
    const raw = Math.min(1, Math.max(0, (clientX - box.left) / box.width)) * 10;
    return Math.min(10, Math.max(step, Math.round(raw / step) * step));
  }

  function commit(v: number) {
    setLanding((n) => n + 1);
    setScore(media, fromScoreFormat(v, unit), entry, { silent });
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = valueAt(e.clientX);
    setDrag({ start: v, value: v, moved: false });
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const v = valueAt(e.clientX);
    setHover(v);
    if (drag && v !== drag.value) setDrag({ ...drag, value: v, moved: true });
  }

  function onPointerUp() {
    if (!drag) return;
    setDrag(null);
    commit(!drag.moved && drag.value === current ? 0 : drag.value);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, number> = {
      ArrowRight: current + step,
      ArrowUp: current + step,
      ArrowLeft: current - step,
      ArrowDown: current - step,
      Home: 0,
      End: 10,
    };
    const next = moves[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const v = Math.min(10, Math.max(0, next));
    if (v !== current) commit(v);
  }

  const ticks: number[] = [];
  for (let v = step; v <= 10; v += step) ticks.push(v);
  const text = label(value);
  const hint = hover !== null && !drag && hover !== current ? label(hover) : null;

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Nota"
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={value}
      aria-valuetext={text ?? "Sin nota"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => setDrag(null)}
      onPointerLeave={() => setHover(null)}
      onKeyDown={onKeyDown}
      onClick={(e) => e.stopPropagation()}
      className="relative w-64 shrink-0 cursor-pointer touch-none pt-11 pb-[5px] outline-none select-none focus-visible:[&>div]:outline-2 focus-visible:[&>div]:outline-offset-4 focus-visible:[&>div]:outline-[var(--accent)]"
    >
      <div className="relative h-[34px] -rotate-[1.2deg] px-4">
        {/* El papel de la cinta, rasgado por los extremos. */}
        <span aria-hidden className="absolute inset-0 drop-shadow-[0_3px_0_rgb(0_0_0/0.3)]">
          <span
            className="absolute inset-0"
            style={{ background: TAPE_PAPER, clipPath: TAPE_EDGE }}
          />
        </span>

        <div
          ref={scaleRef}
          className="relative h-full"
          style={{ "--x": `${value * 10}%` } as CSSProperties}
        >
          {/* Lo marcado con rotulador, del 0 a la nota. */}
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-[var(--x)] bg-[color-mix(in_oklab,var(--accent)_62%,transparent)]"
            style={{ transition: drag ? "width 80ms" : `width .3s ${SPRING}` }}
          />
          {ticks.map((v) => {
            const whole = v % 1 === 0;
            return (
              <span key={v} aria-hidden>
                <span
                  className={cn(
                    "absolute top-0 -ml-px w-0.5 bg-ink",
                    whole ? "h-[11px]" : "h-1.5 opacity-55",
                  )}
                  style={{ left: `${v * 10}%` }}
                />
                {whole && (
                  <span
                    className="absolute bottom-[3px] -translate-x-1/2 font-display text-[11px] leading-none text-ink"
                    style={{ left: `${v * 10}%` }}
                  >
                    {v}
                  </span>
                )}
              </span>
            );
          })}

          {hint && (
            <span
              aria-hidden
              className="pointer-events-none absolute -top-[22px] -translate-x-1/2 font-display text-[13px] leading-none whitespace-nowrap text-paper/75"
              style={{ left: `${(hover ?? 0) * 10}%` }}
            >
              {hint}
            </span>
          )}

          <TapeSticker text={text} x={value} dragging={drag !== null} landing={landing} />
        </div>
      </div>
    </div>
  );
}

/** La pegatina troquelada con la nota, colgando sobre la cinta. */
function TapeSticker({
  text,
  x,
  dragging,
  landing,
}: {
  text: string | null;
  x: number;
  dragging: boolean;
  landing: number;
}) {
  const [whole, decimal] = (text ?? "").split(",");
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute bottom-[calc(100%+8px)] z-10",
        // Sin nota, se apoya en el principio de la cinta en vez de quedar medio fuera.
        text ? "-translate-x-1/2" : "-translate-x-3",
      )}
      style={{
        left: `${x * 10}%`,
        transition: dragging ? "left 80ms" : `left .3s ${SPRING}`,
      }}
    >
      <motion.span
        key={landing}
        initial={landing > 0 ? { scale: 1.25 } : false}
        animate={{
          scale: 1,
          rotate: dragging ? 3 : -6,
          y: dragging ? -6 : 0,
        }}
        transition={{ type: "spring", stiffness: 520, damping: 16 }}
        className={cn(
          "relative block rounded-[14px] border-[3px] px-[11px] pt-1.5 pb-[5px] whitespace-nowrap transition-shadow duration-200",
          text
            ? "border-paper bg-[var(--accent)] font-display text-[19px] leading-none text-ink"
            : "border-ink-line bg-ink-raised text-[13px] leading-[1.3] font-bold text-paper-muted",
          dragging
            ? "shadow-[6px_10px_0_color-mix(in_oklab,var(--color-ink-deep)_80%,transparent)]"
            : "shadow-[3px_4px_0_var(--color-ink-deep)]",
        )}
      >
        {text ? (
          <>
            {whole}
            {decimal && <span className="text-[0.68em]">,{decimal}</span>}
          </>
        ) : (
          "Sin nota"
        )}
        {/* Piquito hacia la cinta. */}
        <span
          className={cn(
            "absolute top-full -ml-1.5 border-[6px] border-transparent",
            text ? "left-1/2 border-t-paper" : "left-3 border-t-ink-line",
          )}
        />
        {/* Esquina que se dobla al despegarla. */}
        <span
          className="absolute -right-[3px] -bottom-[3px] rounded-br-[11px] bg-[linear-gradient(135deg,transparent_50%,var(--color-tape)_50%)] transition-[width,height] duration-200"
          style={{ width: dragging ? 14 : 0, height: dragging ? 14 : 0 }}
        />
      </motion.span>
    </span>
  );
}

/* ---------------------------------------------------------------------------------------------- */

/** 5 estrellas o 3 caras: un botón por valor. Pulsar la nota actual la borra. */
function SymbolPicker({ media, entry, format, silent }: ScorePickerProps) {
  const [hover, setHover] = useState<number | null>(null);
  const score = entry?.score ?? 0;
  const current = toScoreFormat(score, format);
  const shown = hover ?? current;
  const list =
    format === "POINT_3"
      ? [":(", ":|", ":)"].map((label, i) => ({ value: i + 1, label }))
      : [1, 2, 3, 4, 5].map((v) => ({ value: v, label: "★" }));

  return (
    <div className="flex items-center gap-3">
      <fieldset className="flex items-center gap-0.5" onMouseLeave={() => setHover(null)}>
        <legend className="sr-only">Nota</legend>
        {list.map((step) => (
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
                step.value === current ? 0 : fromScoreFormat(step.value, format),
                entry,
                { silent },
              );
            }}
            className={cn(
              "grid size-9 place-items-center rounded-full text-base font-medium transition-colors",
              step.value <= shown
                ? "bg-[var(--accent)] text-ink"
                : "bg-ink-line/60 text-paper-muted hover:text-paper",
            )}
          >
            {step.label}
          </motion.button>
        ))}
      </fieldset>
      <span className="min-w-16 tabular-nums">
        {hover === null && score === 0 ? (
          <span className="text-xs font-bold text-paper/70">Sin nota</span>
        ) : (
          <span className="font-display text-2xl text-[var(--accent)]">
            {formatScore(hover !== null ? fromScoreFormat(hover, format) : score, format)}
          </span>
        )}
      </span>
    </div>
  );
}
