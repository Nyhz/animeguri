import { infiniteQueryOptions } from "@tanstack/react-query";
import { anilist } from "@/anilist/instance";
import type { FuzzyDate, MediaSummary } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import type { StaffPageQuery } from "@/graphql/generated/graphql";
import { toFuzzyDate, toMediaSummary } from "./media-summary";
import { compact, toCharacterRef, toCharacterRole, toStaffRef } from "./people";
import type { CharacterRoleType, PersonRef } from "./types";

const StaffPageDocument = graphql(`
  query StaffPage($id: Int!, $page: Int!) {
    Staff(id: $id) {
      ...StaffRefFields
      description(asHtml: false)
      primaryOccupations
      gender
      age
      homeTown
      yearsActive
      dateOfBirth {
        year
        month
        day
      }
      favourites
      characterMedia(page: $page, perPage: 25, sort: [POPULARITY_DESC]) {
        pageInfo {
          hasNextPage
        }
        edges {
          characterRole
          node {
            ...MediaSummaryFields
          }
          characters {
            ...CharacterRefFields
          }
        }
      }
      staffMedia(page: $page, perPage: 25, type: ANIME, sort: [POPULARITY_DESC]) {
        pageInfo {
          hasNextPage
        }
        edges {
          staffRole
          node {
            ...MediaSummaryFields
          }
        }
      }
    }
  }
`);

export interface VoiceRole {
  media: MediaSummary;
  character: PersonRef;
  role: CharacterRoleType;
}

export interface ProductionRole {
  media: MediaSummary;
  role: string;
}

export interface StaffInfo extends PersonRef {
  language: string | null;
  description: string | null;
  occupations: string[];
  gender: string | null;
  age: number | null;
  homeTown: string | null;
  yearsActive: number[];
  dateOfBirth: FuzzyDate | null;
  favourites: number | null;
}

export interface StaffPage {
  info: StaffInfo;
  voiceRoles: VoiceRole[];
  productionRoles: ProductionRole[];
  hasMore: boolean;
}

function toStaffPage(s: NonNullable<StaffPageQuery["Staff"]>): StaffPage {
  return {
    info: {
      ...toStaffRef(s),
      language: s.languageV2 ?? null,
      description: s.description ?? null,
      occupations: compact(s.primaryOccupations),
      gender: s.gender ?? null,
      age: s.age ?? null,
      homeTown: s.homeTown ?? null,
      yearsActive: compact(s.yearsActive),
      dateOfBirth: toFuzzyDate(s.dateOfBirth),
      favourites: s.favourites ?? null,
    },
    hasMore: Boolean(
      s.characterMedia?.pageInfo?.hasNextPage || s.staffMedia?.pageInfo?.hasNextPage,
    ),
    voiceRoles: compact(s.characterMedia?.edges).flatMap((e) => {
      // `characterMedia` incluye manga (personajes en drama CD, etc.); solo interesa el anime.
      if (e.node?.type !== "ANIME") return [];
      const media = toMediaSummary(e.node);
      return compact(e.characters).map((c) => ({
        media,
        character: toCharacterRef(c),
        role: toCharacterRole(e.characterRole),
      }));
    }),
    productionRoles: compact(s.staffMedia?.edges).flatMap((e) =>
      e.node ? [{ media: toMediaSummary(e.node), role: e.staffRole ?? "" }] : [],
    ),
  };
}

/** Ficha de actor/staff; cada página trae 25 papeles más de cada tipo. */
export function staffQuery(id: number) {
  return infiniteQueryOptions({
    queryKey: ["catalog", "staff", id],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const data = await anilist.request(StaffPageDocument, { id, page: pageParam }, { signal });
      if (!data.Staff) throw new Error("Esta persona no existe en AniList.");
      return toStaffPage(data.Staff);
    },
    getNextPageParam: (last, _all, page) => (last.hasMore ? page + 1 : undefined),
    staleTime: 6 * 60 * 60 * 1000,
  });
}
