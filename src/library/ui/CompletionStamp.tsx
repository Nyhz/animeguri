import { AnimatePresence, motion } from "motion/react";
import { useCelebration } from "@/library/celebrate";

/**
 * Estampado 完 sobre la portada al completar un anime: el sello cae, la portada tiembla un
 * instante y una explosión de trama de puntos se abre detrás.
 */
export function CompletionStamp({
  mediaId,
  size = "md",
}: {
  mediaId: number;
  size?: "sm" | "md" | "lg";
}) {
  const active = useCelebration(mediaId);
  const glyph = size === "lg" ? "text-8xl" : size === "md" ? "text-6xl" : "text-3xl";
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center overflow-hidden"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
        >
          <motion.span
            className="screentone absolute inset-0 text-status-completed"
            initial={{ opacity: 0.9, scale: 0.2 }}
            animate={{ opacity: 0, scale: 1.8 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            style={{ borderRadius: "50%" }}
          />
          <motion.span
            className="absolute inset-0 bg-ink/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          />
          <motion.span
            className={`font-display relative grid aspect-square place-items-center rounded-full border-[5px] border-status-completed px-4 text-status-completed ${glyph}`}
            initial={{ scale: 3, rotate: -35, opacity: 0 }}
            animate={{ scale: 1, rotate: -12, opacity: 1 }}
            transition={{ type: "spring", stiffness: 700, damping: 18, mass: 0.8 }}
          >
            完
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
