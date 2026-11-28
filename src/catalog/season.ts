import { queryOptions } from "@tanstack/react-query";
import { anilist } from "@/anilist/instance";
import type { Season } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import { toMediaSummary } from "./media-summary";

const SeasonQuery = graphql(`
  query Season($season: MediaSeason!, $year: Int!, $page: Int = 1) {
    Page(page: $page, perPage: 30) {
      media(
        type: ANIME
        season: $season
        seasonYear: $year
        isAdult: false
        sort: [POPULARITY_DESC]
      ) {
        ...MediaSummaryFields
      }
    }
  }
`);

/** Anime de una temporada, por popularidad. */
export function seasonQuery(season: Season, year: number) {
  return queryOptions({
    queryKey: ["catalog", "season", season, year],
    queryFn: async ({ signal }) => {
      const data = await anilist.request(SeasonQuery, { season, year }, { signal });
      return (data.Page?.media ?? []).flatMap((m) => (m ? [toMediaSummary(m)] : []));
    },
    staleTime: 60 * 60 * 1000,
  });
}
