import { describe, expect, it } from "vitest";
import {
  formatScore,
  fromScoreFormat,
  normalizeScore,
  type ScoreFormat,
  supportsHalfPoints,
  toScoreFormat,
} from "./score";

const FORMATS: ScoreFormat[] = ["POINT_100", "POINT_10_DECIMAL", "POINT_10", "POINT_5", "POINT_3"];

describe("score", () => {
  it("0 es siempre 'sin nota' en todas las escalas", () => {
    for (const f of FORMATS) {
      expect(toScoreFormat(0, f)).toBe(0);
      expect(fromScoreFormat(0, f)).toBe(0);
      expect(formatScore(0, f)).toBe("—");
    }
  });

  it("una nota baja nunca se convierte en 'sin nota'", () => {
    for (const f of FORMATS) expect(toScoreFormat(1, f)).toBeGreaterThan(0);
  });

  it("ida y vuelta sin pérdida para cada valor de cada escala", () => {
    const values: Record<ScoreFormat, number[]> = {
      POINT_100: Array.from({ length: 100 }, (_, i) => i + 1),
      POINT_10_DECIMAL: Array.from({ length: 20 }, (_, i) => (i + 1) / 2),
      POINT_10: Array.from({ length: 10 }, (_, i) => i + 1),
      POINT_5: [1, 2, 3, 4, 5],
      POINT_3: [1, 2, 3],
    };
    for (const f of FORMATS) {
      for (const v of values[f]) expect(toScoreFormat(fromScoreFormat(v, f), f)).toBe(v);
    }
  });

  it("convierte entre escalas de forma razonable", () => {
    expect(fromScoreFormat(8, "POINT_10")).toBe(80);
    expect(fromScoreFormat(7.5, "POINT_10_DECIMAL")).toBe(75);
    expect(toScoreFormat(85, "POINT_10")).toBe(9);
    expect(toScoreFormat(85, "POINT_5")).toBe(4);
    expect(toScoreFormat(85, "POINT_3")).toBe(3);
  });

  it("acota valores fuera de rango", () => {
    expect(normalizeScore(140)).toBe(100);
    expect(normalizeScore(-3)).toBe(0);
    expect(normalizeScore(Number.NaN)).toBe(0);
    expect(fromScoreFormat(12, "POINT_10")).toBe(100);
  });

  it("formatea según la escala", () => {
    expect(formatScore(75, "POINT_10_DECIMAL")).toBe("7,5");
    expect(formatScore(70, "POINT_10_DECIMAL")).toBe("7");
    expect(formatScore(80, "POINT_5")).toBe("★★★★");
    expect(formatScore(90, "POINT_3")).toBe(":)");
    expect(formatScore(73, "POINT_100")).toBe("73");
  });

  it("solo la escala decimal y la de 100 guardan medios puntos", () => {
    expect(FORMATS.filter(supportsHalfPoints)).toEqual(["POINT_100", "POINT_10_DECIMAL"]);
  });
});
