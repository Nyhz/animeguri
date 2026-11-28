import { describe, expect, it } from "vitest";
import { contrastRatio, INK, parseHex, readableAccent } from "./color";

describe("color", () => {
  it("parsea hex de 3 y 6 dígitos", () => {
    expect(parseHex("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex("#e4a15d")).toEqual({ r: 228, g: 161, b: 93 });
    expect(parseHex("rojo")).toBeNull();
  });

  it("deja igual un color que ya se lee bien", () => {
    expect(readableAccent("#f4a8c4")).toBe("#f4a8c4");
  });

  it("aclara un color oscuro hasta que se lea", () => {
    const accent = readableAccent("#1a1a35");
    expect(accent).not.toBe("#1a1a35");
    expect(contrastRatio(accent ?? "", INK)).toBeGreaterThanOrEqual(4.5);
  });

  it("devuelve null sin color", () => {
    expect(readableAccent(null)).toBeNull();
    expect(readableAccent("")).toBeNull();
  });
});
