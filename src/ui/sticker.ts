/*
 * Lenguaje "pegatina" de la ficha (etiquetas, episodios, datos): color sólido, contorno de papel,
 * sombra dura y un poco ladeada; al pasar el ratón se endereza con un rebote. La inclinación va
 * en la variable `--tilt` (en `style`) para que el hover pueda anularla con una clase.
 */

/** Contorno de papel y sombra dura. El grosor del borde lo pone cada uso. */
export const STICKER = "border-paper shadow-[3px_4px_0_var(--color-ink-deep)]";

/** Inclinación con `--tilt` y enderezarse al pasar el ratón. */
export const STICKER_TILT =
  "rotate-[var(--tilt)] transition-[rotate,translate,scale,box-shadow] duration-200 ease-[cubic-bezier(.3,1.6,.5,1)] hover:rotate-0 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[4px_6px_0_var(--color-ink-deep)] motion-reduce:transition-none";

const TILTS = [-3, 2, -1.5, 2.5, -2, 1.5, -2.5, 1, -1, 3];

/** Inclinación fija para la posición `i` (siempre la misma, no aleatoria entre renders). */
export function stickerTilt(i: number, scale = 1): string {
  return `${(TILTS[i % TILTS.length] ?? 0) * scale}deg`;
}

/** Colores de pegatina: los de la app (sakura, estados) más dos de apoyo. Texto en tinta encima. */
const STICKER_COLORS = [
  "#ff9ec4",
  "#8fb4ff",
  "#5fe0a8",
  "#ffc65c",
  "#c3a1ff",
  "#ff8a7a",
  "#5fd4e0",
  "#c8e66b",
] as const;

/** Color estable para un texto (la misma etiqueta tiene el mismo color en todos los anime). */
export function stickerColor(key: string): string {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) | 0;
  return STICKER_COLORS[Math.abs(hash) % STICKER_COLORS.length] ?? STICKER_COLORS[0];
}
