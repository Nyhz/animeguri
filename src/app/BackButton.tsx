import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { IS_MAC } from "@/features/search/palette-store";
import { isTypingTarget } from "@/library/shortcuts";
import { Tooltip } from "@/ui/Tooltip";
import { goBack, usePreviousPage } from "./history";

/**
 * "← Página anterior" con su nombre. También vuelve con ⌘[ (Alt+← fuera de macOS) y con el
 * botón "atrás" del ratón.
 */
export function BackButton() {
  const previous = usePreviousPage();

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

  return (
    // El hueco del botón crece y se cierra con él (ancho y margen animados), así la búsqueda se
    // desliza en vez de saltar.
    <AnimatePresence initial={false}>
      {previous.canGoBack && (
        <motion.div
          key="back"
          className="pointer-events-auto shrink-0 overflow-hidden py-2"
          initial={{ width: 0, opacity: 0, marginRight: 0 }}
          animate={{ width: "auto", opacity: 1, marginRight: 12 }}
          exit={{ width: 0, opacity: 0, marginRight: 0 }}
          transition={SPRING}
        >
          <Tooltip label="Volver" shortcut={IS_MAC ? "⌘[" : "Alt ←"} side="bottom">
            <motion.button
              type="button"
              onClick={goBack}
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.95 }}
              className="flex h-10 max-w-72 items-center gap-2 rounded-full border border-ink-line bg-ink-raised/80 pr-4 pl-3 text-sm font-bold whitespace-nowrap backdrop-blur-md transition-colors hover:border-[var(--accent)]"
            >
              <ArrowLeft className="size-4 shrink-0" aria-hidden />
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={previous.title ?? "volver"}
                  className="truncate"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                >
                  {previous.title ?? "Volver"}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </Tooltip>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const SPRING = { type: "spring" as const, stiffness: 380, damping: 34 };
