import { describe, expect, it } from "vitest";
import fixtures from "./fixtures.json";
import {
  parseStremioId,
  pickCandidates,
  resolve,
  type SearchResult,
  searchNames,
  toStremioMeta,
} from "./resolve";

/*
 * Datos reales del catálogo de Stremio (Cinemeta) y de AniList, recortados (2026-12-01). Para
 * regenerarlos, ver BACKLOG.md.
 */
type Fixture = { searched: string | null; meta: unknown; results: SearchResult[] };
const data = fixtures as unknown as Record<string, Fixture>;

/** Lo mismo que hace la app: ficha de Stremio + búsqueda en AniList → entrada y episodio. */
function run(mediaType: string, id: string) {
  const parsed = parseStremioId(mediaType, id);
  if (!parsed) return "id no válido";
  const fixture = data[parsed.imdb];
  if (!fixture) throw new Error(`sin datos de ${parsed.imdb}`);
  const meta = toStremioMeta(fixture.meta);
  if (!meta) return "ficha no válida";
  const names = searchNames([meta.name]);
  const r = resolve(parsed, meta, pickCandidates(names, fixture.results));
  return r ? `${r.mediaId}:${r.episode}` : null;
}

describe("identificadores de Stremio", () => {
  it("serie, temporada y episodio; o película", () => {
    expect(parseStremioId("series", "tt13706018:1:13")).toEqual({
      type: "series",
      imdb: "tt13706018",
      season: 1,
      episode: 13,
    });
    expect(parseStremioId("movie", "tt5311514")).toEqual({
      type: "movie",
      imdb: "tt5311514",
      season: null,
      episode: null,
    });
  });

  it("lo que no es de IMDb o viene incompleto no se entiende", () => {
    expect(parseStremioId("series", "kitsu:46474:5")).toBeNull();
    expect(parseStremioId("series", "tt13706018")).toBeNull();
    expect(parseStremioId("series", "tt13706018:1:x")).toBeNull();
  });
});

describe("de Stremio a AniList (informes reales del 2026-12-01)", () => {
  it.each([
    ["Spy x Family S01E13 es el episodio 1 de la Parte 2", "series", "tt13706018:1:13", "142838:1"],
    ["el salto automático al S01E14", "series", "tt13706018:1:14", "142838:2"],
    ["Kusuriya S02E01 es la 2nd Season", "series", "tt26743760:2:1", "176301:1"],
    ["Kimetsu S03E01 es Yuukaku-hen", "series", "tt9335498:3:1", "142329:1"],
    ["Your Name. (película) es el episodio 1", "movie", "tt5311514", "21519:1"],
    [
      "una serie en emisión, con «sû» en Stremio y «Suu» en AniList",
      "series",
      "tt37614297:1:9",
      "196187:9",
    ],
  ])("%s", (_name, type, id, expected) => {
    expect(run(type, id)).toBe(expected);
  });
});

describe("series partidas en varias entradas", () => {
  it.each([
    ["el último de la primera parte sigue en la primera", "tt13706018:1:12", "140960:12"],
    ["el último de la temporada 1 de Stremio", "tt13706018:1:25", "142838:13"],
    ["Spy x Family Season 2", "tt13706018:2:1", "158927:1"],
    ["Spy x Family Season 3", "tt13706018:3:1", "177937:1"],
    ["Kusuriya S1 es una sola entrada de 24", "tt26743760:1:13", "161645:13"],
    ["Kimetsu S1", "tt9335498:1:26", "101922:26"],
    ["Kimetsu S2 es Mugen Ressha-hen (TV)", "tt9335498:2:1", "129874:1"],
    ["Kimetsu S4 es Katanakaji no Sato-hen", "tt9335498:4:1", "145139:1"],
    ["Kimetsu S5 es Hashira Geiko-hen", "tt9335498:5:8", "166240:8"],
    ["Shingeki S3, primera parte", "tt2560140:3:12", "99147:12"],
    ["Shingeki S3 Part 2", "tt2560140:3:13", "104578:1"],
    ["Shingeki: The Final Season", "tt2560140:4:16", "110277:16"],
    ["Shingeki: The Final Season Part 2", "tt2560140:4:17", "131681:1"],
    ["Frieren 2nd Season", "tt22248376:2:1", "182255:1"],
  ])("%s", (_name, id, expected) => {
    expect(run("series", id)).toBe(expected);
  });
});

describe("lo que no debe engañarlo", () => {
  it("un mini-anime emitido en las mismas fechas no gana a la serie", () => {
    expect(run("series", "tt22248376:1:10")).toBe("154587:10");
    expect(run("series", "tt22248376:1:28")).toBe("154587:28");
  });

  it("todos los episodios estrenados el mismo día (Netflix) se numeran por su orden", () => {
    expect(run("series", "tt12590266:1:5")).toBe("120377:5");
  });

  it("el One Piece de imagen real no es el anime, aunque se llame igual", () => {
    expect(run("series", "tt11737520:1:1")).toBeNull();
  });

  it("los especiales (temporada 0) no se adivinan", () => {
    expect(run("series", "tt37614297:0:3")).toBeNull();
  });

  it("un episodio que Stremio no conoce no se inventa", () => {
    expect(run("series", "tt13706018:1:99")).toBeNull();
  });

  it("películas: el año de Stremio es el del estreno fuera de Japón", () => {
    expect(run("movie", "tt0245429")).toBe("199:1"); // Chihiro: 2003 en Stremio, 2001 en AniList
  });

  it("películas con coletilla («: The Movie») en Stremio", () => {
    expect(data.tt5323662?.searched).toBe("A Silent Voice");
    expect(run("movie", "tt5323662")).toBe("20954:1");
  });
});

describe("nombres para buscar en AniList", () => {
  it("prueba el nombre tal cual y sus variantes", () => {
    expect(searchNames(["Super no ura de yani sû futari"])).toEqual([
      "Super no ura de yani sû futari",
      "Super no ura de yani suu futari",
      "Super no ura de yani su futari",
    ]);
    expect(searchNames(["A Silent Voice: The Movie"])).toEqual([
      "A Silent Voice: The Movie",
      "A Silent Voice",
    ]);
    expect(searchNames(["Frieren", null, "Frieren"])).toEqual(["Frieren"]);
  });
});
