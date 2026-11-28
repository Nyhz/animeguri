import { useSyncExternalStore } from "react";

/**
 * Valor pequeño persistido en `localStorage` y reactivo en React.
 * Para preferencias de UI y "vistos recientemente"; no para datos de la lista.
 */
export function createLocalStore<T>(key: string, initial: T, isValid: (v: unknown) => v is T) {
  const listeners = new Set<() => void>();
  let value: T = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (isValid(parsed)) value = parsed;
    }
  } catch {
    // Valor corrupto o storage no disponible: se usa el inicial.
  }

  const get = () => value;
  const set = (next: T | ((prev: T) => T)) => {
    value = typeof next === "function" ? (next as (prev: T) => T)(value) : next;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Sin espacio o sin storage: el valor sigue en memoria.
    }
    for (const l of listeners) l();
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const use = () => useSyncExternalStore(subscribe, get, get);

  return { get, set, subscribe, use };
}
