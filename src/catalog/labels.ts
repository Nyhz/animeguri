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
  OTHER: "Relacionado",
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

const STAFF_ROLE_LABEL: Record<string, string> = {
  Director: "Dirección",
  "Chief Director": "Dirección general",
  "Assistant Director": "Ayudante de dirección",
  "Episode Director": "Dirección de episodio",
  "Action Director": "Dirección de acción",
  "Unit Director": "Dirección de unidad",
  "Original Work Assistance": "Asistencia de la obra original",
  "Key Animation": "Animación clave",
  "2nd Key Animation": "Segunda animación clave",
  "In-Between Animation": "Intercalado",
  "Background Art": "Fondos",
  "Prop Design": "Diseño de objetos",
  "Mechanical Design": "Diseño mecánico",
  "Sound Effects": "Efectos de sonido",
  "Theme Song Composition": "Composición de la canción",
  "Theme Song Arrangement": "Arreglos de la canción",
  "Theme Song Lyrics": "Letra de la canción",
  "Insert Song Performance": "Canción insertada",
  "Executive Producer": "Producción ejecutiva",
  "Assistant Producer": "Ayudante de producción",
  "Production Manager": "Jefe de producción",
  Compositing: "Composición digital",
  "3D Director": "Dirección 3D",
  "Original Creator": "Autor original",
  "Original Story": "Historia original",
  "Original Character Design": "Diseño original de personajes",
  "Original Plan": "Idea original",
  "Series Composition": "Guion",
  Script: "Guion",
  Screenplay: "Guion",
  "Character Design": "Diseño de personajes",
  "Chief Animation Director": "Jefe de animación",
  "Animation Director": "Dirección de animación",
  "Art Director": "Dirección de arte",
  "Art Design": "Diseño de arte",
  "Design Works": "Diseños",
  Music: "Música",
  "Sound Director": "Dirección de sonido",
  "Director of Photography": "Dirección de fotografía",
  "Color Design": "Diseño de color",
  "CG Director": "Dirección CG",
  Editing: "Montaje",
  Storyboard: "Storyboard",
  "Theme Song Performance": "Canción",
  Producer: "Producción",
};

/** Cargo de staff en español; conserva la nota entre paréntesis ("(ep 3)" → "(ep. 3)"). */
export function staffRoleLabel(role: string): string {
  const match = /^(.*?)\s*(\(.*\))?$/.exec(role.trim());
  const base = match?.[1] ?? role;
  const note = match?.[2]?.replace(/\bep(s?)\s/i, "ep$1. ") ?? "";
  const label = STAFF_ROLE_LABEL[base] ?? base;
  return note ? `${label} ${note}` : label;
}

/** Cargos que definen un anime, por orden de importancia, para el bloque de equipo clave. */
export const KEY_STAFF_ROLES = [
  "Director",
  "Chief Director",
  "Original Creator",
  "Original Story",
  "Series Composition",
  "Character Design",
  "Music",
  "Animation Director",
  "Art Director",
];

export type Department =
  | "direction"
  | "story"
  | "design"
  | "animation"
  | "sound"
  | "photography"
  | "production"
  | "other";

export const DEPARTMENT_LABEL: Record<Department, string> = {
  direction: "Dirección",
  story: "Historia y guion",
  design: "Arte y diseño",
  animation: "Animación",
  sound: "Música y sonido",
  photography: "Fotografía y montaje",
  production: "Producción",
  other: "Otros",
};

export const DEPARTMENT_ORDER: Department[] = [
  "direction",
  "story",
  "design",
  "animation",
  "sound",
  "photography",
  "production",
  "other",
];

// Reglas en orden: la primera que encaja gana (p. ej. "Animation Director" es animación).
const DEPARTMENT_RULES: [RegExp, Department][] = [
  [/theme song|insert song|music|sound|composer|lyrics/i, "sound"],
  [/animation|animator|in-between|storyboard|cg|3d/i, "animation"],
  [/design|art|color|background|prop|mechanical|setting/i, "design"],
  [/original|composition|script|screenplay|story|plan|writer/i, "story"],
  [/photography|editing|compositing|camera/i, "photography"],
  [/producer|production|planning|manager/i, "production"],
  [/director/i, "direction"],
];

/** Departamento de un cargo de AniList ("Key Animation (ep 3)" → animación). */
export function departmentOf(role: string): Department {
  const base = role.replace(/\s*\(.*\)$/, "");
  return DEPARTMENT_RULES.find(([re]) => re.test(base))?.[1] ?? "other";
}
