import { infiniteQueryOptions } from "@tanstack/react-query";
import { anilist } from "@/anilist/instance";
import type { FuzzyDate, MediaSummary } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import type { CharacterPageQuery } from "@/graphql/generated/graphql";
import { toMediaSummary } from "./media-summary";
import { compact, toCharacterRef, toCharacterRole, toVoiceActor } from "./people";
import type { CharacterRoleType, PersonRef, VoiceActor } from "./types";

const CharacterPageDocument = graphql(`
  query CharacterPage($id: Int!, $page: Int!) {
    Character(id: $id) {
      ...CharacterRefFields
      name {
        alternative
      }
      description(asHtml: false)
      gender
      age
      bloodType
      dateOfBirth {
        year
        month
        day
      }
      favourites
      media(page: $page, perPage: 25, type: ANIME, sort: [POPULARITY_DESC]) {
        pageInfo {
          hasNextPage
        }
        edges {
          characterRole
          node {
            ...MediaSummaryFields
          }
          voiceActors(sort: [RELEVANCE, ID]) {
            ...StaffRefFields
          }
        }
      }
    }
  }
`);

export interface CharacterAppearance {
  media: MediaSummary;
  role: CharacterRoleType;
  voiceActors: VoiceActor[];
}

export interface CharacterInfo extends PersonRef {
  alternativeNames: string[];
  description: string | null;
  gender: string | null;
  age: string | null;
  bloodType: string | null;
  dateOfBirth: Omit<FuzzyDate, "year"> & { year: number | null };
  favourites: number | null;
}

export interface CharacterPage {
  info: CharacterInfo;
  appearances: CharacterAppearance[];
  hasMore: boolean;
}

function toCharacterPage(c: NonNullable<CharacterPageQuery["Character"]>): CharacterPage {
  return {
    info: {
      ...toCharacterRef(c),
      alternativeNames: compact(c.name?.alternative).filter(Boolean),
      description: c.description ?? null,
      gender: c.gender ?? null,
      age: c.age ?? null,
      bloodType: c.bloodType ?? null,
      dateOfBirth: {
        year: c.dateOfBirth?.year ?? null,
        month: c.dateOfBirth?.month ?? null,
        day: c.dateOfBirth?.day ?? null,
      },
      favourites: c.favourites ?? null,
    },
    hasMore: Boolean(c.media?.pageInfo?.hasNextPage),
    appearances: compact(c.media?.edges).flatMap((e) =>
      e.node
        ? [
            {
              media: toMediaSummary(e.node),
              role: toCharacterRole(e.characterRole),
              voiceActors: compact(e.voiceActors).map(toVoiceActor),
            },
          ]
        : [],
    ),
  };
}

/** Ficha de personaje; cada página trae 25 apariciones más. */
export function characterQuery(id: number) {
  return infiniteQueryOptions({
    queryKey: ["catalog", "character", id],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const data = await anilist.request(
        CharacterPageDocument,
        { id, page: pageParam },
        { signal },
      );
      if (!data.Character) throw new Error("Este personaje no existe en AniList.");
      return toCharacterPage(data.Character);
    },
    getNextPageParam: (last, _all, page) => (last.hasMore ? page + 1 : undefined),
    staleTime: 6 * 60 * 60 * 1000,
  });
}
