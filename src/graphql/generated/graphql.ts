/* eslint-disable */
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** The role the character plays in the media */
export type CharacterRole =
  /** A background character in the media */
  | 'BACKGROUND'
  /** A primary character role in the media */
  | 'MAIN'
  /** A supporting character role in the media */
  | 'SUPPORTING';

export type ExternalLinkType =
  | 'INFO'
  | 'SOCIAL'
  | 'STREAMING';

/** Date object that allows for incomplete date values (fuzzy) */
export type FuzzyDateInput = {
  /** Numeric Day (24) */
  day?: number | null | undefined;
  /** Numeric Month (3) */
  month?: number | null | undefined;
  /** Numeric Year (2017) */
  year?: number | null | undefined;
};

/** The format the media was released in */
export type MediaFormat =
  /** Professionally published manga with more than one chapter */
  | 'MANGA'
  /** Anime movies with a theatrical release */
  | 'MOVIE'
  /** Short anime released as a music video */
  | 'MUSIC'
  /** Written books released as a series of light novels */
  | 'NOVEL'
  /** (Original Net Animation) Anime that have been originally released online or are only available through streaming services. */
  | 'ONA'
  /** Manga with just one chapter */
  | 'ONE_SHOT'
  /** (Original Video Animation) Anime that have been released directly on DVD/Blu-ray without originally going through a theatrical release or television broadcast */
  | 'OVA'
  /** Special episodes that have been included in DVD/Blu-ray releases, picture dramas, pilots, etc */
  | 'SPECIAL'
  /** Anime broadcast on television */
  | 'TV'
  /** Anime which are under 15 minutes in length and broadcast on television */
  | 'TV_SHORT';

/** Media list watching/reading status enum. */
export type MediaListStatus =
  /** Finished watching/reading */
  | 'COMPLETED'
  /** Currently watching/reading */
  | 'CURRENT'
  /** Stopped watching/reading before completing */
  | 'DROPPED'
  /** Paused watching/reading */
  | 'PAUSED'
  /** Planning to watch/read */
  | 'PLANNING'
  /** Re-watching/reading */
  | 'REPEATING';

/** Type of relation media has to its parent. */
export type MediaRelation =
  /** An adaption of this media into a different format */
  | 'ADAPTATION'
  /** An alternative version of the same media */
  | 'ALTERNATIVE'
  /** Shares at least 1 character */
  | 'CHARACTER'
  /** Version 2 only. */
  | 'COMPILATION'
  /** Version 2 only. */
  | 'CONTAINS'
  /** Other */
  | 'OTHER'
  /** The media a side story is from */
  | 'PARENT'
  /** Released before the relation */
  | 'PREQUEL'
  /** Version 3 only. The media is set in the same universe as another media */
  | 'SAME_UNIVERSE'
  /** Released after the relation */
  | 'SEQUEL'
  /** A side story of the parent media */
  | 'SIDE_STORY'
  /** Version 2 only. The source material the media was adapted from */
  | 'SOURCE'
  /** An alternative version of the media with a different primary focus */
  | 'SPIN_OFF'
  /** A shortened and summarized version */
  | 'SUMMARY';

export type MediaSeason =
  /** Predominantly started airing between October and November */
  | 'FALL'
  /** Predominantly started airing between April and June */
  | 'SPRING'
  /** Predominantly started airing between July and September */
  | 'SUMMER'
  /** Predominantly started airing between January and March */
  | 'WINTER';

/** Source type the media was adapted from */
export type MediaSource =
  /** Version 2+ only. Japanese Anime */
  | 'ANIME'
  /** Version 3 only. Comics excluding manga */
  | 'COMIC'
  /** Version 2+ only. Self-published works */
  | 'DOUJINSHI'
  /** Version 3 only. Games excluding video games */
  | 'GAME'
  /** Written work published in volumes */
  | 'LIGHT_NOVEL'
  /** Version 3 only. Live action media such as movies or TV show */
  | 'LIVE_ACTION'
  /** Asian comic book */
  | 'MANGA'
  /** Version 3 only. Multimedia project */
  | 'MULTIMEDIA_PROJECT'
  /** Version 2+ only. Written works not published in volumes */
  | 'NOVEL'
  /** An original production not based of another work */
  | 'ORIGINAL'
  /** Other */
  | 'OTHER'
  /** Version 3 only. Picture book */
  | 'PICTURE_BOOK'
  /** Video game */
  | 'VIDEO_GAME'
  /** Video game driven primary by text and narrative */
  | 'VISUAL_NOVEL'
  /** Version 3 only. Written works published online */
  | 'WEB_NOVEL';

/** The current releasing status of the media */
export type MediaStatus =
  /** Ended before the work could be finished */
  | 'CANCELLED'
  /** Has completed and is no longer being released */
  | 'FINISHED'
  /** Version 2 only. Is currently paused from releasing and will resume at a later date */
  | 'HIATUS'
  /** To be released at a later date */
  | 'NOT_YET_RELEASED'
  /** Currently releasing */
  | 'RELEASING';

/** Media type enum, anime or manga. */
export type MediaType =
  /** Japanese Anime */
  | 'ANIME'
  /** Asian comic */
  | 'MANGA';

/** Media list scoring type */
export type ScoreFormat =
  /** An integer from 0-3. Should be represented in Smileys. 0 => No Score, 1 => :(, 2 => :|, 3 => :) */
  | 'POINT_3'
  /** An integer from 0-5. Should be represented in Stars */
  | 'POINT_5'
  /** An integer from 0-10 */
  | 'POINT_10'
  /** A float from 0-10 with 1 decimal place */
  | 'POINT_10_DECIMAL'
  /** An integer from 0-100 */
  | 'POINT_100';

export type AiringWeekQueryVariables = Exact<{
  start: number;
  end: number;
  ids?: Array<number | null | undefined> | number | null | undefined;
  page: number;
}>;


export type AiringWeekQuery = { Page: { pageInfo: { hasNextPage: boolean | null } | null, airingSchedules: Array<{ id: number, episode: number, airingAt: number, media: { isAdult: boolean | null, id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null } | null> | null } | null };

export type CharacterPageQueryVariables = Exact<{
  id: number;
  page: number;
}>;


export type CharacterPageQuery = { Character: { description: string | null, gender: string | null, age: string | null, bloodType: string | null, favourites: number | null, id: number, name: { alternative: Array<string | null> | null, userPreferred: string | null, native: string | null } | null, dateOfBirth: { year: number | null, month: number | null, day: number | null } | null, media: { pageInfo: { hasNextPage: boolean | null } | null, edges: Array<{ characterRole: CharacterRole | null, node: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null, voiceActors: Array<{ id: number, languageV2: string | null, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null> | null } | null> | null } | null, image: { large: string | null } | null } | null };

export type MediaDetailQueryVariables = Exact<{
  id: number;
  peoplePerPage: number;
}>;


export type MediaDetailQuery = { Media: { description: string | null, genres: Array<string | null> | null, duration: number | null, source: MediaSource | null, synonyms: Array<string | null> | null, popularity: number | null, favourites: number | null, id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, tags: Array<{ name: string, rank: number | null, isGeneralSpoiler: boolean | null, isMediaSpoiler: boolean | null } | null> | null, startDate: { year: number | null, month: number | null, day: number | null } | null, endDate: { year: number | null, month: number | null, day: number | null } | null, rankings: Array<{ rank: number, context: string, allTime: boolean | null, year: number | null } | null> | null, allStudios: { edges: Array<{ isMain: boolean, node: { id: number, name: string, isAnimationStudio: boolean } | null } | null> | null } | null, externalLinks: Array<{ site: string, url: string | null, type: ExternalLinkType | null, color: string | null, icon: string | null, isDisabled: boolean | null } | null> | null, relations: { edges: Array<{ relationType: MediaRelation | null, node: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null } | null> | null } | null, characters: { pageInfo: { hasNextPage: boolean | null } | null, edges: Array<{ role: CharacterRole | null, node: { id: number, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null, voiceActors: Array<{ id: number, languageV2: string | null, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null> | null } | null> | null } | null, staff: { pageInfo: { hasNextPage: boolean | null } | null, edges: Array<{ role: string | null, node: { id: number, languageV2: string | null, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null } | null> | null } | null, stats: { scoreDistribution: Array<{ score: number | null, amount: number | null } | null> | null, statusDistribution: Array<{ status: MediaListStatus | null, amount: number | null } | null> | null } | null, recommendations: { nodes: Array<{ rating: number | null, mediaRecommendation: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null } | null> | null } | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null };

export type MediaCharactersQueryVariables = Exact<{
  id: number;
  page: number;
  perPage: number;
}>;


export type MediaCharactersQuery = { Media: { characters: { pageInfo: { hasNextPage: boolean | null } | null, edges: Array<{ role: CharacterRole | null, node: { id: number, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null, voiceActors: Array<{ id: number, languageV2: string | null, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null> | null } | null> | null } | null } | null };

export type MediaStaffQueryVariables = Exact<{
  id: number;
  page: number;
  perPage: number;
}>;


export type MediaStaffQuery = { Media: { staff: { pageInfo: { hasNextPage: boolean | null } | null, edges: Array<{ role: string | null, node: { id: number, languageV2: string | null, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null } | null> | null } | null } | null };

export type MediaSummaryFieldsFragment = { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null };

export type CharacterRefFieldsFragment = { id: number, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null };

export type StaffRefFieldsFragment = { id: number, languageV2: string | null, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null };

export type SearchAnimeQueryVariables = Exact<{
  search: string;
  perPage: number;
}>;


export type SearchAnimeQuery = { Page: { media: Array<{ id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null> | null } | null };

export type SeasonQueryVariables = Exact<{
  season: MediaSeason;
  year: number;
  page?: number | null | undefined;
}>;


export type SeasonQuery = { Page: { media: Array<{ id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null> | null } | null };

export type StaffPageQueryVariables = Exact<{
  id: number;
  page: number;
}>;


export type StaffPageQuery = { Staff: { description: string | null, primaryOccupations: Array<string | null> | null, gender: string | null, age: number | null, homeTown: string | null, yearsActive: Array<number | null> | null, favourites: number | null, id: number, languageV2: string | null, dateOfBirth: { year: number | null, month: number | null, day: number | null } | null, characterMedia: { pageInfo: { hasNextPage: boolean | null } | null, edges: Array<{ characterRole: CharacterRole | null, node: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null, characters: Array<{ id: number, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null> | null } | null> | null } | null, staffMedia: { pageInfo: { hasNextPage: boolean | null } | null, edges: Array<{ staffRole: string | null, node: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null } | null> | null } | null, name: { userPreferred: string | null, native: string | null } | null, image: { large: string | null } | null } | null };

export type StremioCandidateFieldsFragment = { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, duration: number | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, startDate: { year: number | null, month: number | null, day: number | null } | null, endDate: { year: number | null, month: number | null, day: number | null } | null };

export type StremioFranchiseQueryVariables = Exact<{
  search: string;
}>;


export type StremioFranchiseQuery = { Page: { media: Array<{ synonyms: Array<string | null> | null, id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, duration: number | null, relations: { edges: Array<{ relationType: MediaRelation | null, node: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, duration: number | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, startDate: { year: number | null, month: number | null, day: number | null } | null, endDate: { year: number | null, month: number | null, day: number | null } | null } | null } | null> | null } | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, startDate: { year: number | null, month: number | null, day: number | null } | null, endDate: { year: number | null, month: number | null, day: number | null } | null } | null> | null } | null };

export type LibraryEntryFieldsFragment = { id: number, mediaId: number, status: MediaListStatus | null, progress: number | null, score: number | null, notes: string | null, repeat: number | null, updatedAt: number | null, startedAt: { year: number | null, month: number | null, day: number | null } | null, completedAt: { year: number | null, month: number | null, day: number | null } | null, media: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null };

export type ViewerQueryVariables = Exact<{ [key: string]: never; }>;


export type ViewerQuery = { Viewer: { id: number, name: string, avatar: { medium: string | null } | null, mediaListOptions: { scoreFormat: ScoreFormat | null } | null } | null };

export type LibraryQueryVariables = Exact<{
  userId: number;
}>;


export type LibraryQuery = { MediaListCollection: { lists: Array<{ isCustomList: boolean | null, entries: Array<{ id: number, mediaId: number, status: MediaListStatus | null, progress: number | null, score: number | null, notes: string | null, repeat: number | null, updatedAt: number | null, startedAt: { year: number | null, month: number | null, day: number | null } | null, completedAt: { year: number | null, month: number | null, day: number | null } | null, media: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null } | null> | null } | null> | null } | null };

export type SaveEntryMutationVariables = Exact<{
  mediaId: number;
  status?: MediaListStatus | null | undefined;
  progress?: number | null | undefined;
  scoreRaw?: number | null | undefined;
  notes?: string | null | undefined;
  repeat?: number | null | undefined;
  startedAt?: FuzzyDateInput | null | undefined;
  completedAt?: FuzzyDateInput | null | undefined;
}>;


export type SaveEntryMutation = { SaveMediaListEntry: { id: number, mediaId: number, status: MediaListStatus | null, progress: number | null, score: number | null, notes: string | null, repeat: number | null, updatedAt: number | null, startedAt: { year: number | null, month: number | null, day: number | null } | null, completedAt: { year: number | null, month: number | null, day: number | null } | null, media: { id: number, idMal: number | null, type: MediaType | null, bannerImage: string | null, format: MediaFormat | null, status: MediaStatus | null, episodes: number | null, season: MediaSeason | null, seasonYear: number | null, averageScore: number | null, genres: Array<string | null> | null, title: { userPreferred: string | null, romaji: string | null, english: string | null, native: string | null } | null, coverImage: { extraLarge: string | null, large: string | null, color: string | null } | null, studios: { nodes: Array<{ name: string } | null> | null } | null, nextAiringEpisode: { episode: number, airingAt: number } | null } | null } | null };

export type EntryIdQueryVariables = Exact<{
  userId: number;
  mediaId: number;
}>;


export type EntryIdQuery = { MediaList: { id: number } | null };

export type DeleteEntryMutationVariables = Exact<{
  id: number;
}>;


export type DeleteEntryMutation = { DeleteMediaListEntry: { deleted: boolean | null } | null };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const CharacterRefFieldsFragmentDoc = new TypedDocumentString(`
    fragment CharacterRefFields on Character {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
}
    `, {"fragmentName":"CharacterRefFields"}) as unknown as TypedDocumentString<CharacterRefFieldsFragment, unknown>;
export const StaffRefFieldsFragmentDoc = new TypedDocumentString(`
    fragment StaffRefFields on Staff {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
  languageV2
}
    `, {"fragmentName":"StaffRefFields"}) as unknown as TypedDocumentString<StaffRefFieldsFragment, unknown>;
export const StremioCandidateFieldsFragmentDoc = new TypedDocumentString(`
    fragment StremioCandidateFields on Media {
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
  duration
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
}
    `, {"fragmentName":"StremioCandidateFields"}) as unknown as TypedDocumentString<StremioCandidateFieldsFragment, unknown>;
export const MediaSummaryFieldsFragmentDoc = new TypedDocumentString(`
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
    `, {"fragmentName":"MediaSummaryFields"}) as unknown as TypedDocumentString<MediaSummaryFieldsFragment, unknown>;
export const LibraryEntryFieldsFragmentDoc = new TypedDocumentString(`
    fragment LibraryEntryFields on MediaList {
  id
  mediaId
  status
  progress
  score(format: POINT_100)
  notes
  repeat
  startedAt {
    year
    month
    day
  }
  completedAt {
    year
    month
    day
  }
  updatedAt
  media {
    ...MediaSummaryFields
  }
}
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
}`, {"fragmentName":"LibraryEntryFields"}) as unknown as TypedDocumentString<LibraryEntryFieldsFragment, unknown>;
export const AiringWeekDocument = new TypedDocumentString(`
    query AiringWeek($start: Int!, $end: Int!, $ids: [Int], $page: Int!) {
  Page(page: $page, perPage: 50) {
    pageInfo {
      hasNextPage
    }
    airingSchedules(
      airingAt_greater: $start
      airingAt_lesser: $end
      mediaId_in: $ids
      sort: [TIME]
    ) {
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
}`) as unknown as TypedDocumentString<AiringWeekQuery, AiringWeekQueryVariables>;
export const CharacterPageDocument = new TypedDocumentString(`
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
fragment CharacterRefFields on Character {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
}
fragment StaffRefFields on Staff {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
  languageV2
}`) as unknown as TypedDocumentString<CharacterPageQuery, CharacterPageQueryVariables>;
export const MediaDetailDocument = new TypedDocumentString(`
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
fragment CharacterRefFields on Character {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
}
fragment StaffRefFields on Staff {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
  languageV2
}`) as unknown as TypedDocumentString<MediaDetailQuery, MediaDetailQueryVariables>;
export const MediaCharactersDocument = new TypedDocumentString(`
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
    fragment CharacterRefFields on Character {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
}
fragment StaffRefFields on Staff {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
  languageV2
}`) as unknown as TypedDocumentString<MediaCharactersQuery, MediaCharactersQueryVariables>;
export const MediaStaffDocument = new TypedDocumentString(`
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
    fragment StaffRefFields on Staff {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
  languageV2
}`) as unknown as TypedDocumentString<MediaStaffQuery, MediaStaffQueryVariables>;
export const SearchAnimeDocument = new TypedDocumentString(`
    query SearchAnime($search: String!, $perPage: Int!) {
  Page(page: 1, perPage: $perPage) {
    media(
      type: ANIME
      search: $search
      isAdult: false
      sort: [SEARCH_MATCH, POPULARITY_DESC]
    ) {
      ...MediaSummaryFields
    }
  }
}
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
}`) as unknown as TypedDocumentString<SearchAnimeQuery, SearchAnimeQueryVariables>;
export const SeasonDocument = new TypedDocumentString(`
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
}`) as unknown as TypedDocumentString<SeasonQuery, SeasonQueryVariables>;
export const StaffPageDocument = new TypedDocumentString(`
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
fragment CharacterRefFields on Character {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
}
fragment StaffRefFields on Staff {
  id
  name {
    userPreferred
    native
  }
  image {
    large
  }
  languageV2
}`) as unknown as TypedDocumentString<StaffPageQuery, StaffPageQueryVariables>;
export const StremioFranchiseDocument = new TypedDocumentString(`
    query StremioFranchise($search: String!) {
  Page(page: 1, perPage: 10) {
    media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
      ...StremioCandidateFields
      synonyms
      relations {
        edges {
          relationType(version: 2)
          node {
            ...StremioCandidateFields
          }
        }
      }
    }
  }
}
    fragment StremioCandidateFields on Media {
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
  duration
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
}`) as unknown as TypedDocumentString<StremioFranchiseQuery, StremioFranchiseQueryVariables>;
export const ViewerDocument = new TypedDocumentString(`
    query Viewer {
  Viewer {
    id
    name
    avatar {
      medium
    }
    mediaListOptions {
      scoreFormat
    }
  }
}
    `) as unknown as TypedDocumentString<ViewerQuery, ViewerQueryVariables>;
export const LibraryDocument = new TypedDocumentString(`
    query Library($userId: Int!) {
  MediaListCollection(
    userId: $userId
    type: ANIME
    forceSingleCompletedList: true
  ) {
    lists {
      isCustomList
      entries {
        ...LibraryEntryFields
      }
    }
  }
}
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
fragment LibraryEntryFields on MediaList {
  id
  mediaId
  status
  progress
  score(format: POINT_100)
  notes
  repeat
  startedAt {
    year
    month
    day
  }
  completedAt {
    year
    month
    day
  }
  updatedAt
  media {
    ...MediaSummaryFields
  }
}`) as unknown as TypedDocumentString<LibraryQuery, LibraryQueryVariables>;
export const SaveEntryDocument = new TypedDocumentString(`
    mutation SaveEntry($mediaId: Int!, $status: MediaListStatus, $progress: Int, $scoreRaw: Int, $notes: String, $repeat: Int, $startedAt: FuzzyDateInput, $completedAt: FuzzyDateInput) {
  SaveMediaListEntry(
    mediaId: $mediaId
    status: $status
    progress: $progress
    scoreRaw: $scoreRaw
    notes: $notes
    repeat: $repeat
    startedAt: $startedAt
    completedAt: $completedAt
  ) {
    ...LibraryEntryFields
  }
}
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
fragment LibraryEntryFields on MediaList {
  id
  mediaId
  status
  progress
  score(format: POINT_100)
  notes
  repeat
  startedAt {
    year
    month
    day
  }
  completedAt {
    year
    month
    day
  }
  updatedAt
  media {
    ...MediaSummaryFields
  }
}`) as unknown as TypedDocumentString<SaveEntryMutation, SaveEntryMutationVariables>;
export const EntryIdDocument = new TypedDocumentString(`
    query EntryId($userId: Int!, $mediaId: Int!) {
  MediaList(userId: $userId, mediaId: $mediaId) {
    id
  }
}
    `) as unknown as TypedDocumentString<EntryIdQuery, EntryIdQueryVariables>;
export const DeleteEntryDocument = new TypedDocumentString(`
    mutation DeleteEntry($id: Int!) {
  DeleteMediaListEntry(id: $id) {
    deleted
  }
}
    `) as unknown as TypedDocumentString<DeleteEntryMutation, DeleteEntryMutationVariables>;