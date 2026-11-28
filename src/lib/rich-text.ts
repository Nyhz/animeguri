/**
 * Convierte las descripciones de AniList en una estructura segura para pintar en React, sin
 * `dangerouslySetInnerHTML`. AniList mezcla HTML ligero (`<br>`, `<i>`, `<b>`), markdown
 * (`__negrita__`, `_cursiva_`, `[texto](url)`) y spoilers (`~!oculto!~`).
 */

export interface TextRun {
  text: string;
  bold: boolean;
  italic: boolean;
  spoiler: boolean;
}

/** Un párrafo es una lista de líneas; cada línea, una lista de fragmentos con estilo. */
export type Paragraph = TextRun[][];

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n =
        code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

// Marcadores reconocidos dentro de una línea.
const TOKEN =
  /(~!|!~|<\/?(?:i|em)>|<\/?(?:b|strong)>|__|\[([^\]]+)\]\([^)]*\)|<[^>]+>|(?<![\p{L}\p{N}])_(?=\S)|(?<=\S)_(?![\p{L}\p{N}]))/giu;

function parseLine(line: string, state: { bold: boolean; italic: boolean; spoiler: boolean }) {
  const runs: TextRun[] = [];
  const push = (text: string) => {
    if (!text) return;
    const decoded = decodeEntities(text);
    const last = runs.at(-1);
    if (
      last &&
      last.bold === state.bold &&
      last.italic === state.italic &&
      last.spoiler === state.spoiler
    ) {
      last.text += decoded;
    } else {
      runs.push({ text: decoded, ...state });
    }
  };

  let index = 0;
  for (const match of line.matchAll(TOKEN)) {
    push(line.slice(index, match.index));
    index = match.index + match[0].length;
    const token = match[0].toLowerCase();

    if (token === "~!") state.spoiler = true;
    else if (token === "!~") state.spoiler = false;
    else if (token === "__") state.bold = !state.bold;
    else if (token === "_") state.italic = !state.italic;
    else if (token === "<i>" || token === "<em>") state.italic = true;
    else if (token === "</i>" || token === "</em>") state.italic = false;
    else if (token === "<b>" || token === "<strong>") state.bold = true;
    else if (token === "</b>" || token === "</strong>") state.bold = false;
    else if (match[2] !== undefined) push(match[2]); // enlace markdown → solo el texto
    // Cualquier otra etiqueta HTML se descarta.
  }
  push(line.slice(index));
  return runs;
}

export function parseRichText(source: string | null | undefined): Paragraph[] {
  if (!source) return [];
  const normalized = source.replace(/\r\n?/g, "\n").replace(/<br\s*\/?>/gi, "\n");

  // El estado (negrita, spoiler…) puede cruzar saltos de línea: un spoiler suele ocupar varias.
  const state = { bold: false, italic: false, spoiler: false };
  const paragraphs: Paragraph[] = [];

  for (const block of normalized.split(/\n\s*\n+/)) {
    const lines = block
      .split("\n")
      .map((line) => parseLine(line.trim(), state))
      .filter((runs) => runs.some((r) => r.text.trim()));
    if (lines.length) paragraphs.push(lines);
  }
  return paragraphs;
}
