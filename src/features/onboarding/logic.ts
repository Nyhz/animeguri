/**
 * Lógica pura del primer arranque (SPEC §9): qué se enseña según lo que ya se ha visto, la
 * máquina de estados del paseo y la colocación de los bocadillos. Sin React ni `localStorage`.
 */

export type StepState = "pending" | "done" | "skipped";

export interface OnboardingProgress {
  /** Versión de la bienvenida que se vio por última vez (para enseñar solo lo nuevo). */
  version: number;
  welcome: StepState;
  tour: StepState;
  /** Pistas en contexto ya vistas. */
  hints: string[];
}

/** Súbela al añadir pasos a la bienvenida, con `since` en los pasos nuevos. */
export const ONBOARDING_VERSION = 1;

export const WELCOME_STEPS = [
  { id: "cover", since: 1 },
  { id: "account", since: 1 },
  { id: "playback", since: 1 },
  { id: "done", since: 1 },
] as const satisfies readonly { id: string; since: number }[];

export type WelcomeStepId = (typeof WELCOME_STEPS)[number]["id"];

const STATES: readonly string[] = ["pending", "done", "skipped"];

export function isProgress(v: unknown): v is OnboardingProgress {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    typeof p.version === "number" &&
    STATES.includes(String(p.welcome)) &&
    STATES.includes(String(p.tour)) &&
    Array.isArray(p.hints) &&
    p.hints.every((h) => typeof h === "string")
  );
}

/**
 * Estado de partida cuando no hay nada guardado. Quien ya tenía sesión (instaló una versión
 * anterior) no necesita la bienvenida ni el paseo; las pistas sí le salen.
 */
export function initialProgress(hadSession: boolean): OnboardingProgress {
  return hadSession
    ? { version: ONBOARDING_VERSION, welcome: "done", tour: "done", hints: [] }
    : { version: 0, welcome: "pending", tour: "pending", hints: [] };
}

/** Pasos de la bienvenida que tocan: todos la primera vez; después, solo los nuevos. */
export function welcomeSteps(
  progress: OnboardingProgress,
  steps: readonly { id: WelcomeStepId; since: number }[] = WELCOME_STEPS,
): WelcomeStepId[] {
  if (progress.welcome === "pending") return steps.map((s) => s.id);
  return steps.filter((s) => s.since > progress.version).map((s) => s.id);
}

export function finishWelcome(
  progress: OnboardingProgress,
  how: Exclude<StepState, "pending">,
): OnboardingProgress {
  return { ...progress, welcome: how, version: ONBOARDING_VERSION };
}

export function finishTour(
  progress: OnboardingProgress,
  how: Exclude<StepState, "pending">,
): OnboardingProgress {
  return { ...progress, tour: how };
}

export function markHint(progress: OnboardingProgress, id: string): OnboardingProgress {
  return progress.hints.includes(id) ? progress : { ...progress, hints: [...progress.hints, id] };
}

export function resetHints(progress: OnboardingProgress): OnboardingProgress {
  return { ...progress, hints: [] };
}

// --- Paseo ------------------------------------------------------------------------------------

export const TOUR_STEPS = ["search", "lists", "settings"] as const;
export type TourStepId = (typeof TOUR_STEPS)[number];

/** En "search", `palette` es cuando la paleta ya está abierta (se explica qué hacer dentro). */
export interface TourState {
  step: TourStepId;
  phase: "point" | "palette";
}

export type TourEvent =
  | { type: "next" }
  | { type: "palette"; open: boolean }
  | { type: "navigate"; path: string };

export const TOUR_START: TourState = { step: "search", phase: "point" };

/** Siguiente estado del paseo, o `null` si ha terminado. Cada parada avanza al hacer la acción. */
export function tourReducer(state: TourState, event: TourEvent): TourState | null {
  const advance = (): TourState | null => {
    const next = TOUR_STEPS[TOUR_STEPS.indexOf(state.step) + 1];
    return next ? { step: next, phase: "point" } : null;
  };
  if (event.type === "next") return advance();
  switch (state.step) {
    case "search":
      if (event.type !== "palette") return state;
      if (event.open) return { ...state, phase: "palette" };
      return state.phase === "palette" ? advance() : state;
    case "lists":
      return event.type === "navigate" && event.path.startsWith("/list/") ? advance() : state;
    case "settings":
      return event.type === "navigate" && event.path === "/settings" ? advance() : state;
  }
}

// --- Colocación de bocadillos -----------------------------------------------------------------

export type Side = "top" | "right" | "bottom" | "left";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Placement {
  x: number;
  y: number;
  side: Side;
  /** Posición de la cola a lo largo del borde del bocadillo (px desde su inicio). */
  arrow: number;
}

const OPPOSITE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/**
 * Coloca un bocadillo de tamaño `size` junto a `target`, en el lado pedido o en el contrario si
 * no cabe, y lo mantiene dentro de la ventana con un margen. La cola apunta al centro del objetivo.
 */
export function placeBubble(
  target: Rect,
  size: { width: number; height: number },
  side: Side,
  viewport: { width: number; height: number },
  gap = 14,
  margin = 12,
): Placement {
  const fits = (s: Side) => {
    switch (s) {
      case "top":
        return target.y - gap - size.height >= margin;
      case "bottom":
        return target.y + target.height + gap + size.height <= viewport.height - margin;
      case "left":
        return target.x - gap - size.width >= margin;
      case "right":
        return target.x + target.width + gap + size.width <= viewport.width - margin;
    }
  };
  const chosen = fits(side) || !fits(OPPOSITE[side]) ? side : OPPOSITE[side];
  const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
  const cx = target.x + target.width / 2;
  const cy = target.y + target.height / 2;

  if (chosen === "top" || chosen === "bottom") {
    const x = clamp(cx - size.width / 2, margin, viewport.width - margin - size.width);
    const y = chosen === "top" ? target.y - gap - size.height : target.y + target.height + gap;
    return { x, y, side: chosen, arrow: clamp(cx - x, 20, size.width - 20) };
  }
  const y = clamp(cy - size.height / 2, margin, viewport.height - margin - size.height);
  const x = chosen === "left" ? target.x - gap - size.width : target.x + target.width + gap;
  return { x, y, side: chosen, arrow: clamp(cy - y, 20, size.height - 20) };
}
