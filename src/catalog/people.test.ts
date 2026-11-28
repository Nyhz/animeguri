import { describe, expect, it } from "vitest";
import { realImage } from "./people";

describe("realImage", () => {
  it("descarta la imagen genérica de AniList", () => {
    expect(realImage("https://s4.anilist.co/file/anilistcdn/staff/large/default.jpg")).toBeNull();
    expect(realImage(null)).toBeNull();
    expect(realImage("https://s4.anilist.co/file/anilistcdn/staff/large/n95991-x.png")).toContain(
      "n95991",
    );
  });
});
