import { settings } from "@/app/settings";
import type { FuzzyDate, MediaFormat, MediaStatus, MediaSummary, Season } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import type { MediaSummaryFieldsFragment } from "@/graphql/generated/graphql";

/** Campos de AniList necesarios para un `MediaSummary`. Se reutiliza en catálogo y biblioteca. */
export const MediaSummaryFields = graphql(`
  fragment MediaSummaryFields on Media {
    id
    idMal
    type
    title {
      userPreferred
      romaji
      english
      native
    }
    coverImage {
      extraLarge
      large
      color
    }
    bannerImage
    format
    status
    episodes
    season
    seasonYear
    averageScore
    genres
    studios(isMain: true) {
      nodes {
        name
      }
    }
    nextAiringEpisode {
      episode
      airingAt
    }
  }
`);

const KNOWN_FORMATS = new Set<string>([
  "TV",
  "TV_SHORT",
  "MOVIE",
  "SPECIAL",
  "OVA",
  "ONA",
  "MUSIC",
  "MANGA",
  "NOVEL",
  "ONE_SHOT",
]);

/** Título a mostrar según el ajuste de idioma (con respaldo si ese idioma no existe). */
function displayTitle(title: MediaSummaryFieldsFragment["title"], id: number): string {
  const language = settings.get().titleLanguage;
  const preferred =
    language === "english"
      ? title?.english
      : language === "native"
        ? title?.native
        : language === "romaji"
          ? title?.romaji
          : title?.userPreferred;
  return preferred ?? title?.userPreferred ?? title?.romaji ?? title?.english ?? `#${id}`;
}

export function toMediaSummary(m: MediaSummaryFieldsFragment): MediaSummary {
  const title = m.title;
  const format = m.format && KNOWN_FORMATS.has(m.format) ? (m.format as MediaFormat) : null;
  return {
    id: m.id,
    idMal: m.idMal ?? null,
    type: m.type === "MANGA" ? "MANGA" : "ANIME",
    title: {
      display: displayTitle(title, m.id),
      romaji: title?.romaji ?? null,
      english: title?.english ?? null,
      native: title?.native ?? null,
    },
    cover: {
      url: m.coverImage?.extraLarge ?? m.coverImage?.large ?? null,
      color: m.coverImage?.color ?? null,
    },
    bannerUrl: m.bannerImage ?? null,
    format,
    status: (m.status as MediaStatus | null | undefined) ?? null,
    episodes: m.episodes ?? null,
    season: (m.season as Season | null | undefined) ?? null,
    seasonYear: m.seasonYear ?? null,
    averageScore: m.averageScore ?? null,
    studio: m.studios?.nodes?.[0]?.name ?? null,
    genres: (m.genres ?? []).flatMap((g) => (g ? [g] : [])),
    nextAiring: m.nextAiringEpisode
      ? {
          episode: m.nextAiringEpisode.episode,
          airingAt: m.nextAiringEpisode.airingAt * 1000,
        }
      : null,
  };
}

/** Convierte un `FuzzyDate` de AniList (todo opcional) en el del dominio, o `null` sin año. */
export function toFuzzyDate(
  d: { year?: number | null; month?: number | null; day?: number | null } | null | undefined,
): FuzzyDate | null {
  if (!d?.year) return null;
  return { year: d.year, month: d.month ?? null, day: d.day ?? null };
}
