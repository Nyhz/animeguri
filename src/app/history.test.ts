import { describe, expect, it } from "vitest";
import { findOrigin } from "./history";

const trail = (...hrefs: string[]) => new Map(hrefs.map((h, i) => [i, h]));

describe("findOrigin", () => {
  it("anime → personaje vuelve al anime", () => {
    expect(findOrigin(trail("/list/watching", "/anime/1", "/character/5"), 2)).toBe(1);
  });

  it("anime → personaje → actor vuelve también al anime", () => {
    expect(findOrigin(trail("/anime/1", "/character/5", "/staff/9"), 2)).toBe(0);
  });

  it("si desde el actor se abre otro anime, ese anime vuelve al primero", () => {
    const t = trail("/anime/1", "/character/5", "/staff/9", "/anime/2", "/character/7");
    expect(findOrigin(t, 3)).toBe(0);
    expect(findOrigin(t, 4)).toBe(3);
  });

  it("las subpáginas no cuentan como origen, pero no rompen la cadena", () => {
    expect(findOrigin(trail("/anime/1", "/anime/1/characters", "/character/5"), 2)).toBe(0);
  });

  it("sin anime antes en la cadena (o fuera de una ficha) no hay botón", () => {
    expect(findOrigin(trail("/list/watching", "/character/5"), 1)).toBeNull();
    expect(findOrigin(trail("/anime/1", "/board"), 1)).toBeNull();
    expect(findOrigin(trail("/anime/1", "/list/watching", "/anime/2"), 2)).toBeNull();
  });
});
