import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { IS_MAC } from "@/features/search/palette-store";
import { isTypingTarget } from "@/library/shortcuts";
import { Tooltip } from "@/ui/Tooltip";
import { goBack, goBackToOrigin, usePreviousPage } from "./history";

/** Atajos globales para volver: ⌘[ (Alt+← fuera de macOS) y el botón "atrás" del ratón. */
export function useBackShortcuts(): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) return;
      const mac = IS_MAC && event.metaKey && event.key === "[";
      const other = !IS_MAC && event.altKey && event.key === "ArrowLeft";
      if (mac || other) {
        event.preventDefault();
        goBack();
      }
    }
    function onMouseUp(event: MouseEvent) {
      if (event.button === 3) {
        event.preventDefault();
        goBack();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);
}

/**
 * "← Anime de origen", en la esquina superior izquierda de la cabecera de una ficha. Aparece al
 * entrar en detalle desde un anime (personaje, actor, secuela…) y siempre vuelve a ese anime, no
 * un paso atrás. Va en posición absoluta, así que aparecer o desaparecer no mueve nada.
 */
export function BackLink() {
  const previous = usePreviousPage();
  return (
    <AnimatePresence>
      {previous.origin && (
        <motion.div
          className="absolute top-[4.6rem] left-14 z-10"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
        >
          <Tooltip label="Volver al anime" side="right">
            <motion.button
              type="button"
              onClick={goBackToOrigin}
              whileHover={{ x: -3 }}
              whileTap={{ scale: 0.95 }}
              className="group flex h-9 max-w-80 items-center gap-2 rounded-full border border-white/15 bg-ink/60 pr-4 pl-3 text-sm font-bold whitespace-nowrap backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ArrowLeft
                className="size-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
                aria-hidden
              />
              <span className="truncate">{previous.origin.title ?? "Volver al anime"}</span>
            </motion.button>
          </Tooltip>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
