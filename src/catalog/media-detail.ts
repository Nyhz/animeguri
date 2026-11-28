import { queryOptions } from "@tanstack/react-query";
import { anilist } from "@/anilist/instance";
import type { MediaId } from "@/domain/media";
import { LIST_STATUSES, type ListStatus } from "@/domain/status";
import { graphql } from "@/graphql/generated";
import type { MediaDetailQuery } from "@/graphql/generated/graphql";
import { fromAniListStatus } from "@/providers/anilist/mappers";
import { RELATION_ORDER } from "./labels";
import { toFuzzyDate, toMediaSummary } from "./media-summary";
import { compact, toCharacterRef, toCharacterRole, toStaffRef, toVoiceActor } from "./people";
import type { MediaDetail, RelationType } from "./types";

export const PEOPLE_PREVIEW = 12;

/** Una sola petición por ficha: todo lo que se ve sin pulsar "Ver todos" (SPEC §4). */
const MediaDetailDocument = graphql(`
  query MediaDetail($id: Int!, $peoplePerPage: Int!) {
    Media(id: $id, type: ANIME) {
      ...MediaSummaryFields
      description(asHtml: false)
      genres
      tags {
        name
        rank
        isGeneralSpoiler
        isMediaSpoiler
      }
      startDate {
        year
        month
        day
      }
      endDate {
        year
        month
        day
      }
      duration
      source(version: 3)
      synonyms
      popularity
      favourites
      rankings {
        rank
        context
        allTime
        year
      }
      allStudios: studios {
        edges {
          isMain
          node {
            id
            name
            isAnimationStudio
          }
        }
      }
      externalLinks {
        site
        url
        type
        color
        icon
        isDisabled
      }
      relations {
        edges {
          relationType(version: 2)
          node {
            ...MediaSummaryFields
          }
        }
      }
      characters(perPage: $peoplePerPage, sort: [ROLE, RELEVANCE, ID]) {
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
      staff(perPage: $peoplePerPage, sort: [RELEVANCE, ID]) {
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
      stats {
        scoreDistribution {
          score
          amount
        }
        statusDistribution {
          status
          amount
        }
      }
      recommendations(perPage: 12, sort: [RATING_DESC, ID]) {
        nodes {
          rating
          mediaRecommendation {
            ...MediaSummaryFields
          }
        }
      }
    }
  }
`);

type MediaNode = NonNullable<MediaDetailQuery["Media"]>;

function relationRank(type: RelationType): number {
  const i = RELATION_ORDER.indexOf(type);
  return i === -1 ? RELATION_ORDER.length : i;
}

export function toMediaDetail(m: MediaNode): MediaDetail {
  const relations = compact(m.relations?.edges)
    .flatMap((e) =>
      e.node && e.relationType ? [{ relation: e.relationType, media: toMediaSummary(e.node) }] : [],
    )
    .sort((a, b) => relationRank(a.relation) - relationRank(b.relation));

  return {
    summary: toMediaSummary(m),
    description: m.description ?? null,
    genres: compact(m.genres),
    tags: compact(m.tags).map((t) => ({
      name: t.name,
      rank: t.rank ?? null,
      isSpoiler: Boolean(t.isGeneralSpoiler || t.isMediaSpoiler),
    })),
    startDate: toFuzzyDate(m.startDate),
    endDate: toFuzzyDate(m.endDate),
    duration: m.duration ?? null,
    source: m.source ?? null,
    synonyms: compact(m.synonyms),
    popularity: m.popularity ?? null,
    favourites: m.favourites ?? null,
    rankings: compact(m.rankings).map((r) => ({
      rank: r.rank,
      context: r.context,
      allTime: Boolean(r.allTime),
      year: r.year ?? null,
    })),
    studios: compact(m.allStudios?.edges).flatMap((e) =>
      e.node?.isAnimationStudio ? [{ id: e.node.id, name: e.node.name, isMain: e.isMain }] : [],
    ),
    streaming: compact(m.externalLinks)
      .filter((l) => l.type === "STREAMING" && !l.isDisabled && l.url)
      .map((l) => ({
        site: l.site,
        url: l.url ?? "",
        color: l.color ?? null,
        iconUrl: l.icon ?? null,
      })),
    relations,
    characters: {
      hasMore: Boolean(m.characters?.pageInfo?.hasNextPage),
      items: compact(m.characters?.edges).flatMap((e) =>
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
    },
    staff: {
      hasMore: Boolean(m.staff?.pageInfo?.hasNextPage),
      items: compact(m.staff?.edges).flatMap((e) =>
        e.node ? [{ staff: toStaffRef(e.node), role: e.role ?? "" }] : [],
      ),
    },
    recommendations: compact(m.recommendations?.nodes).flatMap((r) =>
      r.mediaRecommendation
        ? [{ media: toMediaSummary(r.mediaRecommendation), rating: r.rating ?? 0 }]
        : [],
    ),
    stats: toStats(m.stats),
  };
}

function toStats(stats: MediaNode["stats"]): MediaDetail["stats"] {
  const scores = compact(stats?.scoreDistribution)
    .flatMap((d) => (d.score ? [{ score: d.score, amount: d.amount ?? 0 }] : []))
    .sort((a, b) => a.score - b.score);
  // REPEATING (re-viendo) cuenta como Watching, igual que en el resto de la app.
  const statuses = new Map<ListStatus, number>();
  for (const d of compact(stats?.statusDistribution)) {
    if (!d.status) continue;
    const { status } = fromAniListStatus(d.status);
    statuses.set(status, (statuses.get(status) ?? 0) + (d.amount ?? 0));
  }
  return {
    scores,
    statuses: LIST_STATUSES.map((status) => ({ status, amount: statuses.get(status) ?? 0 })),
  };
}

export function mediaDetailQuery(id: MediaId) {
  return queryOptions({
    queryKey: ["catalog", "media", id],
    queryFn: async ({ signal }) => {
      const data = await anilist.request(
        MediaDetailDocument,
        { id, peoplePerPage: PEOPLE_PREVIEW },
        { signal },
      );
      if (!data.Media) throw new Error("Este anime no existe en AniList.");
      return toMediaDetail(data.Media);
    },
    staleTime: 6 * 60 * 60 * 1000,
  });
}
