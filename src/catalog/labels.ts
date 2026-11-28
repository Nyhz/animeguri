import type { CharacterRoleType, RelationType } from "./types";

export const RELATION_LABEL: Record<RelationType, string> = {
  PREQUEL: "Precuela",
  SEQUEL: "Secuela",
  PARENT: "Historia principal",
  SIDE_STORY: "Historia paralela",
  SPIN_OFF: "Spin-off",
  ALTERNATIVE: "Versión alternativa",
  SOURCE: "Obra original",
  ADAPTATION: "Adaptación",
  SUMMARY: "Resumen",
  COMPILATION: "Recopilación",
  CONTAINS: "Contiene",
  CHARACTER: "Mismos personajes",
  SAME_UNIVERSE: "Mismo universo",
  OTHER: "Otro",
};

/** Orden en que se muestran las relaciones: lo que más se busca (precuela/secuela) primero. */
export const RELATION_ORDER: RelationType[] = [
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "SIDE_STORY",
  "SPIN_OFF",
  "ALTERNATIVE",
  "SOURCE",
  "ADAPTATION",
  "SAME_UNIVERSE",
  "CHARACTER",
  "SUMMARY",
  "COMPILATION",
  "CONTAINS",
  "OTHER",
];

export const CHARACTER_ROLE_LABEL: Record<CharacterRoleType, string> = {
  MAIN: "Principal",
  SUPPORTING: "Secundario",
  BACKGROUND: "Fondo",
};

export const SOURCE_LABEL: Record<string, string> = {
  ORIGINAL: "Original",
  MANGA: "Manga",
  LIGHT_NOVEL: "Novela ligera",
  VISUAL_NOVEL: "Novela visual",
  VIDEO_GAME: "Videojuego",
  GAME: "Juego",
  NOVEL: "Novela",
  WEB_NOVEL: "Novela web",
  DOUJINSHI: "Doujinshi",
  ANIME: "Anime",
  LIVE_ACTION: "Imagen real",
  COMIC: "Cómic",
  MULTIMEDIA_PROJECT: "Proyecto multimedia",
  PICTURE_BOOK: "Libro ilustrado",
  OTHER: "Otro",
};

const LANGUAGE_LABEL: Record<string, string> = {
  Japanese: "Japonés",
  English: "Inglés",
  Spanish: "Español",
  Portuguese: "Portugués",
  French: "Francés",
  German: "Alemán",
  Italian: "Italiano",
  Korean: "Coreano",
  Chinese: "Chino",
  Catalan: "Catalán",
  Hebrew: "Hebreo",
  Hungarian: "Húngaro",
  Arabic: "Árabe",
  Filipino: "Filipino",
  Tagalog: "Tagalo",
  Turkish: "Turco",
  Dutch: "Neerlandés",
  Swedish: "Sueco",
  Finnish: "Finés",
  Thai: "Tailandés",
  Indonesian: "Indonesio",
  Vietnamese: "Vietnamita",
  Hindi: "Hindi",
  Polish: "Polaco",
  Russian: "Ruso",
};

export function languageLabel(language: string): string {
  return LANGUAGE_LABEL[language] ?? language;
}
