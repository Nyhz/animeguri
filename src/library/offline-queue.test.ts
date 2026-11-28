import { describe, expect, it } from "vitest";
import { AniListError, RateLimitError } from "@/anilist/client";
import { entryFixture, mediaFixture } from "@/test/fixtures";
import { isTransientError, mergeOp, overlayPending } from "./offline-queue";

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
    const result = overlayPending(
      [a, b],
      [
        { media: a.media, op: { kind: "save", patch: { progress: 5 } } },
        { media: b.media, op: { kind: "delete" } },
        { media: mediaFixture({ id: 3 }), op: { kind: "save", patch: { status: "planning" } } },
      ],
    );
    expect(result.map((e) => [e.mediaId, e.progress])).toEqual([
      [3, 0],
      [1, 5],
    ]);
  });
});
