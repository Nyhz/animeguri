/** Id canónico de un anime en la app: el id de AniList (SPEC §3). */
export type MediaId = number;

/** Lo mínimo para identificar un anime ante cualquier proveedor de listas. */
export interface MediaRef {
  id: MediaId;
  /** Id en MyAnimeList, si AniList lo conoce. */
  idMal: number | null;
}

export type MediaFormat = "TV" | "TV_SHORT" | "MOVIE" | "SPECIAL" | "OVA" | "ONA" | "MUSIC";

export type MediaStatus = "FINISHED" | "RELEASING" | "NOT_YET_RELEASED" | "CANCELLED" | "HIATUS";

export type Season = "WINTER" | "SPRING" | "SUMMER" | "FALL";

export interface MediaTitle {
  /** Título en el idioma que prefiera el usuario (o romaji). */
  display: string;
  romaji: string | null;
  english: string | null;
  native: string | null;
}

/** Datos de un anime suficientes para pintar una tarjeta. */
export interface MediaSummary extends MediaRef {
  title: MediaTitle;
  cover: { url: string | null; color: string | null };
  bannerUrl: string | null;
  format: MediaFormat | null;
  status: MediaStatus | null;
  episodes: number | null;
  season: Season | null;
  seasonYear: number | null;
  averageScore: number | null;
  studio: string | null;
  nextAiring: { episode: number; airingAt: Date } | null;
}

/** Fecha parcial: AniList y MAL permiten fechas sin día o sin mes. */
export interface FuzzyDate {
  year: number;
  month: number | null;
  day: number | null;
}

/** Temporada de emisión de una fecha (convención de AniList: invierno = ene–mar). */
export function seasonOf(date: Date): { season: Season; year: number } {
  const month = date.getMonth(); // 0–11
  const season: Season =
    month <= 2 ? "WINTER" : month <= 5 ? "SPRING" : month <= 8 ? "SUMMER" : "FALL";
  return { season, year: date.getFullYear() };
}

export const SEASON_LABEL: Record<Season, string> = {
  WINTER: "Invierno",
  SPRING: "Primavera",
  SUMMER: "Verano",
  FALL: "Otoño",
};

/** Kanji de cada estación, usado como elemento gráfico. */
export const SEASON_KANJI: Record<Season, string> = {
  WINTER: "冬",
  SPRING: "春",
  SUMMER: "夏",
  FALL: "秋",
};

export const FORMAT_LABEL: Record<MediaFormat, string> = {
  TV: "TV",
  TV_SHORT: "TV corto",
  MOVIE: "Película",
  SPECIAL: "Especial",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Música",
};
