import { describe, expect, it } from "vitest";
import {
  finishTour,
  finishWelcome,
  initialProgress,
  isProgress,
  markHint,
  ONBOARDING_VERSION,
  placeBubble,
  resetHints,
  TOUR_START,
  type TourState,
  tourReducer,
  welcomeSteps,
} from "./logic";

describe("progreso del primer arranque", () => {
  it("la primera vez enseña la bienvenida entera", () => {
    const p = initialProgress(false);
    expect(welcomeSteps(p)).toEqual(["cover", "account", "playback", "done"]);
  });

  it("quien ya tenía sesión no ve la bienvenida ni el paseo, pero sí las pistas", () => {
    const p = initialProgress(true);
    expect(welcomeSteps(p)).toEqual([]);
    expect(p.tour).toBe("done");
    expect(p.hints).toEqual([]);
  });

  it("al terminarla o saltarla deja de salir", () => {
    for (const how of ["done", "skipped"] as const) {
      const p = finishWelcome(initialProgress(false), how);
      expect(p.welcome).toBe(how);
      expect(p.version).toBe(ONBOARDING_VERSION);
      expect(welcomeSteps(p)).toEqual([]);
    }
  });

  it("en una versión futura enseña solo los pasos nuevos", () => {
    const seen = finishWelcome(initialProgress(false), "done");
    const steps = [
      { id: "cover", since: 1 },
      { id: "playback", since: ONBOARDING_VERSION + 1 },
    ] as const;
    expect(welcomeSteps(seen, steps)).toEqual(["playback"]);
  });

  it("las pistas se marcan una vez y se pueden reiniciar", () => {
    let p = markHint(initialProgress(false), "context");
    p = markHint(p, "context");
    expect(p.hints).toEqual(["context"]);
    expect(resetHints(p).hints).toEqual([]);
  });

  it("valida lo guardado", () => {
    expect(isProgress(finishTour(initialProgress(false), "skipped"))).toBe(true);
    expect(isProgress({ version: 1, welcome: "x", tour: "done", hints: [] })).toBe(false);
    expect(isProgress({ version: 1, welcome: "done", tour: "done", hints: [3] })).toBe(false);
    expect(isProgress(null)).toBe(false);
  });
});

describe("paseo", () => {
  const run = (events: Parameters<typeof tourReducer>[1][]) =>
    events.reduce<TourState | null>((s, e) => (s ? tourReducer(s, e) : null), TOUR_START);

  it("avanza haciendo las acciones", () => {
    expect(run([{ type: "palette", open: true }])).toEqual({ step: "search", phase: "palette" });
    expect(
      run([
        { type: "palette", open: true },
        { type: "palette", open: false },
      ]),
    ).toEqual({ step: "lists", phase: "point" });
    expect(
      run([
        { type: "palette", open: true },
        { type: "palette", open: false },
        { type: "navigate", path: "/list/watching" },
        { type: "navigate", path: "/settings" },
      ]),
    ).toBeNull();
  });

  it("cerrar la paleta sin haberla abierto no avanza", () => {
    expect(run([{ type: "palette", open: false }])).toEqual(TOUR_START);
  });

  it("navegar a otro sitio no avanza", () => {
    expect(run([{ type: "next" }, { type: "navigate", path: "/calendar" }])?.step).toBe("lists");
    expect(run([{ type: "next" }, { type: "next" }, { type: "navigate", path: "/" }])?.step).toBe(
      "settings",
    );
  });

  it("«Siguiente» siempre avanza y termina tras la última parada", () => {
    expect(run([{ type: "next" }])?.step).toBe("lists");
    expect(run([{ type: "next" }, { type: "next" }, { type: "next" }])).toBeNull();
  });
});

describe("colocación de bocadillos", () => {
  const viewport = { width: 1000, height: 800 };
  const size = { width: 200, height: 100 };

  it("se pone en el lado pedido si cabe", () => {
    const p = placeBubble({ x: 400, y: 20, width: 200, height: 40 }, size, "bottom", viewport);
    expect(p.side).toBe("bottom");
    expect(p.y).toBe(20 + 40 + 14);
    expect(p.x).toBe(400);
    expect(p.arrow).toBe(100);
  });

  it("cambia al lado contrario si no cabe", () => {
    const p = placeBubble({ x: 400, y: 750, width: 100, height: 40 }, size, "bottom", viewport);
    expect(p.side).toBe("top");
  });

  it("no se sale de la ventana y la cola sigue apuntando al objetivo", () => {
    const p = placeBubble({ x: 0, y: 300, width: 40, height: 40 }, size, "top", viewport);
    expect(p.x).toBe(12);
    expect(p.arrow).toBe(20);
    const r = placeBubble({ x: 10, y: 0, width: 60, height: 40 }, size, "right", viewport);
    expect(r.side).toBe("right");
    expect(r.y).toBe(12);
  });
});
