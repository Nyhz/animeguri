import type { MediaFormat, MediaStatus, MediaSummary, Season } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import type { MediaSummaryFieldsFragment } from "@/graphql/generated/graphql";

/** Campos de AniList necesarios para un `MediaSummary`. Se reutiliza en catálogo y biblioteca. */
export const MediaSummaryFields = graphql(`
  fragment MediaSummaryFields on Media {
    id
    idMal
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

const ANIME_FORMATS = new Set<string>([
  "TV",
  "TV_SHORT",
  "MOVIE",
  "SPECIAL",
  "OVA",
  "ONA",
  "MUSIC",
]);

export function toMediaSummary(m: MediaSummaryFieldsFragment): MediaSummary {
  const title = m.title;
  const format = m.format && ANIME_FORMATS.has(m.format) ? (m.format as MediaFormat) : null;
  return {
    id: m.id,
    idMal: m.idMal ?? null,
    title: {
      display: title?.userPreferred ?? title?.romaji ?? title?.english ?? `#${m.id}`,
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
    nextAiring: m.nextAiringEpisode
      ? {
          episode: m.nextAiringEpisode.episode,
          airingAt: new Date(m.nextAiringEpisode.airingAt * 1000),
        }
      : null,
  };
}
