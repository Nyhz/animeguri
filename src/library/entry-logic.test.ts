import { describe, expect, it } from "vitest";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import {
  applyPatch,
  fullPatch,
  inversePatch,
  newEntry,
  nextToWatch,
  removeEntry,
  upsertEntry,
} from "./entry-logic";

describe("entry-logic", () => {
  it("una entrada nueva aplica el patch sobre valores vacíos", () => {
    const e = newEntry(mediaFixture(), { status: "watching", progress: 1 }, 42);
    expect(e).toMatchObject({
      status: "watching",
      progress: 1,
      score: 0,
      notes: "",
      updatedAt: 42,
    });
  });

  it("el progreso no baja de 0 ni pasa de los episodios", () => {
    const e = entryFixture({ progress: 27 });
    expect(applyPatch(e, { progress: 30 }).progress).toBe(28);
    expect(applyPatch(e, { progress: -1 }).progress).toBe(0);
  });

  it("sin número de episodios conocido no hay tope", () => {
    const e = entryFixture({ media: mediaFixture({ episodes: null }) });
    expect(applyPatch(e, { progress: 500 }).progress).toBe(500);
  });

  it("salir de watching quita el re-visionado", () => {
    const e = entryFixture({ status: "watching", rewatching: true });
    expect(applyPatch(e, { status: "completed" }).rewatching).toBe(false);
  });

  it("el patch inverso restaura los valores previos", () => {
    const before = entryFixture({ status: "watching", progress: 5, score: 70 });
    const patch = { status: "completed" as const, score: 90 };
    const after = applyPatch(before, patch);
    const restored = applyPatch(after, inversePatch(before, patch));
    expect(restored).toMatchObject({
      status: "watching",
      progress: 5,
      score: 70,
      rewatching: false,
    });
  });

  it("fullPatch recrea la entrada", () => {
    const e = entryFixture({ status: "on_hold", progress: 3, score: 60, notes: "x" });
    expect(newEntry(e.media, fullPatch(e), e.updatedAt)).toEqual(e);
  });

  it("upsert sustituye en su sitio o añade al principio", () => {
    const a = entryFixture({ mediaId: 1, media: mediaFixture({ id: 1 }) });
    const b = entryFixture({ mediaId: 2, media: mediaFixture({ id: 2 }) });
    expect(upsertEntry([a, b], { ...b, progress: 9 }).map((e) => e.progress)).toEqual([5, 9]);
    const c = entryFixture({ mediaId: 3, media: mediaFixture({ id: 3 }) });
    expect(upsertEntry([a, b], c).map((e) => e.mediaId)).toEqual([3, 1, 2]);
    expect(removeEntry([a, b], 1).map((e) => e.mediaId)).toEqual([2]);
  });
});

describe("siguiente episodio por ver", () => {
  const releasing = mediaFixture({
    status: "RELEASING",
    episodes: 12,
    nextAiring: { episode: 8, airingAt: 0 },
  });

  it("el que sigue al último visto; sin entrada, el primero", () => {
    expect(nextToWatch(mediaFixture(), entryFixture({ progress: 5 }))).toBe(6);
    expect(nextToWatch(mediaFixture(), undefined)).toBe(1);
  });

  it("ninguno si está completado, al día o sin emitir", () => {
    expect(
      nextToWatch(mediaFixture(), entryFixture({ status: "completed", progress: 28 })),
    ).toBeNull();
    expect(nextToWatch(mediaFixture(), entryFixture({ progress: 28 }))).toBeNull();
    expect(nextToWatch(releasing, entryFixture({ progress: 7, media: releasing }))).toBeNull();
    expect(
      nextToWatch(mediaFixture({ status: "NOT_YET_RELEASED", episodes: null }), undefined),
    ).toBeNull();
  });

  it("en emisión, mientras queden episodios emitidos", () => {
    expect(nextToWatch(releasing, entryFixture({ progress: 6, media: releasing }))).toBe(7);
  });

  it("al volver a verla, desde donde va", () => {
    expect(
      nextToWatch(
        mediaFixture(),
        entryFixture({ status: "completed", rewatching: true, progress: 3 }),
      ),
    ).toBe(4);
  });
});
