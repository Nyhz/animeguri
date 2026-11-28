import { infiniteQueryOptions } from "@tanstack/react-query";
import { anilist } from "@/anilist/instance";
import type { MediaId } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import { compact, toCharacterRef, toCharacterRole, toStaffRef, toVoiceActor } from "./people";
import type { CharacterInMedia, Paged, StaffInMedia } from "./types";

const PER_PAGE = 50;

const MediaCharactersDocument = graphql(`
  query MediaCharacters($id: Int!, $page: Int!, $perPage: Int!) {
    Media(id: $id, type: ANIME) {
      characters(page: $page, perPage: $perPage, sort: [ROLE, RELEVANCE, ID]) {
        pageInfo {
          hasNextPage
        }
        edges {
          role
          node {
            ...CharacterRefFields
          }
          voiceActors(sort: [RELEVANCE, ID]) {
            ...StaffRefFields
          }
        }
      }
    }
  }
`);

const MediaStaffDocument = graphql(`
  query MediaStaff($id: Int!, $page: Int!, $perPage: Int!) {
    Media(id: $id, type: ANIME) {
      staff(page: $page, perPage: $perPage, sort: [RELEVANCE, ID]) {
        pageInfo {
          hasNextPage
        }
        edges {
          role
          node {
            ...StaffRefFields
          }
        }
      }
    }
  }
`);

/** Reparto completo de un anime, en páginas de 50. */
export function mediaCharactersQuery(id: MediaId) {
  return infiniteQueryOptions({
    queryKey: ["catalog", "media", id, "characters"],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }): Promise<Paged<CharacterInMedia>> => {
      const data = await anilist.request(
        MediaCharactersDocument,
        { id, page: pageParam, perPage: PER_PAGE },
        { signal },
      );
      const conn = data.Media?.characters;
      return {
        hasMore: Boolean(conn?.pageInfo?.hasNextPage),
        items: compact(conn?.edges).flatMap((e) =>
          e.node
            ? [
                {
                  character: toCharacterRef(e.node),
                  role: toCharacterRole(e.role),
                  voiceActors: compact(e.voiceActors).map(toVoiceActor),
                },
              ]
            : [],
        ),
      };
    },
    getNextPageParam: (last, _all, page) => (last.hasMore ? page + 1 : undefined),
    staleTime: 6 * 60 * 60 * 1000,
  });
}

/** Staff completo de un anime, en páginas de 50. */
export function mediaStaffQuery(id: MediaId) {
  return infiniteQueryOptions({
    queryKey: ["catalog", "media", id, "staff"],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }): Promise<Paged<StaffInMedia>> => {
      const data = await anilist.request(
        MediaStaffDocument,
        { id, page: pageParam, perPage: PER_PAGE },
        { signal },
      );
      const conn = data.Media?.staff;
      return {
        hasMore: Boolean(conn?.pageInfo?.hasNextPage),
        items: compact(conn?.edges).flatMap((e) =>
          e.node ? [{ staff: toStaffRef(e.node), role: e.role ?? "" }] : [],
        ),
      };
    },
    getNextPageParam: (last, _all, page) => (last.hasMore ? page + 1 : undefined),
    staleTime: 6 * 60 * 60 * 1000,
  });
}
