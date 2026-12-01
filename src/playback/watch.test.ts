import { describe, expect, it } from "vitest";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import {
  createTracker,
  type Effect,
  type Observed,
  POLL_MS,
  RECORD_TTL_MS,
  settleByHand,
  shown,
  step,
  type Tracker,
  toLog,
  verdict,
} from "./watch";

const min = 60_000;
const EP = 24 * min;

const frieren = entryFixture({ mediaId: 1, media: mediaFixture({ id: 1, episodes: 28 }) });
const dandadan = entryFixture({
  mediaId: 2,
  media: mediaFixture({
    id: 2,
    title: { display: "Dandadan", romaji: "Dandadan", english: null, native: null },
    episodes: 12,
  }),
});

const seen = (episode: number | null, positionMs: number | null, extra: Partial<Observed> = {}) =>
  ({
    entry: frieren,
    episode,
    source: "smtc",
    app: "stremio-shell-ng.exe",
    rawTitle: `Frieren S01E0${episode}`,
    positionMs,
    durationMs: positionMs === null ? null : EP,
    playing: true,
    ...extra,
  }) satisfies Observed;

/** Una sesión simulada: reloj propio, una lectura cada 5 s y todo lo que el motor decide. */
class Sim {
  tracker: Tracker;
  at = 1_800_000_000_000;
  effects: Effect[] = [];
  constructor(tracker: Tracker = createTracker()) {
    this.tracker = tracker;
  }
  read(observed: Observed | null, options: { ready?: boolean; readable?: boolean } = {}) {
    this.at += POLL_MS;
    const result = step(this.tracker, { observed, at: this.at, ...options });
    this.tracker = result.tracker;
    this.effects.push(...result.effects);
    return result.effects;
  }
  /** Reproduce de `from` a `to` (ms del vídeo) a velocidad normal. */
  play(episode: number, from: number, to: number, extra: Partial<Observed> = {}) {
    for (let pos = from; pos <= to; pos += POLL_MS) this.read(seen(episode, pos, extra));
    return this;
  }
  /** No suena nada durante `ms`. */
  nothing(ms: number) {
    for (let t = 0; t < ms; t += POLL_MS) this.read(null);
    return this;
  }
  /** Pasa tiempo sin lecturas (el equipo duerme, la app está cerrada). */
  sleep(ms: number) {
    this.at += ms;
    return this;
  }
  get marks() {
    return this.effects.filter((e) => e.kind === "mark");
  }
  get asks() {
    return this.effects.filter((e) => e.kind === "ask");
  }
}

describe("la regla", () => {
  it("visto: 10 minutos reproducidos y haber llegado al 75 %", () => {
    expect(verdict({ watchedMs: 10 * min, furthestMs: 18 * min, durationMs: EP })).toBe("watched");
    expect(verdict({ watchedMs: 20 * min, furthestMs: 17.9 * min, durationMs: EP })).toBe("no");
    expect(verdict({ watchedMs: 0, furthestMs: 5 * min, durationMs: EP })).toBe("no");
  });

  it("llegar al tramo final sin haberlo visto reproducirse no basta: es dudoso", () => {
    expect(verdict({ watchedMs: 9 * min, furthestMs: 23 * min, durationMs: EP })).toBe("unsure");
  });

  it("en episodios cortos basta con la mitad de lo que duran", () => {
    expect(verdict({ watchedMs: 2 * min, furthestMs: 3 * min, durationMs: 3.5 * min })).toBe(
      "watched",
    );
    expect(verdict({ watchedMs: 1 * min, furthestMs: 3 * min, durationMs: 3.5 * min })).toBe(
      "unsure",
    );
  });

  it("sin posición solo cuenta el tiempo: 15 minutos", () => {
    expect(verdict({ watchedMs: 15 * min, furthestMs: null, durationMs: null })).toBe("watched");
    expect(verdict({ watchedMs: 14 * min, furthestMs: null, durationMs: null })).toBe("no");
  });
});

describe("nunca mientras se está viendo", () => {
  it("el caso del episodio 8: llegar al ending no marca nada", () => {
    const sim = new Sim().play(8, 0, EP - 10_000);
    expect(sim.effects).toEqual([]);
    expect(shown(sim.tracker)?.episode).toBe(8);
  });

  it("al cerrar el reproductor se marca, pasada la espera", () => {
    const sim = new Sim().play(8, 0, 22 * min);
    sim.nothing(15_000);
    expect(sim.effects).toEqual([]);
    sim.nothing(10_000);
    expect(sim.effects).toEqual([
      { kind: "mark", reason: "closed", mediaId: 1, episode: 8, entry: frieren },
    ]);
    // Y una sola vez.
    sim.nothing(60_000);
    expect(sim.effects).toHaveLength(1);
  });

  it("al cerrarlo, «Viendo ahora» desaparece enseguida aunque la decisión espere", () => {
    const sim = new Sim().play(8, 0, 22 * min);
    sim.nothing(10_000);
    expect(shown(sim.tracker)).toBeNull();
    expect(sim.effects).toEqual([]);
  });

  it("cerrarlo antes del 75 % no marca", () => {
    const sim = new Sim().play(8, 0, 17 * min).nothing(60_000);
    expect(sim.effects).toEqual([]);
  });

  it("al empezar el siguiente se marca el anterior", () => {
    const sim = new Sim().play(8, 0, 21 * min);
    sim.read(seen(9, 0));
    expect(sim.effects).toEqual([]);
    sim.read(seen(9, 5000));
    expect(sim.effects).toEqual([
      { kind: "mark", reason: "next", mediaId: 1, episode: 8, entry: frieren },
    ]);
    expect(shown(sim.tracker)?.episode).toBe(9);
  });

  it("saltar al siguiente a medias no marca el anterior", () => {
    const sim = new Sim().play(8, 0, 12 * min).play(9, 0, 5 * min);
    expect(sim.effects).toEqual([]);
  });

  it("poner otro anime cuenta como cerrar el que se veía", () => {
    const sim = new Sim().play(8, 0, 22 * min);
    sim.read(seen(1, 0, { entry: dandadan }));
    sim.read(seen(1, 5000, { entry: dandadan }));
    expect(sim.marks).toMatchObject([{ reason: "closed", mediaId: 1, episode: 8 }]);
  });

  it("si el vídeo llega al final con el reproductor abierto, se marca entonces y solo una vez", () => {
    const sim = new Sim().play(8, 0, EP - 20_000);
    expect(sim.effects).toEqual([]);
    sim.play(8, EP - 15_000, EP);
    expect(sim.marks).toMatchObject([{ reason: "ended", episode: 8 }]);
    // Se queda parado en el último fotograma y luego se cierra.
    for (let i = 0; i < 20; i++) sim.read(seen(8, EP, { playing: false }));
    sim.nothing(60_000);
    expect(sim.effects).toHaveLength(1);
  });
});

describe("lo que no debe engañarlo", () => {
  it("un corte de unos segundos (recargar el vídeo, cambiar de fuente) no es cerrarlo", () => {
    const sim = new Sim().play(8, 0, 20 * min);
    const since = sim.tracker.session?.since;
    sim.nothing(15_000);
    sim.play(8, 20 * min, 21 * min);
    expect(sim.effects).toEqual([]);
    expect(sim.tracker.session?.since).toBe(since);
  });

  it("si la fuente falla, no ver nada no significa que se haya cerrado", () => {
    const sim = new Sim().play(8, 0, 20 * min);
    for (let i = 0; i < 12; i++) sim.read(null, { readable: false });
    expect(sim.effects).toEqual([]);
    expect(sim.tracker.session).not.toBeNull();
    // Pero no para siempre.
    for (let i = 0; i < 24; i++) sim.read(null, { readable: false });
    expect(sim.marks).toHaveLength(1);
  });

  it("arrastrar la barra hasta el final para mirar y volver no cuenta como haber llegado", () => {
    const sim = new Sim().play(8, 0, 12 * min);
    sim.read(seen(8, 23 * min));
    sim.play(8, 12 * min, 13 * min).nothing(60_000);
    expect(sim.effects).toEqual([]);
  });

  it("saltarse el opening sí deja seguir contando", () => {
    const sim = new Sim()
      .play(8, 0, 2 * min)
      .play(8, 3.5 * min, 22 * min)
      .nothing(30_000);
    expect(sim.marks).toHaveLength(1);
  });

  it("abrir un episodio que se retoma casi al final y cerrarlo no marca: pregunta", () => {
    const sim = new Sim().play(8, 22 * min, 22.5 * min).nothing(30_000);
    expect(sim.effects).toEqual([
      { kind: "ask", reason: "closed", mediaId: 1, episode: 8, entry: frieren },
    ]);
  });

  it("el tiempo en pausa no cuenta como visto", () => {
    const sim = new Sim().play(8, 18 * min, 20 * min);
    for (let i = 0; i < 12 * 30; i++) sim.read(seen(8, 20 * min, { playing: false }));
    sim.nothing(30_000);
    expect(sim.marks).toEqual([]);
    expect(sim.asks).toHaveLength(1);
  });

  it("si el equipo duerme, el hueco no suma tiempo visto", () => {
    const sim = new Sim().play(8, 18 * min, 19 * min);
    sim.sleep(8 * 60 * min);
    sim.play(8, 19 * min, 20 * min).nothing(30_000);
    expect(sim.marks).toEqual([]);
  });

  it("si el reproductor vuelve al principio al acabar, cuenta hasta dónde se llegó", () => {
    const sim = new Sim().play(8, 0, EP - 30_000);
    sim.read(seen(8, 0, { playing: false }));
    sim.read(seen(8, 0, { playing: false }));
    sim.nothing(30_000);
    expect(sim.marks).toMatchObject([{ reason: "closed", episode: 8 }]);
  });

  it("una lectura del mismo anime sin número de episodio no corta la sesión", () => {
    const sim = new Sim().play(8, 0, 20 * min);
    sim.read(seen(null, 20 * min + 5000));
    sim.read(seen(null, 20 * min + 10_000));
    expect(sim.effects).toEqual([]);
    expect(sim.tracker.session?.episode).toBe(8);
  });

  it("sin número de episodio no se marca nada", () => {
    const sim = new Sim();
    for (let pos = 0; pos <= 23 * min; pos += POLL_MS) sim.read(seen(null, pos));
    sim.nothing(60_000);
    expect(sim.effects).toEqual([]);
  });

  it("si la posición se atasca (el vídeo no carga), no se da por alcanzado el final", () => {
    const sim = new Sim().play(8, 0, 14 * min);
    for (let i = 0; i < 12 * 8; i++) sim.read(seen(8, 14 * min));
    sim.nothing(30_000);
    expect(sim.effects).toEqual([]);
  });
});

describe("varias sentadas y reinicios", () => {
  it("lo visto se acumula: dejarlo a medias y terminarlo otro día lo marca", () => {
    const sim = new Sim().play(8, 0, 16 * min).nothing(30_000);
    expect(sim.effects).toEqual([]);
    sim.sleep(20 * 60 * min);
    sim.play(8, 16 * min, 23 * min).nothing(30_000);
    expect(sim.marks).toMatchObject([{ reason: "closed", episode: 8 }]);
  });

  it("lo acumulado sobrevive a cerrar la app", () => {
    const first = new Sim().play(8, 0, 16 * min).nothing(30_000);
    const saved = JSON.parse(JSON.stringify(toLog(first.tracker)));
    const second = new Sim(createTracker(saved));
    second.play(8, 16 * min, 23 * min).nothing(30_000);
    expect(second.marks).toHaveLength(1);
  });

  it("si se apaga todo con el episodio terminado, se marca al volver a abrir la app", () => {
    const first = new Sim().play(8, 0, 23 * min);
    const saved = JSON.parse(JSON.stringify(toLog(first.tracker)));
    expect(saved.open).toBe("1:8");
    const second = new Sim(createTracker(saved));
    second.nothing(10_000);
    expect(second.effects).toEqual([]);
    second.nothing(5000);
    expect(second.effects).toEqual([
      { kind: "mark", reason: "last-time", mediaId: 1, episode: 8, entry: null },
    ]);
    expect(toLog(second.tracker).open).toBeNull();
  });

  it("al volver a abrir la app espera a que la lista esté cargada", () => {
    const first = new Sim().play(8, 0, 23 * min);
    const second = new Sim(createTracker(toLog(first.tracker)));
    for (let i = 0; i < 10; i++) second.read(null, { ready: false });
    expect(second.effects).toEqual([]);
    expect(toLog(second.tracker).open).toBe("1:8");
    second.nothing(15_000);
    expect(second.marks).toHaveLength(1);
  });

  it("si al reabrir la app el episodio sigue sonando, se sigue con él", () => {
    const first = new Sim().play(8, 0, 19 * min);
    const second = new Sim(createTracker(toLog(first.tracker)));
    second.play(8, 19 * min, 21 * min);
    expect(second.effects).toEqual([]);
    second.nothing(30_000);
    expect(second.marks).toMatchObject([{ reason: "closed" }]);
  });

  it("un episodio dejado a medias al cerrar la app no se marca al reabrirla", () => {
    const first = new Sim().play(8, 0, 12 * min);
    const second = new Sim(createTracker(toLog(first.tracker))).nothing(60_000);
    expect(second.effects).toEqual([]);
    expect(second.tracker.records["1:8"]).toBeDefined();
  });

  it("lo acumulado de un episodio a medias caduca", () => {
    const sim = new Sim().play(8, 0, 12 * min).nothing(30_000);
    sim.sleep(RECORD_TTL_MS).nothing(10_000);
    expect(sim.tracker.records).toEqual({});
  });
});

describe("después de decidir", () => {
  it("marcarlo a mano cierra el asunto: al cerrar no se marca ni se pregunta", () => {
    const sim = new Sim().play(8, 0, 22 * min);
    sim.tracker = settleByHand(sim.tracker, 1, 8);
    sim.play(8, 22 * min, 23 * min).nothing(30_000);
    expect(sim.effects).toEqual([]);
    expect(sim.tracker.records).toEqual({});
  });

  it("si ya se preguntó al llegar al final, no se pregunta otra vez al cerrar", () => {
    const sim = new Sim().play(8, 22 * min, EP);
    expect(sim.asks).toMatchObject([{ reason: "ended", episode: 8 }]);
    sim.nothing(60_000);
    expect(sim.effects).toHaveLength(1);
  });

  it("tras marcarlo, hace falta verlo otra vez para volver a marcarlo (por si se deshizo)", () => {
    const sim = new Sim().play(8, 0, 20 * min).nothing(30_000);
    expect(sim.marks).toHaveLength(1);
    // Se deshace y se sigue viendo lo poco que quedaba: ya no hay 10 minutos nuevos.
    sim.play(8, 20 * min, 23 * min).nothing(30_000);
    expect(sim.marks).toHaveLength(1);
    expect(sim.asks).toHaveLength(1);
  });
});

describe("fuentes sin posición fiable", () => {
  const vlc = { source: "window", app: "vlc.exe", playing: null } as const;

  it("sin posición (título de ventana): 15 minutos a la vista y se marca al cerrar", () => {
    const sim = new Sim();
    for (let t = 0; t <= 16 * min; t += POLL_MS) sim.read(seen(8, null, vlc));
    expect(sim.effects).toEqual([]);
    sim.nothing(30_000);
    expect(sim.marks).toMatchObject([{ reason: "closed", episode: 8 }]);
  });

  it("sin posición y menos de 15 minutos: nada", () => {
    const sim = new Sim();
    for (let t = 0; t <= 14 * min; t += POLL_MS) sim.read(seen(8, null, vlc));
    sim.nothing(30_000);
    expect(sim.effects).toEqual([]);
  });

  it("navegadores: la posición solo se actualiza al pausar o saltar, y se estima entre medias", () => {
    const sim = new Sim();
    // 20 minutos sonando con la posición clavada en el segundo 2.
    for (let t = 0; t <= 20 * min; t += POLL_MS) sim.read(seen(8, 2000));
    const estimated = sim.tracker.session?.positionMs ?? 0;
    expect(estimated).toBeGreaterThan(19.5 * min);
    expect(estimated).toBeLessThan(20.5 * min);
    expect(sim.effects).toEqual([]);
    // Al pausar, el navegador publica la posición real: no hay salto.
    sim.read(seen(8, 20 * min, { playing: false }));
    sim.nothing(30_000);
    expect(sim.marks).toMatchObject([{ reason: "closed", episode: 8 }]);
  });

  it("la estimación no pasa de la duración del vídeo", () => {
    const sim = new Sim();
    for (let t = 0; t <= 30 * min; t += POLL_MS) sim.read(seen(8, 2000));
    expect(sim.tracker.session?.positionMs).toBe(EP);
    expect(sim.marks).toMatchObject([{ reason: "ended" }]);
  });
});
