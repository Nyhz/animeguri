import { useEffect, useState } from "react";

/**
 * Bus mínimo de "celebraciones": cuando un anime se completa, las tarjetas y la ficha que lo
 * muestran reproducen el estampado 完. Se dispara desde las acciones, no desde la UI.
 */
type Listener = (mediaId: number) => void;
const listeners = new Set<Listener>();

export function celebrate(mediaId: number): void {
  for (const l of listeners) l(mediaId);
}

/** `true` durante la animación de completado de este anime. */
export function useCelebration(mediaId: number, durationMs = 1800): boolean {
  const [active, setActive] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listener: Listener = (id) => {
      if (id !== mediaId) return;
      setActive(true);
      clearTimeout(timer);
      timer = setTimeout(() => setActive(false), durationMs);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      clearTimeout(timer);
    };
  }, [mediaId, durationMs]);
  return active;
}
