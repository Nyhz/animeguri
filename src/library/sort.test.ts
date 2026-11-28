import { describe, expect, it } from "vitest";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import { filterEntries, NO_FILTERS, sortEntries, unwatchedCount } from "./sort";

const e = (
  id: number,
  media: Parameters<typeof mediaFixture>[0],
  entry: Parameters<typeof entryFixture>[0] = {},
) => entryFixture({ mediaId: id, media: mediaFixture({ id, ...media }), ...entry });

describe("sortEntries", () => {
  const a = e(
    1,
    {
      title: { display: "Beta", romaji: null, english: null, native: null },
      averageScore: 70,
      seasonYear: 2020,
    },
    { score: 90, updatedAt: 1 },
  );
  const b = e(
    2,
    {
      title: { display: "alfa", romaji: null, english: null, native: null },
      averageScore: 85,
      seasonYear: 2024,
    },
    { score: 60, updatedAt: 3 },
  );
  const c = e(
    3,
    {
      title: { display: "Gamma", romaji: null, english: null, native: null },
      averageScore: null,
      seasonYear: 2022,
      nextAiring: { episode: 3, airingAt: 1000 },
    },
    { score: 0, updatedAt: 2 },
  );
  const ids = (list: { mediaId: number }[]) => list.map((x) => x.mediaId);

  it("ordena por cada criterio", () => {
    expect(ids(sortEntries([a, b, c], "updated"))).toEqual([2, 3, 1]);
    expect(ids(sortEntries([a, b, c], "title"))).toEqual([2, 1, 3]);
    expect(ids(sortEntries([a, b, c], "score"))).toEqual([1, 2, 3]);
    expect(ids(sortEntries([a, b, c], "average"))).toEqual([2, 1, 3]);
    expect(ids(sortEntries([a, b, c], "season"))).toEqual([2, 3, 1]);
    expect(ids(sortEntries([a, b, c], "airing"))).toEqual([3, 2, 1]);
  });
});

describe("filtros", () => {
  it("cuenta los episodios emitidos sin ver", () => {
    expect(
      unwatchedCount(
        e(1, { status: "RELEASING", nextAiring: { episode: 6, airingAt: 0 } }, { progress: 2 }),
      ),
    ).toBe(3);
    expect(unwatchedCount(e(1, { status: "FINISHED", episodes: 12 }, { progress: 12 }))).toBe(0);
  });

  it("filtra por emisión, sin ver y formato", () => {
    const airing = e(
      1,
      { status: "RELEASING", format: "TV", nextAiring: { episode: 4, airingAt: 0 } },
      { progress: 1 },
    );
    const movie = e(2, { status: "FINISHED", format: "MOVIE", episodes: 1 }, { progress: 1 });
    const ova = e(3, { status: "FINISHED", format: "OVA", episodes: 2 }, { progress: 0 });
    expect(filterEntries([airing, movie, ova], { ...NO_FILTERS, airing: true })).toEqual([airing]);
    expect(filterEntries([airing, movie, ova], { ...NO_FILTERS, unwatched: true })).toEqual([
      airing,
      ova,
    ]);
    expect(filterEntries([airing, movie, ova], { ...NO_FILTERS, format: "movie" })).toEqual([
      movie,
    ]);
    expect(filterEntries([airing, movie, ova], { ...NO_FILTERS, format: "other" })).toEqual([ova]);
  });
});
