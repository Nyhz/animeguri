import { describe, expect, it, vi } from "vitest";
import { type AniListClient, AniListError, type TypedDocument } from "@/anilist/client";
import { mediaFixture } from "@/test/fixtures";
import { createAniListProvider } from "./provider";

const media = { ...mediaFixture(), title: { ...mediaFixture().title } };

function rawEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: 900,
    mediaId: media.id,
    status: "CURRENT",
    progress: 5,
    score: 80,
    notes: "muy bueno",
    repeat: 0,
    startedAt: { year: 2024, month: 1, day: null },
    completedAt: { year: null, month: null, day: null },
    updatedAt: 1_700_000_000,
    media: null,
    ...overrides,
  };
}

/** Cliente falso que responde según el nombre de la operación. */
function fakeClient(handlers: Record<string, (vars: Record<string, unknown>) => unknown>) {
  const calls: Array<{ op: string; vars: Record<string, unknown> }> = [];
  const client: AniListClient = {
    async request<TResult, TVariables>(
      doc: TypedDocument<TResult, TVariables>,
      variables: TVariables,
    ) {
      const op = /(?:query|mutation)\s+(\w+)/.exec(doc.toString())?.[1] ?? "?";
      const vars = (variables ?? {}) as Record<string, unknown>;
      calls.push({ op, vars });
      const handler = handlers[op];
      if (!handler) throw new Error(`operación inesperada: ${op}`);
      return handler(vars) as TResult;
    },
  };
  return { client, calls };
}

const viewer = () => ({
  Viewer: {
    id: 7,
    name: "nyhz",
    avatar: { medium: null },
    mediaListOptions: { scoreFormat: "POINT_10_DECIMAL" },
  },
});

describe("createAniListProvider", () => {
  it("obtiene el usuario con su escala de nota", async () => {
    const { client } = fakeClient({ Viewer: viewer });
    await expect(createAniListProvider(client).getViewer()).resolves.toMatchObject({
      id: 7,
      scoreFormat: "POINT_10_DECIMAL",
    });
  });

  it("carga la biblioteca en una petición e ignora las listas personalizadas", async () => {
    const { client, calls } = fakeClient({
      Viewer: viewer,
      Library: () => ({
        MediaListCollection: {
          lists: [
            { isCustomList: false, entries: [{ ...rawEntry(), media: rawMedia() }] },
            { isCustomList: true, entries: [{ ...rawEntry(), media: rawMedia() }] },
          ],
        },
      }),
    });
    const entries = await createAniListProvider(client).getLibrary();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      mediaId: media.id,
      status: "watching",
      progress: 5,
      score: 80,
      notes: "muy bueno",
      startedAt: { year: 2024, month: 1, day: null },
      completedAt: null,
      updatedAt: 1_700_000_000_000,
    });
    expect(calls.map((c) => c.op)).toEqual(["Viewer", "Library"]);
  });

  it("guarda solo lo que cambia y usa el anime recibido si AniList no lo devuelve", async () => {
    const { client, calls } = fakeClient({
      SaveEntry: () => ({ SaveMediaListEntry: rawEntry({ progress: 6 }) }),
    });
    const saved = await createAniListProvider(client).saveEntry(media, { progress: 6 });
    expect(saved.progress).toBe(6);
    expect(saved.media).toBe(media);
    expect(JSON.parse(JSON.stringify(calls[0]?.vars))).toEqual({ mediaId: media.id, progress: 6 });
  });

  it("borra usando el id de entrada conocido sin pedirlo otra vez", async () => {
    const del = vi.fn(() => ({ DeleteMediaListEntry: { deleted: true } }));
    const { client, calls } = fakeClient({
      SaveEntry: () => ({ SaveMediaListEntry: rawEntry() }),
      DeleteEntry: del,
    });
    const provider = createAniListProvider(client);
    await provider.saveEntry(media, { status: "watching" });
    await provider.deleteEntry(media);
    expect(del).toHaveBeenCalledWith({ id: 900 });
    expect(calls.map((c) => c.op)).toEqual(["SaveEntry", "DeleteEntry"]);
  });

  it("borrar algo que no está en la lista no falla", async () => {
    const { client } = fakeClient({
      Viewer: viewer,
      EntryId: () => {
        throw new AniListError("Not Found.", 404);
      },
    });
    await expect(createAniListProvider(client).deleteEntry(media)).resolves.toBeUndefined();
  });
});

function rawMedia() {
  return {
    id: media.id,
    idMal: media.idMal,
    type: "ANIME",
    title: {
      userPreferred: "Sousou no Frieren",
      romaji: "Sousou no Frieren",
      english: null,
      native: null,
    },
    coverImage: { extraLarge: null, large: null, color: null },
    bannerImage: null,
    format: "TV",
    status: "FINISHED",
    episodes: 28,
    season: "FALL",
    seasonYear: 2023,
    averageScore: 90,
    studios: { nodes: [] },
    nextAiringEpisode: null,
  };
}
