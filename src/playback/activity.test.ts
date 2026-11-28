import { describe, expect, it } from "vitest";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import { toActivity, toUnknownActivity } from "./activity";

const base = {
  entry: entryFixture({
    media: mediaFixture({
      id: 154587,
      episodes: 28,
      cover: { url: "https://img/cover.jpg", color: null },
    }),
  }),
  episode: 7,
  positionMs: 600_000,
  durationMs: 1_440_000,
  playing: true,
  since: 1_000,
};

describe("toActivity", () => {
  it("viendo con posición: episodio de total y tiempo restante", () => {
    const a = toActivity(base, 10_000_000);
    expect(a).toMatchObject({
      type: 3,
      details: "Sousou no Frieren",
      state: "Episodio 7 de 28",
      timestamps: { start: 9_400_000, end: 10_840_000 },
      assets: { large_image: "https://img/cover.jpg" },
      buttons: [{ label: "Ver en AniList", url: "https://anilist.co/anime/154587" }],
    });
  });

  it("en pausa: sin tiempo y lo dice", () => {
    const a = toActivity({ ...base, playing: false });
    expect(a.state).toBe("Episodio 7 de 28 (en pausa)");
    expect(a).not.toHaveProperty("timestamps");
  });

  it("sin posición: cuenta desde que empezó", () => {
    expect(toActivity({ ...base, positionMs: null, durationMs: null }).timestamps).toEqual({
      start: 1_000,
    });
  });
});

describe("toUnknownActivity", () => {
  it("muestra el título y episodio del reproductor con el icono de la app", () => {
    const a = toUnknownActivity(
      { title: "Dandadan", episode: 3, positionMs: 60_000, durationMs: 1_400_000, playing: true },
      0,
      1_000_000,
    );
    expect(a).toMatchObject({
      type: 3,
      details: "Dandadan",
      state: "Episodio 3",
      timestamps: { start: 940_000, end: 2_340_000 },
      assets: { large_image: "animeguri" },
    });
  });
});
