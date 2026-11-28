import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";

export function mediaFixture(overrides: Partial<MediaSummary> = {}): MediaSummary {
  return {
    id: 154587,
    idMal: 52991,
    type: "ANIME",
    title: {
      display: "Sousou no Frieren",
      romaji: "Sousou no Frieren",
      english: null,
      native: null,
    },
    cover: { url: null, color: "#d6e4a1" },
    bannerUrl: null,
    format: "TV",
    status: "FINISHED",
    episodes: 28,
    season: "FALL",
    seasonYear: 2023,
    averageScore: 90,
    studio: "MADHOUSE",
    nextAiring: null,
    ...overrides,
  };
}

export function entryFixture(overrides: Partial<LibraryEntry> = {}): LibraryEntry {
  const media = overrides.media ?? mediaFixture();
  return {
    mediaId: media.id,
    status: "watching",
    rewatching: false,
    progress: 5,
    score: 0,
    notes: "",
    startedAt: null,
    completedAt: null,
    rewatchCount: 0,
    updatedAt: 1_700_000_000_000,
    media,
    ...overrides,
  };
}
