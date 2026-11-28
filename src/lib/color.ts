/**
 * Utilidades para usar `coverImage.color` como acento sin perder legibilidad: muchas portadas
 * tienen colores muy oscuros que no se leerían sobre el fondo de la app.
 */

export const INK = "#13101f";
const WHITE = { r: 255, g: 255, b: 255 };

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseHex(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

function luminance({ r, g, b }: Rgb): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a: string, b: string): number {
  const ca = parseHex(a);
  const cb = parseHex(b);
  if (!ca || !cb) return 1;
  const [hi, lo] = [luminance(ca), luminance(cb)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}

/**
 * Devuelve el color aclarado lo justo para tener contraste ≥ `minRatio` sobre `background`.
 * Si no es un color válido, devuelve `null` (y se usa el acento por defecto).
 */
export function readableAccent(
  color: string | null | undefined,
  background = INK,
  minRatio = 4.5,
): string | null {
  const rgb = color ? parseHex(color) : null;
  if (!rgb) return null;
  for (let t = 0; t <= 1; t += 0.05) {
    const candidate = toHex(mix(rgb, WHITE, t));
    if (contrastRatio(candidate, background) >= minRatio) return candidate;
  }
  return "#ffffff";
}
