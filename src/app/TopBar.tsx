import { Search } from "lucide-react";
import { motion } from "motion/react";
import { PALETTE_SHORTCUT, setPaletteOpen } from "@/features/search/palette-store";
import { BackButton } from "./BackButton";

/**
 * Barra superior flotante: la búsqueda como píldora siempre a mano. Se superpone al contenido
 * (los banners pasan por debajo) y sirve de zona de arrastre de la ventana.
 */
export function TopBar() {
  return (
    <div
      data-tauri-drag-region
      className="pointer-events-none sticky top-0 z-20 -mb-16 flex h-16 items-center bg-gradient-to-b from-ink/90 via-ink/50 to-transparent px-10"
    >
      <BackButton />
      <motion.button
        type="button"
        layout="position"
        transition={{ layout: { type: "spring", stiffness: 380, damping: 34 } }}
        onClick={() => setPaletteOpen(true)}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        className="pointer-events-auto flex h-10 w-[min(28rem,60%)] items-center gap-3 rounded-full border border-ink-line bg-ink-raised/80 pr-2 pl-4 text-sm text-paper-muted shadow-lg shadow-black/30 backdrop-blur-md transition-colors hover:border-paper-muted/60 hover:text-paper"
      >
        <Search className="size-4" aria-hidden />
        Busca un anime, un personaje…
        <kbd className="ml-auto rounded-full bg-ink px-2.5 py-1 font-sans text-[0.7rem] text-paper-muted">
          {PALETTE_SHORTCUT}
        </kbd>
      </motion.button>
    </div>
  );
}
