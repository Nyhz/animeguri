import { useRouterState } from "@tanstack/react-router";
import { Lightbulb } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { usePaletteOpen } from "@/features/search/palette-store";
import { getSession } from "@/library/session";
import { Bubble, useTrackedRect } from "./Bubble";
import type { Side } from "./logic";
import { isOnboardingBusy, onboarding, seeHint, useOnboardingRuntime } from "./store";

interface HintDef {
  id: string;
  /** Dónde se ancla. Las pantallas solo marcan el sitio con `data-hint`. */
  selector: string;
  side: Side;
  title: string;
  text: string;
  needsSession: boolean;
  /** La acción que la pista enseña: si se hace (aunque la pista no haya salido), ya no hace falta. */
  done: (event: Event, anchor: Element | null) => boolean;
}

export const HINTS: HintDef[] = [
  {
    id: "now-playing",
    selector: '[data-hint="now-playing"]',
    side: "bottom",
    title: "Te ha reconocido",
    text: "Esto es lo que estás viendo. Al terminar el episodio se marca solo, y aquí puedes marcarlo ya.",
    needsSession: true,
    done: (e, anchor) => e.type === "pointerdown" && !!anchor?.contains(e.target as Node),
  },
  {
    id: "episodes",
    selector: '[data-hint="episodes"]',
    side: "top",
    title: "Marca de un clic",
    text: "Pulsa un episodio para marcar todos hasta ahí. Pulsar el último visto lo desmarca.",
    needsSession: true,
    done: (e) => e.type === "pointerdown" && !!(e.target as Element).closest?.("[data-episode]"),
  },
  {
    id: "context",
    selector: '[data-hint="context"] > :first-child',
    side: "right",
    title: "Prueba el clic derecho",
    text: "Sobre cualquier anime: moverlo de lista, sumar un episodio o quitarlo.",
    needsSession: true,
    done: (e) => e.type === "contextmenu",
  },
];

/** Tiempo que el sitio de una pista tiene que estar a la vista antes de que salga. */
const SETTLE_MS = 900;
/** Por debajo de la barra superior flotante. */
const TOP_BAR = 64;

function visible(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.top >= TOP_BAR && r.bottom <= window.innerHeight;
}

/**
 * Pistas en contexto (SPEC §9): un bocadillo la primera vez que algo poco visible aparece en
 * pantalla. Una sola a la vez, nunca con la bienvenida, el paseo o la paleta abiertos.
 */
export function Hints() {
  const progress = onboarding.use();
  const runtime = useOnboardingRuntime();
  const paletteOpen = usePaletteOpen();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [active, setActive] = useState<HintDef | null>(null);
  const blocked = paletteOpen || runtime.welcome !== null || runtime.tour !== null;

  // Hacer la acción cuenta como vista, haya salido la pista o no.
  useEffect(() => {
    const onEvent = (event: Event) => {
      for (const hint of HINTS) {
        if (onboarding.get().hints.includes(hint.id)) continue;
        if (hint.done(event, document.querySelector(hint.selector))) seeHint(hint.id);
      }
    };
    document.addEventListener("pointerdown", onEvent, true);
    document.addEventListener("contextmenu", onEvent, true);
    return () => {
      document.removeEventListener("pointerdown", onEvent, true);
      document.removeEventListener("contextmenu", onEvent, true);
    };
  }, []);

  // Busca una pista pendiente cuyo sitio lleve un rato a la vista.
  useEffect(() => {
    if (blocked) {
      setActive(null);
      return;
    }
    let candidate: { id: string; since: number } | null = null;
    const timer = setInterval(() => {
      if (isOnboardingBusy()) return;
      const signedIn = getSession().status === "signed-in";
      const seen = onboarding.get().hints;
      const hint = HINTS.find((h) => {
        if (seen.includes(h.id) || (h.needsSession && !signedIn)) return false;
        const el = document.querySelector(h.selector);
        return el !== null && visible(el);
      });
      if (!hint) {
        candidate = null;
        return;
      }
      if (candidate?.id !== hint.id) {
        candidate = { id: hint.id, since: Date.now() };
      } else if (Date.now() - candidate.since >= SETTLE_MS) {
        setActive((current) => current ?? hint);
      }
    }, 300);
    return () => clearInterval(timer);
  }, [blocked]);

  // Se cierra al verla (Entendido o la acción) y se suelta si cambia la pantalla.
  useEffect(() => {
    if (active && progress.hints.includes(active.id)) setActive(null);
  }, [active, progress.hints]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: al cambiar de pantalla, sin pista
  useEffect(() => setActive(null), [pathname]);

  const target = useTrackedRect(active?.selector ?? null);
  const shown = active && target && target.y >= TOP_BAR && target.y < window.innerHeight;

  return (
    <div className="pointer-events-none fixed inset-0 z-[35]">
      <AnimatePresence>
        {shown && (
          <motion.div
            key={active.id}
            className="pointer-events-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
          >
            <Bubble target={target} side={active.side} role="status" aria-live="polite">
              <div className="flex gap-3 p-3.5 pr-4">
                <motion.span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-[0.6rem] border-2 border-ink bg-sakura"
                  initial={{ rotate: -24, scale: 1.6 }}
                  animate={{ rotate: -6, scale: 1 }}
                  transition={{ type: "spring", stiffness: 520, damping: 16 }}
                >
                  <Lightbulb className="size-4" strokeWidth={2.75} />
                </motion.span>
                <div className="min-w-0">
                  <p className="font-display text-base leading-tight">{active.title}</p>
                  <p className="mt-1 text-sm leading-snug font-medium text-ink/75">{active.text}</p>
                  <button
                    type="button"
                    onClick={() => seeHint(active.id)}
                    className="mt-2.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-paper hover:bg-ink-raised"
                  >
                    Entendido
                  </button>
                </div>
              </div>
            </Bubble>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
