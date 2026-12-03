/**
 * Nota interna: entero de 0 a 100, donde 0 significa "sin nota".
 * Cada proveedor la traduce a su escala (SPEC §3).
 */
export type Score = number;

/** Escalas de nota que puede preferir el usuario. Coinciden con las de AniList; MAL es `POINT_10`. */
export type ScoreFormat = "POINT_100" | "POINT_10_DECIMAL" | "POINT_10" | "POINT_5" | "POINT_3";

export const NO_SCORE: Score = 0;

/** Valor máximo de cada escala. */
export const SCORE_MAX: Record<ScoreFormat, number> = {
  POINT_100: 100,
  POINT_10_DECIMAL: 10,
  POINT_10: 10,
  POINT_5: 5,
  POINT_3: 3,
};

/** Paso mínimo entre valores de cada escala. */
export const SCORE_STEP: Record<ScoreFormat, number> = {
  POINT_100: 1,
  POINT_10_DECIMAL: 0.5,
  POINT_10: 1,
  POINT_5: 1,
  POINT_3: 1,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Normaliza cualquier número a una nota interna válida. */
export function normalizeScore(value: number): Score {
  if (!Number.isFinite(value)) return NO_SCORE;
  return clamp(Math.round(value), 0, 100);
}

/** Nota interna → valor en la escala indicada (0 = sin nota). */
export function toScoreFormat(score: Score, format: ScoreFormat): number {
  const s = normalizeScore(score);
  if (s === NO_SCORE) return 0;
  switch (format) {
    case "POINT_100":
      return s;
    case "POINT_10_DECIMAL":
      return Math.max(0.5, Math.round(s / 5) / 2);
    case "POINT_10":
      return clamp(Math.round(s / 10), 1, 10);
    case "POINT_5":
      return clamp(Math.round(s / 20), 1, 5);
    case "POINT_3":
      // 1 => :(, 2 => :|, 3 => :)
      if (s <= 35) return 1;
      if (s <= 60) return 2;
      return 3;
  }
}

/** Valor en la escala indicada → nota interna. */
export function fromScoreFormat(value: number, format: ScoreFormat): Score {
  if (!Number.isFinite(value) || value <= 0) return NO_SCORE;
  const v = clamp(value, 0, SCORE_MAX[format]);
  switch (format) {
    case "POINT_100":
      return normalizeScore(v);
    case "POINT_10_DECIMAL":
    case "POINT_10":
      return normalizeScore(v * 10);
    case "POINT_5":
      return normalizeScore(v * 20);
    case "POINT_3":
      return [0, 30, 60, 90][Math.round(v)] ?? NO_SCORE;
  }
}

/** Texto para mostrar una nota en la escala del usuario. */
export function formatScore(score: Score, format: ScoreFormat): string {
  const value = toScoreFormat(score, format);
  if (value === 0) return "—";
  if (format === "POINT_3") return [":(", ":|", ":)"][value - 1] ?? "—";
  if (format === "POINT_5") return "★".repeat(value);
  // Coma decimal y sin ",0": 7 y 7,5 (como se escribe en español).
  if (format === "POINT_10_DECIMAL") return String(value).replace(".", ",");
  return String(value);
}

/**
 * ¿Guarda la escala medios puntos sobre 10? Solo la decimal y la de 100: con "10 Point" AniList
 * redondea a entero (y MAL no tiene decimales).
 */
export function supportsHalfPoints(format: ScoreFormat): boolean {
  return format === "POINT_10_DECIMAL" || format === "POINT_100";
}
