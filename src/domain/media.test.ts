import { describe, expect, it } from "vitest";
import { formatBirthday, formatFuzzyDate, seasonOf } from "./media";

describe("seasonOf", () => {
  it.each([
    ["2026-01-15", "WINTER"],
    ["2026-03-31", "WINTER"],
    ["2026-04-01", "SPRING"],
    ["2026-07-10", "SUMMER"],
    ["2026-09-30", "SUMMER"],
    ["2026-10-01", "FALL"],
    ["2026-12-31", "FALL"],
  ])("%s → %s", (iso, season) => {
    expect(seasonOf(new Date(`${iso}T12:00:00`))).toEqual({ season, year: 2026 });
  });
});

describe("formatFuzzyDate", () => {
  it("muestra solo lo que se sabe", () => {
    expect(formatFuzzyDate({ year: 2026, month: 10, day: 3 })).toBe("3 oct 2026");
    expect(formatFuzzyDate({ year: 2026, month: 10, day: null })).toBe("oct 2026");
    expect(formatFuzzyDate({ year: 2026, month: null, day: null })).toBe("2026");
    expect(formatFuzzyDate(null)).toBeNull();
  });
});

describe("formatBirthday", () => {
  it("no muestra el año", () => {
    expect(formatBirthday(10, 3)).toBe("3 oct");
    expect(formatBirthday(10, null)).toBe("oct");
    expect(formatBirthday(null, 3)).toBeNull();
  });
});
