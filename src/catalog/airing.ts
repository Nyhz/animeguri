import { queryOptions } from "@tanstack/react-query";
import { anilist } from "@/anilist/instance";
import type { MediaSummary } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import { toMediaSummary } from "./media-summary";
import { compact } from "./people";

const AiringWeekDocument = graphql(`
  query AiringWeek($start: Int!, $end: Int!, $ids: [Int], $page: Int!) {
    Page(page: $page, perPage: 50) {
      pageInfo {
        hasNextPage
      }
      airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, mediaId_in: $ids, sort: [TIME]) {
        id
        episode
        airingAt
        media {
          isAdult
          ...MediaSummaryFields
        }
      }
    }
  }
`);

export interface AiringEpisode {
  id: number;
  episode: number;
  /** ms desde epoch. */
  airingAt: number;
  media: MediaSummary;
}

const MAX_PAGES = 5;

/**
 * Episodios que se emiten entre `start` y `end` (ms). Con `ids`, solo esos anime (tu lista);
 * sin `ids`, todo lo que se emite (sin contenido adulto). Pocas páginas: 50 episodios cada una.
 */
export function airingWeekQuery(start: number, end: number, ids: number[] | null) {
  return queryOptions({
    queryKey: ["catalog", "airing", start, ids ? [...ids].sort((a, b) => a - b).join(",") : "all"],
    queryFn: async ({ signal }) => {
      if (ids && ids.length === 0) return [];
      const episodes: AiringEpisode[] = [];
      for (let page = 1; page <= MAX_PAGES; page++) {
        const data = await anilist.request(
          AiringWeekDocument,
          { start: Math.floor(start / 1000), end: Math.floor(end / 1000), ids, page },
          { signal },
        );
        for (const s of compact(data.Page?.airingSchedules)) {
          if (!s.media || s.media.isAdult) continue;
          episodes.push({
            id: s.id,
            episode: s.episode,
            airingAt: s.airingAt * 1000,
            media: toMediaSummary(s.media),
          });
        }
        if (!data.Page?.pageInfo?.hasNextPage) break;
      }
      return episodes;
    },
    staleTime: 30 * 60 * 1000,
  });
}
