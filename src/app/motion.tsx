import { MotionConfig, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect } from "react";
import { settings } from "./settings";

/** `true` si hay que reducir animaciones: por ajuste o por la preferencia del sistema. */
export function useReduceMotion(): boolean {
  const pref = settings.use().motion;
  const system = useReducedMotion() ?? false;
  return pref === "reduce" || (pref === "system" && system);
}

/**
 * Aplica el ajuste de animaciones a Motion y al CSS. Con "reducir", la clase `reduce-motion`
 * corta las transiciones CSS; con "sistema", las clases `motion-reduce:` siguen al sistema.
 */
export function AppMotion({ children }: { children: ReactNode }) {
  const pref = settings.use().motion;
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", pref === "reduce");
  }, [pref]);
  return (
    <MotionConfig reducedMotion={pref === "reduce" ? "always" : pref === "full" ? "never" : "user"}>
      {children}
    </MotionConfig>
  );
}
