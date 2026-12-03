import { describe, expect, it } from "vitest";
import fixtures from "./fixtures.json";
import { parseStremioId, type SearchResult, type StremioMeta, toStremioMeta } from "./resolve";
import {
  catalogQueries,
  movieMatches,
  seriesScore,
  stremioEpisode,
  stremioUrl,
  type Target,
  titleRoot,
  toCatalogHits,
} from "./reverse";

/* Los mismos datos reales que `resolve.test.ts` (Cinemeta + AniList, 2026-12-01). */
type Fixture = { meta: unknown; results: SearchResult[] };
const data = fixtures as unknown as Record<string, Fixture>;

function metaOf(imdb: string): StremioMeta {
  const meta = toStremioMeta(data[imdb]?.meta);
  if (!meta) throw new Error(`sin ficha de ${imdb}`);
  return meta;
}

/** Títulos de las entradas que en las búsquedas guardadas solo salen como relacionadas. */
const TITLES: Record<number, string[]> = {
  142838: ["SPY×FAMILY Part 2", "SPY x FAMILY Part 2"],
  142329: [
    "Kimetsu no Yaiba: Yuukaku-hen",
    "Demon Slayer: Kimetsu no Yaiba Entertainment District Arc",
  ],
};

/** La entrada de AniList tal como la tendría la app (de las búsquedas guardadas). */
function targetOf(imdb: string, mediaId: number): Target {
  const results = data[imdb]?.results ?? [];
  // Primero las encontradas (con títulos); si no, las relacionadas.
  const node =
    results.find((r) => r.id === mediaId) ??
    results.flatMap((r) => r.related).find((r) => r.id === mediaId);
  if (!node) throw new Error(`sin la entrada ${mediaId} en ${imdb}`);
  return {
    id: node.id,
    format: node.format,
    episodes: node.episodes,
    durationMin: node.durationMin,
    status: node.status,
    start: node.start,
    end: node.end,
    titles: TITLES[mediaId] ?? ("titles" in node ? node.titles : []),
  };
}

describe("de AniList a Stremio: ida y vuelta con los casos reales", () => {
  it.each([
    ["Spy x Family, episodio 1 de la Parte 2", "tt13706018:1:13", 142838, 1],
    ["Spy x Family, último de la Parte 2", "tt13706018:1:25", 142838, 13],
    ["Spy x Family, último de la primera parte", "tt13706018:1:12", 140960, 12],
    ["Spy x Family Season 2", "tt13706018:2:1", 158927, 1],
    ["Kusuriya 2nd Season", "tt26743760:2:1", 176301, 1],
    ["Kusuriya S1", "tt26743760:1:13", 161645, 13],
    ["Kimetsu Yuukaku-hen", "tt9335498:3:1", 142329, 1],
    ["Kimetsu S1", "tt9335498:1:26", 101922, 26],
    ["Kimetsu Hashira Geiko-hen", "tt9335498:5:8", 166240, 8],
    ["Shingeki S3 Part 2", "tt2560140:3:13", 104578, 1],
    ["Shingeki: The Final Season Part 2", "tt2560140:4:17", 131681, 1],
    ["Frieren 2nd Season", "tt22248376:2:1", 182255, 1],
    ["Frieren S1 (con un mini-anime en las mismas fechas)", "tt22248376:1:28", 154587, 28],
    ["Netflix: todos el mismo día", "tt12590266:1:5", 120377, 5],
    ["en emisión", "tt37614297:1:9", 196187, 9],
  ])("%s", (_name, id, mediaId, episode) => {
    const parsed = parseStremioId("series", id);
    if (!parsed) throw new Error(id);
    const meta = metaOf(parsed.imdb);
    expect(stremioEpisode(meta, targetOf(parsed.imdb, mediaId), episode)).toEqual({
      season: parsed.season,
      episode: parsed.episode,
    });
  });

  it("un episodio que Stremio aún no tiene, o que la entrada no tiene, no se inventa", () => {
    const meta = metaOf("tt13706018");
    expect(stremioEpisode(meta, targetOf("tt13706018", 142838), 14)).toBeNull();
    expect(stremioEpisode(meta, targetOf("tt13706018", 142838), 0)).toBeNull();
    expect(stremioEpisode(metaOf("tt37614297"), targetOf("tt37614297", 196187), 13)).toBeNull();
  });
});

describe("¿es esta la serie?", () => {
  it("la serie de Stremio que agrupa la entrada", () => {
    expect(seriesScore(metaOf("tt13706018"), targetOf("tt13706018", 142838))).toBeGreaterThan(1);
    expect(seriesScore(metaOf("tt9335498"), targetOf("tt9335498", 142329))).toBeGreaterThan(1);
  });

  it("el One Piece de imagen real no es el anime", () => {
    expect(seriesScore(metaOf("tt11737520"), targetOf("tt11737520", 21))).toBe(0);
  });

  it("otra serie de animación con otro nombre no vale", () => {
    expect(seriesScore(metaOf("tt22248376"), targetOf("tt13706018", 142838))).toBe(0);
  });

  it("una serie que se llama igual pero no tiene episodios en esas fechas no vale", () => {
    const target = {
      ...targetOf("tt13706018", 142838),
      start: { year: 2010, month: 1, day: 1 },
      end: { year: 2010, month: 3, day: 1 },
    };
    expect(seriesScore(metaOf("tt13706018"), target, Date.UTC(2026, 0, 1))).toBe(0);
  });

  it("una temporada que aún no ha empezado se reconoce por el nombre", () => {
    const target = {
      ...targetOf("tt13706018", 142838),
      status: "NOT_YET_RELEASED",
      start: { year: 2030, month: 4, day: 1 },
      end: null,
    };
    expect(seriesScore(metaOf("tt13706018"), target, Date.UTC(2026, 0, 1))).toBeGreaterThan(0);
  });

  it("películas", () => {
    expect(movieMatches(metaOf("tt5311514"), targetOf("tt5311514", 21519))).toBe(true);
    expect(movieMatches(metaOf("tt0245429"), targetOf("tt0245429", 199))).toBe(true);
    expect(movieMatches(metaOf("tt5311514"), targetOf("tt0245429", 199))).toBe(false);
  });
});

describe("qué buscar en el catálogo", () => {
  it("la raíz del título, sin temporada, parte ni arco", () => {
    expect(titleRoot("SPY×FAMILY Part 2")).toBe("SPY×FAMILY");
    expect(titleRoot("Kusuriya no Hitorigoto 2nd Season")).toBe("Kusuriya no Hitorigoto");
    expect(titleRoot("Kimetsu no Yaiba: Yuukaku-hen")).toBe("Kimetsu no Yaiba");
    expect(titleRoot("Kimetsu no Yaiba: Mugen Ressha-hen (TV)")).toBe("Kimetsu no Yaiba");
    expect(titleRoot("Shingeki no Kyojin: The Final Season Part 2")).toBe("Shingeki no Kyojin");
    expect(titleRoot("Attack on Titan Final Season")).toBe("Attack on Titan");
    expect(titleRoot("Kaguya-sama wa Kokurasetai")).toBe("Kaguya-sama wa Kokurasetai");
    expect(titleRoot("Re:Zero kara Hajimeru Isekai Seikatsu")).toBe(
      "Re:Zero kara Hajimeru Isekai Seikatsu",
    );
  });

  it("primero las raíces, sin repetir y como mucho cuatro", () => {
    expect(catalogQueries(["SPY×FAMILY Part 2", "SPY x FAMILY Part 2"])).toEqual([
      "SPY×FAMILY",
      "SPY x FAMILY",
      "SPY×FAMILY Part 2",
      "SPY x FAMILY Part 2",
    ]);
    expect(catalogQueries(["Sousou no Frieren", "Frieren: Beyond Journey’s End"])).toEqual([
      "Frieren",
      "Sousou no Frieren",
      "Frieren: Beyond Journey’s End",
    ]);
  });

  it("lee la búsqueda del catálogo y descarta lo que no es de IMDb", () => {
    expect(
      toCatalogHits({
        metas: [{ id: "tt13706018", name: "Spy x Family" }, { id: "kitsu:1", name: "X" }, null],
      }),
    ).toEqual([{ imdb: "tt13706018", name: "Spy x Family" }]);
    expect(toCatalogHits({})).toEqual([]);
  });
});

describe("enlaces de Stremio", () => {
  it("episodio, serie, película y búsqueda", () => {
    expect(stremioUrl({ kind: "episode", imdb: "tt13706018", season: 1, episode: 13 })).toBe(
      "stremio:///detail/series/tt13706018/tt13706018:1:13",
    );
    expect(stremioUrl({ kind: "series", imdb: "tt13706018" })).toBe(
      "stremio:///detail/series/tt13706018",
    );
    expect(stremioUrl({ kind: "movie", imdb: "tt5311514" })).toBe(
      "stremio:///detail/movie/tt5311514/tt5311514",
    );
    expect(stremioUrl({ kind: "search", query: "Spy x Family & co" })).toBe(
      "stremio:///search?search=Spy%20x%20Family%20%26%20co",
    );
  });
});
