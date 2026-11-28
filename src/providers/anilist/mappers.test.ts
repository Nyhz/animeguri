import { describe, expect, it } from "vitest";
import { LIST_STATUSES } from "@/domain/status";
import { fromAniListStatus, toAniListStatus, toSaveVariables, toScoreFormat } from "./mappers";

describe("estados de AniList", () => {
  it("ida y vuelta para los 5 estados", () => {
    for (const status of LIST_STATUSES) {
      expect(fromAniListStatus(toAniListStatus(status))).toEqual({ status, rewatching: false });
    }
  });

  it("re-ver es REPEATING solo sobre watching", () => {
    expect(toAniListStatus("watching", true)).toBe("REPEATING");
    expect(toAniListStatus("completed", true)).toBe("COMPLETED");
    expect(fromAniListStatus("REPEATING")).toEqual({ status: "watching", rewatching: true });
  });
});

describe("toSaveVariables", () => {
  it("solo envía los campos del patch", () => {
    const vars = toSaveVariables(1, { progress: 3 });
    expect(JSON.parse(JSON.stringify(vars))).toEqual({ mediaId: 1, progress: 3 });
  });

  it("envía la nota en escala 100 y el estado de AniList", () => {
    expect(toSaveVariables(1, { status: "on_hold", score: 85 })).toMatchObject({
      status: "PAUSED",
      scoreRaw: 85,
    });
  });

  it("borrar una fecha envía una fecha vacía", () => {
    expect(toSaveVariables(1, { completedAt: null }).completedAt).toEqual({
      year: null,
      month: null,
      day: null,
    });
  });
});

describe("toScoreFormat", () => {
  it("usa POINT_10 si AniList no da un formato conocido", () => {
    expect(toScoreFormat("POINT_5")).toBe("POINT_5");
    expect(toScoreFormat(null)).toBe("POINT_10");
    expect(toScoreFormat("RARO")).toBe("POINT_10");
  });
});
