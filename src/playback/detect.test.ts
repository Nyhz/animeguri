import { describe, expect, it } from "vitest";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import { detect } from "./detect";
import type { PlaybackSnapshot, SourceReport } from "./types";

const empty: SourceReport = { available: true, note: null, items: [], raw: null };
const snapshot = (patch: Partial<PlaybackSnapshot>): PlaybackSnapshot => ({
  platform: "windows",
  mediaSessions: empty,
  windows: empty,
  stremioServer: empty,
  vlc: empty,
  ...patch,
});
const signal = (title: string, extra: Partial<SourceReport["items"][number]> = {}) => ({
  app: "Stremio",
  title,
  subtitle: null,
  positionMs: null,
  durationMs: null,
  playing: true,
  ...extra,
});

const frieren = entryFixture({
  mediaId: 1,
  media: mediaFixture({
    id: 1,
    title: {
      display: "Sousou no Frieren",
      romaji: "Sousou no Frieren",
      english: "Frieren: Beyond Journey's End",
      native: null,
    },
    episodes: 28,
  }),
});

describe("detect", () => {
  it("reconoce lo que publica Stremio en los controles multimedia", () => {
    const { best } = detect(
      snapshot({
        mediaSessions: {
          ...empty,
          items: [
            signal("Frieren: Beyond Journey's End - S01E07", {
              positionMs: 600_000,
              durationMs: 1_440_000,
            }),
          ],
        },
      }),
      [frieren],
    );
    expect(best?.match.entry.mediaId).toBe(1);
    expect(best?.match.episode).toBe(7);
    expect(best?.candidate.source).toBe("smtc");
  });

  it("prueba también el subtítulo (serie en el artista, episodio en el título)", () => {
    const { best } = detect(
      snapshot({
        mediaSessions: {
          ...empty,
          items: [signal("Episode 7", { subtitle: "Sousou no Frieren" })],
        },
      }),
      [frieren],
    );
    expect(best?.match).toMatchObject({ episode: 7 });
  });

  it("usa el título de la ventana si no hay otra cosa", () => {
    const { best } = detect(
      snapshot({
        windows: {
          ...empty,
          items: [
            signal("Sousou no Frieren - 07.mkv - VLC media player", {
              app: "vlc.exe",
              playing: null,
            }),
          ],
        },
      }),
      [frieren],
    );
    expect(best?.candidate.source).toBe("window");
  });

  it("si no está en la lista, lo devuelve como desconocido", () => {
    const { best, unknown } = detect(
      snapshot({ mediaSessions: { ...empty, items: [signal("Dandadan - S01E03")] } }),
      [frieren],
    );
    expect(best).toBeNull();
    expect(unknown).toEqual({ title: "Dandadan", episode: 3 });
  });
});
