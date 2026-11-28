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
    <AnimatePresence>
      {previous.canGoBack && (
        <motion.span
          className="pointer-events-auto"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        >
          <Tooltip label="Volver" shortcut={IS_MAC ? "⌘[" : "Alt ←"} side="bottom">
            <motion.button
              type="button"
              onClick={goBack}
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.95 }}
              className="flex h-10 max-w-72 items-center gap-2 rounded-full border border-ink-line bg-ink-raised/80 pr-4 pl-3 text-sm font-bold shadow-lg shadow-black/30 backdrop-blur-md transition-colors hover:border-[var(--accent)]"
            >
              <ArrowLeft className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{previous.title ?? "Volver"}</span>
            </motion.button>
          </Tooltip>
        </motion.span>
      )}
    </AnimatePresence>
  );
}
