import { describe, expect, it } from "vitest";
import { AniListError, RateLimitError } from "@/anilist/client";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import {
  discardForeignPending,
  enqueueChange,
  hasPending,
  isTransientError,
  mergeOp,
  overlayPending,
  type PendingChange,
  pendingChanges,
  removePending,
} from "./offline-queue";

function pendingFor(mediaId: number): PendingChange {
  const change = pendingChanges().find((c) => c.media.id === mediaId);
  if (!change) throw new Error(`no hay cambio pendiente para ${mediaId}`);
  return change;
}

describe("cola offline", () => {
  it("distingue errores pasajeros de los definitivos", () => {
    expect(isTransientError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isTransientError(new RateLimitError(1000))).toBe(true);
    expect(isTransientError(new AniListError("caída", 502))).toBe(true);
    expect(isTransientError(new AniListError("validación", 400))).toBe(false);
  });

  it("combina cambios del mismo anime", () => {
    expect(
      mergeOp({ kind: "save", patch: { progress: 3 } }, { kind: "save", patch: { score: 80 } }),
    ).toEqual({
      kind: "save",
      patch: { progress: 3, score: 80 },
    });
    expect(mergeOp({ kind: "save", patch: { progress: 3 } }, { kind: "delete" })).toEqual({
      kind: "delete",
    });
  });

  it("aplica lo pendiente sobre la lista del servidor", () => {
    const a = entryFixture({ mediaId: 1, media: mediaFixture({ id: 1 }), progress: 2 });
    const b = entryFixture({ mediaId: 2, media: mediaFixture({ id: 2 }) });
    const result = overlayPending([a, b], 7, [
      { media: a.media, op: { kind: "save", patch: { progress: 5 } } },
      { media: b.media, op: { kind: "delete" } },
      { media: mediaFixture({ id: 3 }), op: { kind: "save", patch: { status: "planning" } } },
      // De otra cuenta: no se aplica.
      { viewerId: 99, media: mediaFixture({ id: 4 }), op: { kind: "delete" } },
      { viewerId: 99, media: b.media, op: { kind: "save", patch: { progress: 9 } } },
    ]);
    expect(result.map((e) => [e.mediaId, e.progress])).toEqual([
      [3, 0],
      [1, 5],
    ]);
  });

  it("no borra lo que se fusionó mientras se enviaba", () => {
    const media = mediaFixture({ id: 50 });
    enqueueChange(1, media, { kind: "save", patch: { progress: 1 } });
    const sent = pendingFor(50);
    enqueueChange(1, media, { kind: "save", patch: { progress: 2 } });
    removePending(sent);
    expect(hasPending(50)).toBe(true);
    removePending(pendingFor(50));
    expect(hasPending(50)).toBe(false);
  });

  it("descarta los cambios de otra cuenta", () => {
    enqueueChange(1, mediaFixture({ id: 60 }), { kind: "delete" });
    enqueueChange(2, mediaFixture({ id: 61 }), { kind: "delete" });
    discardForeignPending(2);
    expect(hasPending(60)).toBe(false);
    expect(hasPending(61)).toBe(true);
    removePending(pendingFor(61));
  });
});
