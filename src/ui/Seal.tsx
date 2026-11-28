import { AnimatePresence, motion } from "motion/react";
import { type ListStatus, STATUS_LABEL, STATUS_SEAL } from "@/domain/status";
import { cn } from "@/lib/cn";

interface SealProps {
  status: ListStatus;
  size?: "xs" | "sm" | "md" | "lg";
  /** Relleno de color (activo) o solo trazo. */
  filled?: boolean;
  /** Anima el sello como un estampado cada vez que cambia el estado. */
  stamp?: boolean;
  className?: string;
}

const SIZE = {
  xs: "size-5 text-[0.65rem] border-[1.5px]",
  sm: "size-7 text-sm border-2",
  md: "size-10 text-xl border-2",
  lg: "size-16 text-3xl border-[3px]",
};

/** Ángulo fijo por estado: los sellos reales nunca quedan rectos. */
const TILT: Record<ListStatus, number> = {
  planning: -6,
  watching: 4,
  on_hold: -3,
  completed: -8,
  dropped: 6,
};

/** Sello hanko con el kanji del estado (予 視 休 完 断). */
export function Seal({ status, size = "sm", filled = false, stamp = false, className }: SealProps) {
  const color = `var(--color-status-${status})`;
  const seal = (
    <span
      role="img"
      aria-label={STATUS_LABEL[status]}
      className={cn(
        "font-display grid shrink-0 place-items-center rounded-full leading-none",
        SIZE[size],
        className,
      )}
      style={{
        borderColor: color,
        color: filled ? "var(--color-ink)" : color,
        backgroundColor: filled ? color : "transparent",
        rotate: `${TILT[status]}deg`,
      }}
    >
      {STATUS_SEAL[status]}
    </span>
  );
  if (!stamp) return seal;
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={status}
        className="inline-grid"
        initial={{ scale: 2.4, opacity: 0, rotate: -20 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        exit={{ scale: 0.6, opacity: 0 }}
        transition={{ type: "spring", stiffness: 520, damping: 22 }}
      >
        {seal}
      </motion.span>
    </AnimatePresence>
  );
}
