import { describe, expect, it } from "vitest";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import { matchToLibrary, titleSimilarity } from "./match";
import { parseEpisodeTitle } from "./parse";

const entry = (
  id: number,
  display: string,
  extra: {
    english?: string;
    native?: string;
    episodes?: number | null;
    status?: "watching" | "completed" | "planning";
  } = {},
) =>
  entryFixture({
    mediaId: id,
    status: extra.status ?? "watching",
    media: mediaFixture({
      id,
      title: {
        display,
        romaji: display,
        english: extra.english ?? null,
        native: extra.native ?? null,
      },
      episodes: extra.episodes === undefined ? 12 : extra.episodes,
    }),
  });

const library = [
  entry(1, "Sousou no Frieren", {
    english: "Frieren: Beyond Journey's End",
    native: "葬送のフリーレン",
    episodes: 28,
    status: "completed",
  }),
  entry(2, "Sousou no Frieren 2nd Season", {
    english: "Frieren: Beyond Journey's End Season 2",
    episodes: 10,
  }),
  entry(3, "Kusuriya no Hitorigoto 3rd Season", { english: "The Apothecary Diaries Season 3" }),
  entry(4, "Kimetsu no Yaiba", {
    english: "Demon Slayer: Kimetsu no Yaiba",
    episodes: 26,
    status: "completed",
  }),
  entry(5, "One Piece", { episodes: null }),
];

const match = (raw: string) => {
  const parsed = parseEpisodeTitle(raw);
  return parsed ? matchToLibrary(parsed, library) : null;
};

describe("matchToLibrary", () => {
  it("empareja nombres de fichero con el romaji", () => {
    expect(match("[SubsPlease] Sousou no Frieren - 07 (1080p).mkv")?.entry.mediaId).toBe(1);
    expect(match("[Erai-raws] Kusuriya no Hitorigoto 3rd Season - 02.mkv")?.entry.mediaId).toBe(3);
  });

  it("empareja títulos en inglés (Stremio)", () => {
    expect(match("The Apothecary Diaries - S03E02")?.entry.mediaId).toBe(3);
    expect(match("Demon Slayer - Episode 5")?.entry.mediaId).toBe(4);
  });

  it("usa la temporada para elegir entre temporadas", () => {
    expect(match("Frieren: Beyond Journey's End - S02E03")?.entry.mediaId).toBe(2);
    expect(match("Frieren: Beyond Journey's End - S01E03")?.entry.mediaId).toBe(1);
  });

  it("un episodio fuera de rango no encaja con una temporada corta", () => {
    expect(match("Sousou no Frieren 2nd Season - 15")?.entry.mediaId).not.toBe(2);
  });

  it("títulos en japonés", () => {
    expect(match("葬送のフリーレン 第7話")?.entry.mediaId).toBe(1);
  });

  it("sin parecido no devuelve nada", () => {
    expect(match("Big Buck Bunny 1080p.mp4")).toBeNull();
  });

  it("devuelve el episodio leído", () => {
    expect(match("One Piece - 1085")).toMatchObject({ episode: 1085 });
  });

  it("similitud básica", () => {
    expect(titleSimilarity("Frieren", "Sousou no Frieren")).toBeGreaterThanOrEqual(0.85);
    expect(titleSimilarity("Naruto", "Bleach")).toBe(0);
  });
});
