import { describe, expect, it } from "vitest";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import { detect, isFinished, watchedEnough } from "./detect";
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
    expect(unknown).toMatchObject({ title: "Dandadan", episode: 3 });
  });
});

describe("informe real de Windows (Stremio 5 + YouTube en Brave)", () => {
  const apothecary = (id: number, display: string, english: string, episodes: number) =>
    entryFixture({
      mediaId: id,
      media: mediaFixture({
        id,
        title: { display, romaji: display, english, native: null },
        episodes,
      }),
    });
  const library = [
    apothecary(1, "Kusuriya no Hitorigoto", "The Apothecary Diaries", 24),
    apothecary(2, "Kusuriya no Hitorigoto 2nd Season", "The Apothecary Diaries Season 2", 24),
    apothecary(3, "Kusuriya no Hitorigoto 3rd Season", "The Apothecary Diaries Season 3", 12),
  ];
  const report = snapshot({
    mediaSessions: {
      ...empty,
      items: [
        signal("¡INSPECCIONAMOS LA CASA DE JONATAN ARMENGOL!", {
          app: "Brave",
          subtitle: "Hausum",
          positionMs: 716_203,
          durationMs: 2_214_601,
        }),
        signal("The Apothecary Diaries S01E01 Maomao", {
          app: "stremio-shell-ng.exe",
          positionMs: 15_015,
          durationMs: 1_372_000,
        }),
      ],
    },
    windows: {
      ...empty,
      items: [signal("Stremio", { app: "stremio-shell-ng.exe", playing: null })],
    },
  });

  it("reconoce el episodio de Stremio e ignora el vídeo de YouTube", () => {
    const { best, unknown } = detect(report, library);
    expect(best?.match.entry.mediaId).toBe(1);
    expect(best?.match.episode).toBe(1);
    expect(best?.candidate.signal.durationMs).toBe(1_372_000);
    expect(unknown).toBeNull();
  });

  it("la temporada de Stremio elige la entrada de AniList correcta", () => {
    const s2 = snapshot({
      mediaSessions: {
        ...empty,
        items: [
          signal("The Apothecary Diaries S02E05 The Jade Pavilion", {
            app: "stremio-shell-ng.exe",
          }),
        ],
      },
    });
    expect(detect(s2, library).best?.match.entry.mediaId).toBe(2);
  });

  it("lo desconocido solo se ofrece si viene de un reproductor, no del navegador", () => {
    const yt = snapshot({
      mediaSessions: {
        ...empty,
        items: [signal("Some Show - Episode 4 reaction", { app: "Brave" })],
      },
    });
    expect(detect(yt, library).unknown).toBeNull();
    const player = snapshot({
      mediaSessions: {
        ...empty,
        items: [signal("Dandadan S01E03 Title", { app: "stremio-shell-ng.exe" })],
      },
    });
    expect(detect(player, library).unknown).toMatchObject({
      title: "Dandadan",
      episode: 3,
      season: 1,
    });
  });
});

describe("cuándo un episodio está visto", () => {
  const min = 60_000;
  it("al 85 % o con 4 minutos o menos por delante (ending y avance)", () => {
    expect(isFinished(19.5 * min, 23 * min)).toBe(true); // 85 %
    expect(isFinished(19.1 * min, 23 * min)).toBe(true); // quedan 3,9 min
    expect(isFinished(17 * min, 23 * min)).toBe(false); // quedan 6 min
  });

  it("en episodios cortos solo cuenta el porcentaje", () => {
    expect(isFinished(5 * min, 8 * min)).toBe(false); // quedan 3 min de 8
    expect(isFinished(7 * min, 8 * min)).toBe(true);
  });

  it("sin posición no se puede saber", () => {
    expect(isFinished(null, null)).toBe(false);
  });

  it("pasar al siguiente cuenta el anterior solo si se vio al menos la mitad", () => {
    expect(watchedEnough(15 * min, 23 * min, 0)).toBe(true);
    expect(watchedEnough(2 * min, 23 * min, 0)).toBe(false);
    expect(watchedEnough(null, null, 12 * min)).toBe(true);
  });
});
