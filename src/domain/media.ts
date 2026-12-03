/** Id canónico de un anime en la app: el id de AniList (SPEC §3). */
export type MediaId = number;

/** Lo mínimo para identificar un anime ante cualquier proveedor de listas. */
export interface MediaRef {
  id: MediaId;
  /** Id en MyAnimeList, si AniList lo conoce. */
  idMal: number | null;
}

export type MediaType = "ANIME" | "MANGA";

/** Formatos de anime, más los de manga para mostrar relaciones (obra original, adaptaciones). */
export type MediaFormat =
  | "TV"
  | "TV_SHORT"
  | "MOVIE"
  | "SPECIAL"
  | "OVA"
  | "ONA"
  | "MUSIC"
  | "MANGA"
  | "NOVEL"
  | "ONE_SHOT";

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
  /** Solo los anime tienen ficha propia y pueden ir a la lista; los manga aparecen en relaciones. */
  type: MediaType;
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
  /**
   * Géneros, para pintarlos en la ficha sin esperar a la ficha completa. Opcional: lo guardado
   * antes de añadirlo (vistos recientes, caché) no los trae.
   */
  genres?: string[];
  /** `airingAt` en ms desde epoch: un número sobrevive a la caché persistida (un `Date` no). */
  nextAiring: { episode: number; airingAt: number } | null;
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
  MANGA: "Manga",
  NOVEL: "Novela ligera",
  ONE_SHOT: "One shot",
};

export const MEDIA_STATUS_LABEL: Record<MediaStatus, string> = {
  FINISHED: "Finalizado",
  RELEASING: "En emisión",
  NOT_YET_RELEASED: "Próximamente",
  CANCELLED: "Cancelado",
  HIATUS: "En pausa",
};

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Cumpleaños sin año: "3 oct", o solo "oct" si no se sabe el día. */
export function formatBirthday(month: number | null, day: number | null): string | null {
  const name = month ? MONTHS[month - 1] : undefined;
  if (!name) return null;
  return day ? `${day} ${name}` : name;
}

/** "3 oct 2026", "oct 2026" o "2026", según lo que se sepa de la fecha. */
export function formatFuzzyDate(date: FuzzyDate | null): string | null {
  if (!date) return null;
  const month = date.month ? MONTHS[date.month - 1] : undefined;
  if (month && date.day) return `${date.day} ${month} ${date.year}`;
  if (month) return `${month} ${date.year}`;
  return String(date.year);
}

/** Episodios ya emitidos (los que se pueden ver). */
export function airedEpisodes(media: MediaSummary): number {
  if (media.nextAiring) return media.nextAiring.episode - 1;
  if (media.status === "NOT_YET_RELEASED") return 0;
  return media.episodes ?? 0;
}
