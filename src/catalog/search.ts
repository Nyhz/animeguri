import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { anilist } from "@/anilist/instance";
import { graphql } from "@/graphql/generated";
import { toMediaSummary } from "./media-summary";
import { compact } from "./people";

const SearchDocument = graphql(`
  query SearchAnime($search: String!, $perPage: Int!) {
    Page(page: 1, perPage: $perPage) {
      media(type: ANIME, search: $search, isAdult: false, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
        ...MediaSummaryFields
      }
    }
  }
`);

export const SEARCH_MIN_LENGTH = 2;

/** Normaliza el término para que "Frieren " y "frieren" compartan caché. */
export function normalizeSearch(term: string): string {
  return term.trim().replace(/\s+/g, " ").toLowerCase();
}

export function searchQuery(term: string) {
  const search = normalizeSearch(term);
  return queryOptions({
    queryKey: ["catalog", "search", search],
    queryFn: async ({ signal }) => {
      const data = await anilist.request(SearchDocument, { search, perPage: 10 }, { signal });
      return compact(data.Page?.media).map(toMediaSummary);
    },
    enabled: search.length >= SEARCH_MIN_LENGTH,
    staleTime: 60 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}
