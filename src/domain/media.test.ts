import { describe, expect, it } from "vitest";
import { seasonOf } from "./media";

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
