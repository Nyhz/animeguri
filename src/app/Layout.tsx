import { Link, Outlet } from "@tanstack/react-router";
import { CalendarDays, Columns3, Search } from "lucide-react";
import { motion } from "motion/react";
import { LIST_STATUSES, STATUS_LABEL } from "@/domain/status";
import { CommandPalette, usePaletteShortcut } from "@/features/search/CommandPalette";
import { PALETTE_SHORTCUT, setPaletteOpen } from "@/features/search/palette-store";
import { useStatusCounts } from "@/library/hooks";
import { StatusDot } from "@/library/ui/StatusDot";
import { AccountFooter } from "./AccountFooter";
import { MAIN_SCROLL_ID } from "./constants";

const NAV_ITEM =
  "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-paper-muted transition-colors hover:bg-ink-raised hover:text-paper";
const NAV_ACTIVE = "bg-ink-raised text-paper";

export function Layout() {
  usePaletteShortcut();
  const counts = useStatusCounts();
  return (
    <div className="flex h-full">
      <aside className="flex w-60 shrink-0 flex-col border-r border-ink-line bg-ink">
        {/* Zona de arrastre de la ventana; deja sitio a los semáforos de macOS. */}
        <div data-tauri-drag-region className="h-11 shrink-0" />
        <p className="px-6 pb-6 text-lg font-black tracking-tight">Animeguri</p>

        <nav className="flex flex-col gap-0.5 px-3">
          <button type="button" onClick={() => setPaletteOpen(true)} className={NAV_ITEM}>
            <Search className="size-4" aria-hidden />
            Buscar
            <kbd className="ml-auto rounded border border-ink-line px-1.5 text-[0.7rem]">
              {PALETTE_SHORTCUT}
            </kbd>
          </button>
          <Link
            to="/"
            className={NAV_ITEM}
            activeProps={{ className: NAV_ACTIVE }}
            activeOptions={{ exact: true }}
          >
            <CalendarDays className="size-4" aria-hidden />
            Temporada
          </Link>
        </nav>

        <h2 className="mt-8 px-6 pb-2 text-xs font-medium text-paper-muted">Mi lista</h2>
        <nav className="flex flex-col gap-0.5 px-3">
          {LIST_STATUSES.map((status) => (
            <Link
              key={status}
              to="/list/$status"
              params={{ status }}
              className={NAV_ITEM}
              activeProps={{ className: NAV_ACTIVE }}
            >
              <StatusDot status={status} />
              {STATUS_LABEL[status]}
              {counts && <span className="ml-auto text-xs tabular-nums">{counts[status]}</span>}
            </Link>
          ))}
          <Link to="/board" className={NAV_ITEM} activeProps={{ className: NAV_ACTIVE }}>
            <Columns3 className="size-4" aria-hidden />
            Tablero
          </Link>
        </nav>

        <div className="mt-auto border-t border-ink-line">
          <AccountFooter />
        </div>
      </aside>

      {/* `layoutScroll` para que la transición portada → ficha mida bien dentro del scroll. */}
      <motion.main
        id={MAIN_SCROLL_ID}
        data-scroll-restoration-id={MAIN_SCROLL_ID}
        layoutScroll
        className="relative min-w-0 flex-1 overflow-y-auto"
      >
        <div data-tauri-drag-region className="absolute inset-x-0 top-0 z-20 h-11" />
        <Outlet />
      </motion.main>
      <CommandPalette />
    </div>
  );
}
