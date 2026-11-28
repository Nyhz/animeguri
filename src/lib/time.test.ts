import { describe, expect, it } from "vitest";
import { formatCountdown } from "./time";

const M = 60_000;
const H = 60 * M;
const D = 24 * H;

describe("formatCountdown", () => {
  it.each([
    [-5, "ya"],
    [0, "ya"],
    [20_000, "1 min"],
    [8 * M, "8 min"],
    [5 * H + 12 * M, "5 h 12 min"],
    [2 * H, "2 h"],
    [3 * D + 4 * H + 30 * M, "3 d 4 h"],
    [6 * D, "6 d"],
  ])("%d ms → %s", (ms, text) => {
    expect(formatCountdown(ms)).toBe(text);
  });
});
