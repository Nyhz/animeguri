import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/lib/local-store";
import {
  finishTour,
  finishWelcome,
  initialProgress,
  isProgress,
  markHint,
  resetHints,
  TOUR_START,
  type TourEvent,
  type TourState,
  tourReducer,
  WELCOME_STEPS,
  type WelcomeStepId,
  welcomeSteps,
} from "./logic";

const KEY = "animeguri:onboarding";
/** La caché del usuario (`library/session.ts`) solo existe si había sesión iniciada. */
const hadSession = localStorage.getItem("animeguri:viewer") !== null;
const stored = localStorage.getItem(KEY) !== null;

/** Lo ya visto de la bienvenida, el paseo y las pistas (en este equipo). */
export const onboarding = createLocalStore(KEY, initialProgress(hadSession), isProgress);

// Se guarda ya en el primer arranque: si no, cerrar sesión antes de verla haría que un usuario
// antiguo pareciera nuevo en el siguiente arranque.
if (!stored) onboarding.set(onboarding.get());

// `pnpm demo` / `pnpm dev`: `?bienvenida` vuelve a enseñarlo todo como en un perfil limpio.
if (
  (import.meta.env.DEV || import.meta.env.VITE_DEMO === "1") &&
  new URLSearchParams(location.search).has("bienvenida")
) {
  onboarding.set(initialProgress(false));
}

// --- Estado en marcha (no se guarda) ---------------------------------------------------------

interface Runtime {
  /** Pasos de la bienvenida abierta, o `null` si está cerrada. */
  welcome: WelcomeStepId[] | null;
  tour: TourState | null;
}

let runtime: Runtime = { welcome: welcomeSteps(onboarding.get()), tour: null };
if (runtime.welcome?.length === 0) runtime = { ...runtime, welcome: null };

const listeners = new Set<() => void>();
function setRuntime(next: Partial<Runtime>): void {
  runtime = { ...runtime, ...next };
  for (const l of listeners) l();
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useOnboardingRuntime(): Runtime {
  return useSyncExternalStore(subscribe, () => runtime);
}

/** Algo del primer arranque ocupa la pantalla: no hay que abrir la paleta ni enseñar pistas. */
export function isOnboardingBusy(): boolean {
  return runtime.welcome !== null || runtime.tour !== null;
}

export function isWelcomeOpen(): boolean {
  return runtime.welcome !== null;
}

export function openWelcome(): void {
  setRuntime({ welcome: WELCOME_STEPS.map((s) => s.id), tour: null });
}

export function closeWelcome(how: "done" | "skipped", thenTour = false): void {
  onboarding.set((p) => {
    const next = finishWelcome(p, how);
    return how === "skipped" || thenTour ? next : finishTour(next, "skipped");
  });
  setRuntime({ welcome: null });
  if (thenTour) startTour();
}

export function startTour(): void {
  setRuntime({ tour: TOUR_START });
}

export function tourEvent(event: TourEvent): void {
  if (!runtime.tour) return;
  const next = tourReducer(runtime.tour, event);
  if (next === runtime.tour) return;
  if (!next) onboarding.set((p) => finishTour(p, "done"));
  setRuntime({ tour: next });
}

export function skipTour(): void {
  onboarding.set((p) => finishTour(p, "skipped"));
  setRuntime({ tour: null });
}

export function seeHint(id: string): void {
  onboarding.set((p) => markHint(p, id));
}

export function showHintsAgain(): void {
  onboarding.set(resetHints);
}
