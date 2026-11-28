import type { FuzzyDate, MediaSummary } from "@/domain/media";
import type { ListStatus } from "@/domain/status";

export type RelationType =
  | "ADAPTATION"
  | "ALTERNATIVE"
  | "CHARACTER"
  | "COMPILATION"
  | "CONTAINS"
  | "OTHER"
  | "PARENT"
  | "PREQUEL"
  | "SAME_UNIVERSE"
  | "SEQUEL"
  | "SIDE_STORY"
  | "SOURCE"
  | "SPIN_OFF"
  | "SUMMARY";

export interface RelatedMedia {
  relation: RelationType;
  media: MediaSummary;
}

/** Persona del catálogo (personaje o staff) con lo justo para una tarjeta. */
export interface PersonRef {
  id: number;
  name: string;
  nativeName: string | null;
  imageUrl: string | null;
}

export interface VoiceActor extends PersonRef {
  /** Idioma tal cual lo da AniList (`languageV2`): "Japanese", "English", "Spanish"… */
  language: string;
}

export type CharacterRoleType = "MAIN" | "SUPPORTING" | "BACKGROUND";

export interface CharacterInMedia {
  character: PersonRef;
  role: CharacterRoleType;
  voiceActors: VoiceActor[];
}

export interface StaffInMedia {
  staff: PersonRef;
  role: string;
}

export interface Paged<T> {
  items: T[];
  hasMore: boolean;
}

export interface StreamingLink {
  site: string;
  url: string;
  color: string | null;
  iconUrl: string | null;
}

export interface MediaDetail {
  summary: MediaSummary;
  /** Sinopsis en el formato de AniList (HTML ligero); se pinta con `RichText`. */
  description: string | null;
  genres: string[];
  tags: { name: string; rank: number | null; isSpoiler: boolean }[];
  startDate: FuzzyDate | null;
  endDate: FuzzyDate | null;
  /** Minutos por episodio. */
  duration: number | null;
  source: string | null;
  studios: { id: number; name: string; isMain: boolean }[];
  synonyms: string[];
  popularity: number | null;
  favourites: number | null;
  rankings: { rank: number; context: string; allTime: boolean; year: number | null }[];
  streaming: StreamingLink[];
  relations: RelatedMedia[];
  characters: Paged<CharacterInMedia>;
  staff: Paged<StaffInMedia>;
  /** `rating`: cuántos usuarios de AniList respaldan la recomendación. */
  recommendations: { media: MediaSummary; rating: number }[];
  stats: {
    /** Votos por nota (10, 20… 100). */
    scores: { score: number; amount: number }[];
    /** Usuarios de AniList con el anime en cada estado. */
    statuses: { status: ListStatus; amount: number }[];
  };
}
