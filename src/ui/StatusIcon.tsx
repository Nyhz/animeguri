import { Bookmark, Check, type LucideIcon, Pause, Play, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ListStatus, STATUS_LABEL } from "@/domain/status";
import { cn } from "@/lib/cn";

/**
 * Icono de cada lista dentro de un sello hanko (la forma del logo): se entiende sin saber japonés
 * y mantiene la identidad. Los sellos kanji quedan para los títulos, donde el nombre ya está al lado.
 */
export const STATUS_ICON: Record<ListStatus, LucideIcon> = {
  planning: Bookmark,
  watching: Play,
  on_hold: Pause,
  completed: Check,
  dropped: X,
};

const SIZE = {
  xs: { box: "size-5 rounded-[0.35rem]", icon: "size-3", stroke: 3 },
  sm: { box: "size-7 rounded-[0.5rem]", icon: "size-3.5", stroke: 3 },
  md: { box: "size-10 rounded-[0.7rem]", icon: "size-5", stroke: 2.75 },
} as const;

interface StatusIconProps {
  status: ListStatus;
  size?: keyof typeof SIZE;
  /** Relleno de color (por defecto) o solo el contorno. */
  filled?: boolean;
  /** Pequeño salto al cambiar de lista. */
  pop?: boolean;
  className?: string;
}

export function StatusIcon({
  status,
  size = "sm",
  filled = true,
  pop = false,
  className,
}: StatusIconProps) {
  const Icon = STATUS_ICON[status];
  const s = SIZE[size];
  const color = `var(--color-status-${status})`;
  const badge = (
    <span
      role="img"
      aria-label={STATUS_LABEL[status]}
      className={cn(
        "grid shrink-0 place-items-center rounded-full",
        s.box,
        !filled && "border-2",
        className,
      )}
      style={{
        backgroundColor: filled ? color : "transparent",
        borderColor: color,
        color: filled ? "var(--color-ink)" : color,
      }}
    >
      <Icon
        className={cn(s.icon, status === "watching" && "translate-x-px")}
        strokeWidth={s.stroke}
        fill={status === "watching" || status === "planning" ? "currentColor" : "none"}
      />
    </span>
  );
  if (!pop) return badge;
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={status}
        className="inline-grid"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.6, opacity: 0 }}
        transition={{ type: "spring", stiffness: 600, damping: 22 }}
      >
        {badge}
      </motion.span>
    </AnimatePresence>
  );
}

/** Píldora con icono y nombre de la lista (para leerla de un vistazo). */
export function StatusPill({ status, className }: { status: ListStatus; className?: string }) {
  const Icon = STATUS_ICON[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1.5 text-xs font-bold text-ink",
        className,
      )}
      style={{ backgroundColor: `var(--color-status-${status})` }}
    >
      <Icon
        className="size-3.5"
        strokeWidth={3}
        fill={status === "watching" || status === "planning" ? "currentColor" : "none"}
      />
      {STATUS_LABEL[status]}
    </span>
  );
}
