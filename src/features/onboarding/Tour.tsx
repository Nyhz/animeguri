import { useRouterState } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { IS_MAC, PALETTE_SHORTCUT, usePaletteOpen } from "@/features/search/palette-store";
import { useSession } from "@/library/session";
import { Bubble, useTrackedRect } from "./Bubble";
import { TOUR_STEPS, type TourStepId } from "./logic";
import { skipTour, tourEvent, useOnboardingRuntime } from "./store";

/** Hueco alrededor del objetivo dentro del foco. */
const PAD = 8;

const TARGET: Record<TourStepId, { selector: string; side: "bottom" | "right" }> = {
  search: { selector: '[data-tour="search"]', side: "bottom" },
  lists: { selector: '[data-tour="lists"]', side: "right" },
  settings: { selector: '[data-tour="settings"]', side: "right" },
};

/**
 * Paseo de tres paradas sobre la app real (SPEC §9). Un foco recortado sobre el objetivo y un
 * bocadillo; cada parada avanza al hacer la acción (o con «Siguiente»). Solo se puede pulsar lo
 * que está dentro del foco: el resto de la pantalla queda tapado.
 */
export function Tour() {
  const { tour } = useOnboardingRuntime();
  const paletteOpen = usePaletteOpen();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // La paleta y la navegación son las acciones que hacen avanzar el paseo.
  useEffect(() => tourEvent({ type: "palette", open: paletteOpen }), [paletteOpen]);
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    tourEvent({ type: "navigate", path: pathname });
  }, [pathname]);

  // Esc salta el paseo. Con la paleta abierta, Esc es para cerrarla: la paleta se cierra en ese
  // mismo evento y este escuchador se vuelve a poner antes de que el evento llegue a `window`,
  // así que se ignora el Esc que ya ha usado otro (`defaultPrevented`).
  useEffect(() => {
    if (!tour || paletteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) skipTour();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tour, paletteOpen]);

  const pointing = tour !== null && !paletteOpen && tour.phase === "point";
  const tracked = useTrackedRect(pointing ? TARGET[tour.step].selector : null);
  // El foco no se sale de la ventana (el raíl está pegado al borde izquierdo).
  const target = tracked && {
    x: Math.max(tracked.x, PAD + 4),
    y: Math.max(tracked.y, PAD + 4),
    width: tracked.width - Math.max(0, PAD + 4 - tracked.x),
    height: tracked.height - Math.max(0, PAD + 4 - tracked.y),
  };

  return (
    <AnimatePresence>
      {tour && paletteOpen && <PaletteCaption key="caption" />}
      {pointing && target && (
        <motion.div
          key="spotlight"
          className="pointer-events-none fixed inset-0 z-[55]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Spotlight
            x={target.x - PAD}
            y={target.y - PAD}
            width={target.width + PAD * 2}
            height={target.height + PAD * 2}
          />
          <Bubble
            target={{
              x: target.x - PAD,
              y: target.y - PAD,
              width: target.width + PAD * 2,
              height: target.height + PAD * 2,
            }}
            side={TARGET[tour.step].side}
            className="pointer-events-auto"
            role="dialog"
            aria-live="polite"
            aria-label="Paseo por la app"
          >
            <StepBody step={tour.step} />
          </Bubble>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Lo que dice cada parada. */
function StepBody({ step }: { step: TourStepId }) {
  const session = useSession();
  const signedIn = session.status === "signed-in";
  const index = TOUR_STEPS.indexOf(step);
  const last = index === TOUR_STEPS.length - 1;

  const copy: Record<TourStepId, { title: string; text: string }> = {
    search: {
      title: "Busca cualquier anime",
      text: `Pulsa ${PALETTE_SHORTCUT} o haz clic en la barra. Funciona desde cualquier pantalla.`,
    },
    lists: {
      title: "Tus cinco listas",
      text: signedIn
        ? "Cada sello es una lista, con cuántos anime tiene. Abre una para seguir."
        : "Cada sello es una lista. Conecta AniList (abajo del todo) para llenarlas. Abre una para seguir.",
    },
    settings: {
      title: "Lo demás, en Ajustes",
      text: "Idioma de los títulos, reproducción, Discord… y esta guía, por si quieres repetirla. Ábrelos para terminar.",
    },
  };

  return (
    <motion.div
      key={step}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4"
    >
      <div className="flex items-baseline gap-2.5">
        <span className="font-display text-sm text-hanko tabular-nums">
          {index + 1}/{TOUR_STEPS.length}
        </span>
        <p className="font-display text-lg leading-tight">{copy[step].title}</p>
      </div>
      <p className="mt-1.5 text-sm leading-snug font-medium text-ink/75">{copy[step].text}</p>
      <div className="mt-3.5 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={skipTour}
          className="text-xs font-bold text-ink/55 underline-offset-2 hover:text-ink hover:underline"
        >
          Saltar el paseo
        </button>
        <motion.button
          type="button"
          onClick={() => tourEvent({ type: "next" })}
          whileHover={{ x: 2 }}
          whileTap={{ scale: 0.95 }}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-paper"
        >
          {last ? "Terminar" : "Siguiente"}
          <ArrowRight className="size-3.5" strokeWidth={3} aria-hidden />
        </motion.button>
      </div>
    </motion.div>
  );
}

/**
 * Foco: la pantalla en tinta con un hueco redondeado sobre el objetivo, con un trazo de rotulador
 * alrededor. Cuatro bandas invisibles bloquean los clics fuera del hueco.
 */
function Spotlight({
  x,
  y,
  width,
  height,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
}) {
  const spring = { type: "spring", stiffness: 260, damping: 30 } as const;
  return (
    <>
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
        <defs>
          <mask id="tour-hole">
            <rect width="100%" height="100%" fill="white" />
            <motion.rect
              initial={false}
              animate={{ x, y, width, height }}
              transition={spring}
              rx={16}
              fill="black"
            />
          </mask>
          <pattern id="tour-tone" width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="3.5" cy="3.5" r="1" fill="var(--color-paper)" opacity="0.07" />
          </pattern>
        </defs>
        <g mask="url(#tour-hole)">
          <rect width="100%" height="100%" fill="var(--color-ink-deep)" opacity="0.78" />
          <rect width="100%" height="100%" fill="url(#tour-tone)" />
        </g>
      </svg>
      <motion.span
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 rounded-[18px] border-2 border-dashed border-sakura"
        initial={false}
        animate={{ x: x - 4, y: y - 4, width: width + 8, height: height + 8 }}
        transition={spring}
      >
        <motion.span
          className="absolute -inset-1 rounded-[22px] border-2 border-sakura/40"
          animate={{ opacity: [0.9, 0], scale: [1, 1.06] }}
          transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY, ease: "easeOut" }}
        />
      </motion.span>
      {/* Bandas que tapan los clics fuera del hueco (arriba, abajo, izquierda, derecha). */}
      <div
        className="pointer-events-auto absolute inset-x-0 top-0"
        style={{ height: Math.max(0, y) }}
      />
      <div
        className="pointer-events-auto absolute inset-x-0 bottom-0"
        style={{ top: y + height }}
      />
      <div
        className="pointer-events-auto absolute left-0"
        style={{ top: y, height, width: Math.max(0, x) }}
      />
      <div
        className="pointer-events-auto absolute right-0"
        style={{ top: y, height, left: x + width }}
      />
    </>
  );
}

/** Con la paleta abierta, una nota fija bajo ella con qué se puede hacer dentro. */
function PaletteCaption() {
  const session = useSession();
  const add = IS_MAC ? "⌘↵" : "Ctrl ↵";
  return (
    <motion.div
      className="pointer-events-none fixed inset-x-0 bottom-8 z-[55] flex justify-center px-6"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
    >
      <p
        role="status"
        className="max-w-lg rounded-2xl border-2 border-paper bg-paper px-4 py-3 text-center text-sm font-medium text-ink shadow-[4px_4px_0_0_var(--color-ink-deep)]"
      >
        <span className="font-display mr-2 text-hanko">1/3</span>
        Escribe un nombre y muévete con las flechas: <Key>↵</Key> abre su ficha
        {session.status === "signed-in" ? (
          <>
            {" "}
            y <Key>{add}</Key> lo añade a Plan to Watch
          </>
        ) : null}
        . Cierra con <Key>esc</Key> para seguir.
      </p>
    </motion.div>
  );
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="mx-0.5 rounded-md bg-ink px-1.5 py-0.5 font-sans text-[0.7rem] font-bold text-paper">
      {children}
    </kbd>
  );
}
