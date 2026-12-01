import { describe, expect, it } from "vitest";
import type { StremioVideo } from "../types";
import { type BoundState, bindStremio, type StremioBinding } from "./session";

const T0 = 1_800_000_000_000;
const ep13: StremioVideo = { mediaType: "series", id: "tt13706018:1:13", filename: null, at: T0 };
const ep14: StremioVideo = { ...ep13, id: "tt13706018:1:14", at: T0 + 24 * 60_000 };

/** Lecturas seguidas: [segundos desde T0, vídeo del addon, título de Stremio] → estados. */
function run(steps: [number, StremioVideo | null, string | null][]): BoundState[] {
  let binding: StremioBinding | null = null;
  return steps.map(([s, video, title]) => {
    const result = bindStremio(binding, video, title, T0 + s * 1000);
    binding = result.binding;
    return result.state;
  });
}

describe("¿el vídeo del addon es el que suena?", () => {
  it("sin addon o sin peticiones no se sabe nada", () => {
    expect(run([[0, null, "Proyecto Apple"]])).toEqual(["none"]);
  });

  it("mientras Stremio publique el mismo título, sigue siendo ese vídeo", () => {
    expect(
      run([
        [2, ep13, "Proyecto Apple"],
        [600, ep13, "Proyecto Apple"],
        [1400, ep13, "Proyecto Apple"],
      ]),
    ).toEqual(["current", "current", "current"]);
  });

  it("el título puede cambiar en los primeros segundos (Stremio lo fija al cargar)", () => {
    expect(
      run([
        [2, ep13, "SPY x FAMILY - S01E13.mkv"],
        [7, ep13, "Proyecto Apple"],
        [300, ep13, "Proyecto Apple"],
      ]),
    ).toEqual(["current", "current", "current"]);
  });

  it("un corte (recargar el vídeo) no lo desata", () => {
    expect(
      run([
        [2, ep13, "Proyecto Apple"],
        [600, ep13, null],
        [605, ep13, null],
        [615, ep13, "Proyecto Apple"],
      ]),
    ).toEqual(["current", "none", "none", "current"]);
  });

  it("al saltar al siguiente: se espera a la petición nueva y se ata a ella", () => {
    const min24 = 24 * 60;
    expect(
      run([
        [2, ep13, "Proyecto Apple"],
        [min24 - 1, ep13, "Objetivo: desactivar la bomba"],
        [min24 + 4, ep14, "Objetivo: desactivar la bomba"],
        [min24 + 600, ep14, "Objetivo: desactivar la bomba"],
      ]),
    ).toEqual(["current", "wait", "current", "current"]);
  });

  it("si cambia el título y no llega petición, suena algo que el addon no conoce", () => {
    expect(
      run([
        [2, ep13, "Proyecto Apple"],
        [900, ep13, "un enlace suelto"],
        [920, ep13, "un enlace suelto"],
        [935, ep13, "un enlace suelto"],
        // Y si vuelve el de antes, vuelve a valer.
        [990, ep13, "Proyecto Apple"],
      ]),
    ).toEqual(["current", "wait", "wait", "none", "current"]);
  });

  it("volver a poner el mismo episodio es otra reproducción", () => {
    const again = { ...ep13, at: T0 + 3_600_000 };
    expect(
      run([
        [2, ep13, "Proyecto Apple"],
        [3602, again, "Proyecto Apple"],
      ]),
    ).toEqual(["current", "current"]);
  });
});
