import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { SEASON_KANJI, SEASON_LABEL, seasonOf } from "@/domain/media";
import { LIST_STATUSES, type ListStatus, STATUS_LABEL, STATUS_SEAL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { useFreshCount, useStatusCounts } from "@/library/hooks";
import { Tooltip } from "@/ui/Tooltip";
import { AccountButton } from "./AccountButton";

/**
 * Navegación como lomos de una estantería: cada lista es un lomo con su sello y su contador.
 * El lomo activo sobresale y un marcador se desliza hasta él.
 */
export function SpineRail() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const counts = useStatusCounts();
  const fresh = useFreshCount();
  const { season, year } = seasonOf(new Date());

  return (
    <nav
      aria-label="Principal"
      className="relative z-30 flex w-[5.5rem] shrink-0 flex-col items-center overflow-x-hidden overflow-y-auto border-r border-ink-line/60 bg-ink-deep [scrollbar-width:none]"
    >
      {/* Zona de arrastre de la ventana y hueco para los semáforos de macOS. */}
      <div data-tauri-drag-region className="h-11 w-full shrink-0" />

      <Tooltip label="Animeguri" side="right">
        <span className="font-display mb-5 grid size-11 rotate-[-6deg] place-items-center rounded-xl border-2 border-sakura text-2xl text-sakura">
          巡
        </span>
      </Tooltip>

      <div className="flex w-full flex-col gap-1 px-2">
        <Spine
          to="/"
          active={pathname === "/"}
          label={`Temporada: ${SEASON_LABEL[season]} ${year}`}
          color="var(--color-sakura)"
          glyph={SEASON_KANJI[season]}
        />
        <Spine
          to="/calendar"
          active={pathname === "/calendar"}
          label={fresh ? `Calendario: ${fresh} con episodios nuevos` : "Calendario"}
          color="var(--color-sakura)"
          glyph="暦"
          badge={fresh}
        />
      </div>

      <div className="my-4 h-px w-8 bg-ink-line" />

      <div className="flex w-full flex-col gap-1 px-2">
        {LIST_STATUSES.map((status) => (
          <StatusSpine
            key={status}
            status={status}
            count={counts?.[status]}
            active={pathname === `/list/${status}`}
          />
        ))}
      </div>

      <div className="my-4 h-px w-8 bg-ink-line" />

      <div className="flex w-full flex-col gap-1 px-2">
        <Spine
          to="/board"
          active={pathname === "/board"}
          label="Tablero"
          color="var(--color-paper)"
          glyph="板"
        />
      </div>

      <div className="mt-auto flex w-full flex-col items-center gap-3 px-2 pb-4">
        <div className="w-full">
          <Spine
            to="/settings"
            active={pathname === "/settings"}
            label="Ajustes"
            color="var(--color-paper)"
            glyph="設"
          />
        </div>
        <AccountButton />
      </div>
    </nav>
  );
}

function StatusSpine({
  status,
  count,
  active,
}: {
  status: ListStatus;
  count: number | undefined;
  active: boolean;
}) {
  return (
    <Spine
      to="/list/$status"
      params={{ status }}
      active={active}
      label={STATUS_LABEL[status]}
      color={`var(--color-status-${status})`}
      glyph={STATUS_SEAL[status]}
      count={count}
    />
  );
}

interface SpineProps {
  to: "/" | "/board" | "/calendar" | "/settings" | "/list/$status";
  params?: { status: ListStatus };
  active: boolean;
  label: string;
  color: string;
  glyph: ReactNode;
  count?: number | undefined;
  /** Aviso rojo (p. ej. anime con episodios nuevos). */
  badge?: number | undefined;
}

function Spine({ to, params, active, label, color, glyph, count, badge }: SpineProps) {
  return (
    <Tooltip label={count !== undefined ? `${label}: ${count}` : label} side="right">
      <Link
        to={to}
        params={params as never}
        aria-current={active ? "page" : undefined}
        className="group relative block outline-none"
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
            "flex h-[4.25rem] flex-col items-center justify-center gap-1 rounded-xl transition-colors",
            active
              ? "bg-[color-mix(in_oklab,var(--spine)_16%,transparent)]"
              : "group-hover:bg-ink-raised group-focus-visible:bg-ink-raised",
          )}
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 500, damping: 28 }}
        >
          <span
            className={cn(
              "font-display text-2xl leading-none transition-colors",
              active ? "text-[var(--spine)]" : "text-paper-muted group-hover:text-[var(--spine)]",
            )}
          >
            {glyph}
          </span>
          <AnimatePresence>
            {badge ? (
              <motion.span
                key="badge"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", stiffness: 600, damping: 20 }}
                className="absolute top-1.5 right-2 grid min-w-5 place-items-center rounded-full bg-hanko px-1 text-[0.65rem] font-bold text-white"
              >
                {badge}
              </motion.span>
            ) : null}
          </AnimatePresence>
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
        </motion.span>
      </Link>
    </Tooltip>
  );
}
