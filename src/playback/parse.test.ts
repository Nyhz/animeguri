import { describe, expect, it } from "vitest";
import { parseEpisodeTitle } from "./parse";

describe("parseEpisodeTitle", () => {
  it.each([
    ["[SubsPlease] Sousou no Frieren - 07 (1080p) [ABCD1234].mkv", "Sousou no Frieren", 7, null],
    [
      "[Erai-raws] Kusuriya no Hitorigoto 3rd Season - 02 [1080p][Multiple Subtitle].mkv",
      "Kusuriya no Hitorigoto 3rd Season",
      2,
      null,
    ],
    ["Frieren - 07.mkv - VLC media player", "Frieren", 7, null],
    ["Sousou.no.Frieren.S01E07.1080p.WEB.H264.mkv", "Sousou no Frieren", 7, 1],
    ["Frieren: Beyond Journey's End (2023) - S01E07", "Frieren: Beyond Journey's End", 7, 1],
    ["Frieren: Beyond Journey's End - Episode 7", "Frieren: Beyond Journey's End", 7, null],
    ["Kimetsu no Yaiba 2x05", "Kimetsu no Yaiba", 5, 2],
    ["葬送のフリーレン 第7話", "葬送のフリーレン", 7, null],
    ["One Piece - 1085v2", "One Piece", 1085, null],
    ["Dandadan 12", "Dandadan", 12, null],
    ["C:\\Anime\\Bocchi the Rock! - 03.mp4", "Bocchi the Rock!", 3, null],
    ["Frieren - S2E3 - El viaje sigue", "Frieren", 3, 2],
    // Formato real de Stremio 5 en los controles multimedia de Windows (informe del 2026-11-28).
    ["The Apothecary Diaries S01E01 Maomao", "The Apothecary Diaries", 1, 1],
    ["The Apothecary Diaries S02E05 The Jade Pavilion", "The Apothecary Diaries", 5, 2],
  ])("%s", (raw, title, episode, season) => {
    expect(parseEpisodeTitle(raw)).toEqual({ title, episode, season });
  });

  it("sin episodio devuelve solo el título", () => {
    expect(parseEpisodeTitle("Your Name. (2016) [BD 1080p].mkv")).toEqual({
      title: "Your Name",
      episode: null,
      season: null,
    });
  });

  it("un año no es un episodio", () => {
    expect(parseEpisodeTitle("Akira 1988")?.episode).toBeNull();
  });

  it("vacío no es nada", () => {
    expect(parseEpisodeTitle("   ")).toBeNull();
  });
});
