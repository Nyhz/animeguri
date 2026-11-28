import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Número que gira como un cuentakilómetros al cambiar: sube si aumenta y baja si disminuye.
 * Cada dígito anima por separado, así solo se mueve el que cambia.
 */
export function Odometer({ value, className }: { value: number; className?: string }) {
  const previous = useRef(value);
  const direction = value >= previous.current ? 1 : -1;
  previous.current = value;
  const digits = String(value).split("");

  return (
    <span className={cn("inline-flex overflow-hidden tabular-nums", className)}>
      <span className="sr-only">{value}</span>
      {digits.map((digit, i) => (
        // La clave es la posición desde la derecha: unidades, decenas… así cada columna anima sola.
        // biome-ignore lint/suspicious/noArrayIndexKey: la posición del dígito es su identidad
        <span key={digits.length - i} className="relative inline-block" aria-hidden>
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.span
              key={digit}
              className="inline-block"
              custom={direction}
              variants={{
                enter: (d: number) => ({ y: d > 0 ? "100%" : "-100%", opacity: 0 }),
                center: { y: "0%", opacity: 1 },
                exit: (d: number) => ({ y: d > 0 ? "-100%" : "100%", opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 600, damping: 32 }}
            >
              {digit}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
