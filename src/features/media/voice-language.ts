import { createLocalStore } from "@/lib/local-store";

/** Idioma de doblaje preferido para los actores de voz ("Japanese", "Spanish"…). */
export const voiceLanguage = createLocalStore<string>(
  "animeguri:voice-language",
  "Japanese",
  (v): v is string => typeof v === "string" && v.length > 0,
);

/** Idiomas con actores en la lista, con el japonés primero y el resto por frecuencia. */
export function availableLanguages(groups: { voiceActors: { language: string }[] }[]): string[] {
  const count = new Map<string, number>();
  for (const g of groups) {
    for (const lang of new Set(g.voiceActors.map((va) => va.language))) {
      count.set(lang, (count.get(lang) ?? 0) + 1);
    }
  }
  return [...count.entries()]
    .sort(([a, ca], [b, cb]) => (a === "Japanese" ? -1 : b === "Japanese" ? 1 : cb - ca))
    .map(([lang]) => lang);
}
