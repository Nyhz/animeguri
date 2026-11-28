import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Columns3, PanelLeftClose, PanelLeftOpen, Settings, Tv } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { SEASON_LABEL, seasonOf } from "@/domain/media";
import { LIST_STATUSES, type ListStatus, STATUS_LABEL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { useFreshCount, useStatusCounts } from "@/library/hooks";
import { STATUS_ICON } from "@/ui/StatusIcon";
import { Tooltip } from "@/ui/Tooltip";
import { AccountButton } from "./AccountButton";
import { MENU_EASE, useMenu } from "./menu";

/** Ancho del raíl contraído (solo sellos) y desplegado (con nombres). */
const COLLAPSED = 88;
const EXPANDED = 236;

/**
 * Navegación como lomos de una estantería: cada lista es un lomo con su icono, su color y su
 * contador. Desplegado enseña además los nombres. El icono ocupa siempre la misma casilla, en el
 * mismo sitio: solo cambia el ancho y los nombres aparecen deslizándose, así nada salta.
 */
export function SpineRail() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const counts = useStatusCounts();
  const fresh = useFreshCount();
  const { season, year } = seasonOf(new Date());
  const [open, toggle] = useMenu();

  return (
    <nav
      aria-label="Principal"
      className="relative z-30 flex shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r border-ink-line/60 bg-ink-deep transition-[width] duration-[320ms] [scrollbar-width:none]"
      style={{ width: open ? EXPANDED : COLLAPSED, transitionTimingFunction: MENU_EASE }}
    >
      {/* Zona de arrastre de la ventana y hueco para los semáforos de macOS. */}
      <div data-tauri-drag-region className="h-11 w-full shrink-0" />

      <div data-tauri-drag-region className="mb-3 flex h-12 shrink-0 items-center px-2">
        <span className="grid w-[4.5rem] shrink-0 place-items-center">
          <span className="font-display grid size-11 rotate-[-6deg] place-items-center rounded-xl border-2 border-sakura text-2xl text-sakura">
            巡
          </span>
        </span>
        <Label open={open} className="font-display text-xl">
          Animeguri
        </Label>
      </div>

      <div className="flex w-full flex-col gap-1 px-2">
        <Spine
          to="/"
          open={open}
          active={pathname === "/"}
          label="Temporada"
          hint={`${SEASON_LABEL[season]} ${year}`}
          color="var(--color-sakura)"
          glyph={<Tv />}
        />
        <Spine
          to="/calendar"
          open={open}
          active={pathname === "/calendar"}
          label="Calendario"
          hint={fresh ? `${fresh} con episodios nuevos` : undefined}
          color="var(--color-sakura)"
          glyph={<CalendarDays />}
          badge={fresh}
        />
      </div>

      <Divider />

      <div className="flex w-full flex-col gap-1 px-2">
        {LIST_STATUSES.map((status) => (
          <Spine
            key={status}
            to="/list/$status"
            params={{ status }}
            open={open}
            active={pathname === `/list/${status}`}
            label={STATUS_LABEL[status]}
            color={`var(--color-status-${status})`}
            glyph={(() => {
              const Icon = STATUS_ICON[status];
              return <Icon />;
            })()}
            count={counts?.[status]}
          />
        ))}
      </div>

      <Divider />

      <div className="flex w-full flex-col gap-1 px-2">
        <Spine
          to="/board"
          open={open}
          active={pathname === "/board"}
          label="Tablero"
          color="var(--color-paper)"
          glyph={<Columns3 />}
        />
      </div>

      <div className="mt-auto flex w-full flex-col gap-1 px-2 pt-4 pb-3">
        <Spine
          to="/settings"
          open={open}
          active={pathname === "/settings"}
          label="Ajustes"
          color="var(--color-paper)"
          glyph={<Settings />}
          compact
        />
        <Tooltip
          label={open ? "Contraer el menú" : "Desplegar el menú"}
          side="right"
          disabled={open}
        >
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-label={open ? "Contraer el menú" : "Desplegar el menú"}
            className="group flex h-10 w-full items-center rounded-xl text-paper-muted outline-none transition-colors hover:bg-ink-raised hover:text-paper focus-visible:ring-2 focus-visible:ring-sakura"
          >
            <span className="grid w-[4.5rem] shrink-0 place-items-center">
              {open ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
            </span>
            <Label open={open} className="text-sm">
              Contraer menú
            </Label>
          </button>
        </Tooltip>
        <div className="mt-2">
          <AccountButton open={open} />
        </div>
      </div>
    </nav>
  );
}

/** Separador alineado con la columna de iconos (no con el ancho del raíl). */
function Divider() {
  return (
    <div className="my-3 ml-2 flex w-[4.5rem] shrink-0 justify-center">
      <span className="h-px w-8 bg-ink-line" />
    </div>
  );
}

/** Nombre de una fila: solo con el raíl desplegado; entra deslizándose un poco después del ancho. */
export function Label({
  open,
  className,
  children,
}: {
  open: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden={!open}
      className={cn(
        "min-w-0 truncate pr-3 whitespace-nowrap transition-[opacity,transform] duration-300",
        open ? "delay-75" : "-translate-x-1.5 opacity-0",
        className,
      )}
      style={{ transitionTimingFunction: MENU_EASE }}
    >
      {children}
    </span>
  );
}

interface SpineProps {
  to: "/" | "/board" | "/calendar" | "/settings" | "/list/$status";
  params?: { status: ListStatus };
  open: boolean;
  active: boolean;
  label: string;
  /** Texto pequeño bajo el nombre (desplegado): la temporada, los episodios nuevos… */
  hint?: string | undefined;
  color: string;
  glyph: ReactNode;
  count?: number | undefined;
  /** Aviso rojo (p. ej. anime con episodios nuevos). */
  badge?: number | undefined;
  /** Fila más baja (Ajustes). */
  compact?: boolean;
}

function Spine({
  to,
  params,
  open,
  active,
  label,
  hint,
  color,
  glyph,
  count,
  badge,
  compact,
}: SpineProps) {
  const tooltip = [label, hint, count !== undefined ? String(count) : null]
    .filter(Boolean)
    .join(": ");
  return (
    <Tooltip label={tooltip} side="right" disabled={open}>
      <Link
        to={to}
        params={params as never}
        aria-current={active ? "page" : undefined}
        aria-label={tooltip}
        className="group relative block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--spine)]"
        style={{ "--spine": color } as CSSProperties}
      >
        {active && (
          <motion.span
            layoutId="spine-marker"
            className="absolute inset-y-1 -left-2 w-1 rounded-r-full bg-[var(--spine)]"
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
          />
        )}
        <motion.span
          className={cn(
            "flex items-center rounded-xl transition-colors",
            compact ? "h-11" : "h-14",
            active
              ? "bg-[color-mix(in_oklab,var(--spine)_16%,transparent)]"
              : "group-hover:bg-ink-raised",
          )}
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: "spring", stiffness: 500, damping: 28 }}
        >
          {/* Casilla fija del icono: el mismo sitio contraído y desplegado. */}
          <span className="relative flex w-[4.5rem] shrink-0 flex-col items-center justify-center gap-1">
            <span
              className={cn(
                "grid place-items-center transition-colors [&>svg]:size-[1.35rem]",
                // Siempre con su color (más apagado si no está activa), para reconocerla de un vistazo.
                active
                  ? "text-[var(--spine)]"
                  : "text-[color-mix(in_oklab,var(--spine)_70%,var(--color-paper-muted))] group-hover:text-[var(--spine)]",
              )}
            >
              {glyph}
            </span>
            {count !== undefined && (
              <span
                className={cn(
                  "text-[0.7rem] tabular-nums",
                  active ? "text-paper" : "text-paper-muted",
                )}
              >
                {count}
              </span>
            )}
            <AnimatePresence>
              {badge ? (
                <motion.span
                  key="badge"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 600, damping: 20 }}
                  className="absolute -top-2.5 right-2 grid min-w-5 place-items-center rounded-full bg-hanko px-1 text-[0.65rem] font-bold text-white"
                >
                  {badge}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </span>
          <Label open={open}>
            <span
              className={cn(
                "block truncate text-sm font-bold",
                active ? "text-paper" : "text-paper/80 group-hover:text-paper",
              )}
            >
              {label}
            </span>
            {hint && <span className="block truncate text-xs text-paper-muted">{hint}</span>}
          </Label>
        </motion.span>
      </Link>
    </Tooltip>
  );
}
