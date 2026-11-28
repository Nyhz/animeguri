import { Link, Outlet } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { LIST_STATUSES, STATUS_LABEL } from "@/domain/status";

const NAV_ITEM =
  "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-paper-muted transition-colors hover:bg-ink-raised hover:text-paper";
const NAV_ACTIVE = "bg-ink-raised text-paper";

export function Layout() {
  return (
    <div className="flex h-full">
      <aside className="flex w-60 shrink-0 flex-col border-r border-ink-line bg-ink">
        {/* Zona de arrastre de la ventana; deja sitio a los semáforos de macOS. */}
        <div data-tauri-drag-region className="h-11 shrink-0" />
        <p className="px-6 pb-6 text-lg font-black tracking-tight">Animeguri</p>

        <nav className="flex flex-col gap-0.5 px-3">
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
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ backgroundColor: `var(--color-status-${status})` }}
              />
              {STATUS_LABEL[status]}
            </Link>
          ))}
        </nav>

        <div className="mt-auto border-t border-ink-line px-6 py-4 text-xs text-paper-muted">
          Sin sesión iniciada
        </div>
      </aside>

      <main className="relative min-w-0 flex-1 overflow-y-auto">
        <div data-tauri-drag-region className="absolute inset-x-0 top-0 h-11" />
        <Outlet />
      </main>
    </div>
  );
}
