import { describe, expect, it } from "vitest";
import { parseRichText, type TextRun } from "./rich-text";

const run = (text: string, extra: Partial<TextRun> = {}): TextRun => ({
  text,
  bold: false,
  italic: false,
  spoiler: false,
  ...extra,
});

describe("parseRichText", () => {
  it("vacío o nulo da una lista vacía", () => {
    expect(parseRichText(null)).toEqual([]);
    expect(parseRichText("   ")).toEqual([]);
  });

  it("separa párrafos por <br><br> y líneas por <br>", () => {
    expect(parseRichText("Uno<br>dos<br><br>Tres")).toEqual([
      [[run("Uno")], [run("dos")]],
      [[run("Tres")]],
    ]);
  });

  it("entiende <i>, <b> y decodifica entidades", () => {
    expect(parseRichText("<i>Sousou</i> &amp; <b>Frieren</b> &#039;x&#039;")).toEqual([
      [[run("Sousou", { italic: true }), run(" & "), run("Frieren", { bold: true }), run(" 'x'")]],
    ]);
  });

  it("entiende markdown de AniList: negrita, cursiva y enlaces", () => {
    expect(parseRichText("__Edad:__ 17 _aprox_ [Himmel](https://anilist.co/character/1)")).toEqual([
      [[run("Edad:", { bold: true }), run(" 17 "), run("aprox", { italic: true }), run(" Himmel")]],
    ]);
  });

  it("no confunde guiones bajos dentro de palabras con cursiva", () => {
    expect(parseRichText("snake_case_name")).toEqual([[[run("snake_case_name")]]]);
  });

  it("marca spoilers, también si cruzan líneas", () => {
    expect(parseRichText("Antes ~!muere<br>al final!~ después")).toEqual([
      [
        [run("Antes "), run("muere", { spoiler: true })],
        [run("al final", { spoiler: true }), run(" después")],
      ],
    ]);
  });

  it("descarta etiquetas desconocidas sin perder el texto", () => {
    expect(parseRichText('<span class="x">Hola</span> <script>mal</script>')).toEqual([
      [[run("Hola mal")]],
    ]);
  });
});
