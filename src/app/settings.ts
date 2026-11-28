import { createLocalStore } from "@/lib/local-store";

export type TitleLanguage = "account" | "romaji" | "english" | "native";
export type MotionPreference = "system" | "reduce" | "full";

export interface Settings {
  /** Idioma de los títulos: como en la cuenta de AniList o forzado. */
  titleLanguage: TitleLanguage;
  /** Animaciones: seguir al sistema (`prefers-reduced-motion`), reducirlas o mantenerlas. */
  motion: MotionPreference;
}

const DEFAULTS: Settings = { titleLanguage: "account", motion: "system" };

function isSettings(v: unknown): v is Settings {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    ["account", "romaji", "english", "native"].includes(String(s.titleLanguage)) &&
    ["system", "reduce", "full"].includes(String(s.motion))
  );
}

/** Ajustes de la app (no de la cuenta), guardados en este equipo. */
export const settings = createLocalStore<Settings>("animeguri:settings", DEFAULTS, isSettings);

export function updateSettings(patch: Partial<Settings>): void {
  settings.set((current) => ({ ...current, ...patch }));
}
