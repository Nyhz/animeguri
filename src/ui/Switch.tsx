import { motion } from "motion/react";
import { cn } from "@/lib/cn";

/** Interruptor de la app: píldora sakura con la bola que salta con un muelle. */
export function Switch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  /** Nombre accesible si no hay un texto visible asociado. */
  label?: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40",
        checked ? "bg-sakura" : "bg-ink-line",
      )}
    >
      <motion.span
        className="absolute top-1 left-1 size-5 rounded-full bg-paper shadow"
        animate={{ x: checked ? 20 : 0 }}
        transition={{ type: "spring", stiffness: 600, damping: 30 }}
      />
    </button>
  );
}
