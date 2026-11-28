import { describe, expect, it } from "vitest";
import { verticalTitle } from "./vertical-title";

describe("verticalTitle", () => {
  it("acepta títulos cortos sin espacios", () => {
    expect(verticalTitle("葬送のフリーレン")).toBe("葬送のフリーレン");
  });

  it("descarta títulos largos, con espacios o vacíos", () => {
    expect(verticalTitle("葬送のフリーレン 第3期")).toBeNull();
    expect(verticalTitle("ダンジョン飯ダンジョン飯ダンジョン飯")).toBeNull();
    expect(verticalTitle(null)).toBeNull();
  });
});
