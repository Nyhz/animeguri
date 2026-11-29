import { CloudOff, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { PALETTE_SHORTCUT, setPaletteOpen } from "@/features/search/palette-store";
import { flushPending } from "@/library/actions";
import { usePendingCount } from "@/library/offline-queue";
import { NowPlayingPill } from "@/playback/NowPlayingPill";
import { Tooltip } from "@/ui/Tooltip";

/**
 * Barra superior flotante: la búsqueda como píldora siempre a mano. Se superpone al contenido
 * (los banners pasan por debajo) y sirve de zona de arrastre de la ventana.
 */
export function TopBar() {
  return (
    <div
      data-tauri-drag-region
      className="pointer-events-none sticky top-0 z-20 -mb-16 flex h-16 items-center justify-center bg-gradient-to-b from-ink/90 via-ink/50 to-transparent px-10"
    >
      <motion.button
        type="button"
        data-tour="search"
        onClick={() => setPaletteOpen(true)}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        className="pointer-events-auto flex h-10 w-[min(32rem,55%)] items-center gap-3 rounded-full border border-ink-line bg-ink-raised/80 pr-2 pl-4 text-sm text-paper-muted shadow-lg shadow-black/30 backdrop-blur-md transition-colors hover:border-paper-muted/60 hover:text-paper"
      >
        <Search className="size-4" aria-hidden />
        Busca un anime…
        <kbd className="ml-auto rounded-full bg-ink px-2.5 py-1 font-sans text-[0.7rem] text-paper-muted">
          {PALETTE_SHORTCUT}
        </kbd>
      </motion.button>
      <NowPlayingPill />
      <PendingIndicator />
    </div>
  );
}

/** Aviso de cambios sin guardar (sin conexión con AniList). Pulsar reintenta ya. */
function PendingIndicator() {
  const pending = usePendingCount();
  return (
    <AnimatePresence>
      {pending > 0 && (
        <motion.span
          className="pointer-events-auto absolute right-10"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
        >
          <Tooltip
            label="Se enviarán a AniList en cuanto haya conexión. Pulsa para reintentar."
            side="bottom"
          >
            <button
              type="button"
              onClick={() => void flushPending()}
              className="flex h-10 items-center gap-2 rounded-full border border-status-on_hold/50 bg-ink-raised/80 px-4 text-sm font-bold text-status-on_hold backdrop-blur-md"
            >
              <CloudOff className="size-4" aria-hidden />
              {pending === 1 ? "1 cambio sin guardar" : `${pending} cambios sin guardar`}
            </button>
          </Tooltip>
        </motion.span>
      )}
    </AnimatePresence>
  );
}
