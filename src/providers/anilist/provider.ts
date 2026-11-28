import { type AniListClient, AniListError } from "@/anilist/client";
import { compact } from "@/catalog/people";
import type { EntryPatch, LibraryEntry, Viewer } from "@/domain/library";
import type { MediaRef, MediaSummary } from "@/domain/media";
import { graphql } from "@/graphql/generated";
import type { ListProvider } from "../types";
import { toLibraryEntry, toSaveVariables, toScoreFormat } from "./mappers";

export const LibraryEntryFields = graphql(`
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
`);

const ViewerDocument = graphql(`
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
`);

const LibraryDocument = graphql(`
  query Library($userId: Int!) {
    MediaListCollection(userId: $userId, type: ANIME, forceSingleCompletedList: true) {
      lists {
        isCustomList
        entries {
          ...LibraryEntryFields
        }
      }
    }
  }
`);

const SaveEntryDocument = graphql(`
  mutation SaveEntry(
    $mediaId: Int!
    $status: MediaListStatus
    $progress: Int
    $scoreRaw: Int
    $notes: String
    $repeat: Int
    $startedAt: FuzzyDateInput
    $completedAt: FuzzyDateInput
  ) {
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
`);

const EntryIdDocument = graphql(`
  query EntryId($userId: Int!, $mediaId: Int!) {
    MediaList(userId: $userId, mediaId: $mediaId) {
      id
    }
  }
`);

const DeleteEntryDocument = graphql(`
  mutation DeleteEntry($id: Int!) {
    DeleteMediaListEntry(id: $id) {
      deleted
    }
  }
`);

/**
 * Lista del usuario en AniList. Una sola petición para toda la biblioteca y una por cambio.
 * Guarda los ids de las entradas (los necesita para borrar) a medida que los ve.
 */
export function createAniListProvider(client: AniListClient): ListProvider {
  const entryIds = new Map<number, number>();
  let viewerId: number | null = null;

  async function requireViewerId(): Promise<number> {
    if (viewerId === null) viewerId = (await provider.getViewer()).id;
    return viewerId;
  }

  const provider: ListProvider = {
    id: "anilist",

    async getViewer(signal) {
      const data = await client.request(ViewerDocument, {}, signal ? { signal } : {});
      const v = data.Viewer;
      if (!v) throw new AniListError("La sesión de AniList no es válida", 401);
      viewerId = v.id;
      const viewer: Viewer = {
        id: v.id,
        name: v.name,
        avatarUrl: v.avatar?.medium ?? null,
        scoreFormat: toScoreFormat(v.mediaListOptions?.scoreFormat),
      };
      return viewer;
    },

    async getLibrary(signal) {
      const userId = await requireViewerId();
      const data = await client.request(LibraryDocument, { userId }, signal ? { signal } : {});
      const entries: LibraryEntry[] = [];
      for (const list of compact(data.MediaListCollection?.lists)) {
        // Las listas personalizadas repiten entradas que ya están en las de estado.
        if (list.isCustomList) continue;
        for (const e of compact(list.entries)) {
          entryIds.set(e.mediaId, e.id);
          entries.push(toLibraryEntry(e));
        }
      }
      return entries;
    },

    async saveEntry(media: MediaSummary, patch: EntryPatch) {
      const data = await client.request(SaveEntryDocument, toSaveVariables(media.id, patch));
      const saved = data.SaveMediaListEntry;
      if (!saved) throw new AniListError("AniList no ha devuelto la entrada guardada", 500);
      entryIds.set(saved.mediaId, saved.id);
      return toLibraryEntry(saved, media);
    },

    async deleteEntry(media: MediaRef) {
      let id = entryIds.get(media.id);
      if (id === undefined) {
        try {
          const data = await client.request(EntryIdDocument, {
            userId: await requireViewerId(),
            mediaId: media.id,
          });
          id = data.MediaList?.id;
        } catch (error) {
          if (error instanceof AniListError && error.isNotFound) return;
          throw error;
        }
      }
      if (id === undefined) return;
      await client.request(DeleteEntryDocument, { id });
      entryIds.delete(media.id);
    },
  };

  return provider;
}
