import type { PlaybackSnapshot, StremioVideo } from "../types";

/*
 * ¿Lo último que el addon vio pedir a Stremio es lo que suena ahora? El addon solo sabe cuándo
 * empezó un vídeo; que siga sonando lo dicen los controles multimedia. Se atan por el título que
 * publica Stremio: mientras no cambie, sigue siendo ese vídeo, aunque desaparezca unos segundos
 * al recargar. Si cambia y Stremio no ha pedido nada nuevo, se ha puesto otra cosa de la que el
 * addon no sabe nada (un enlace suelto, por ejemplo) y lo que dijo ya no vale.
 */

/** Durante este rato tras empezar, el título aún puede cambiar (Stremio lo fija al cargar). */
const SETTLE_MS = 20_000;
/** Con el título cambiado, cuánto se espera a que llegue la petición del vídeo nuevo. */
const WAIT_MS = 30_000;

export interface StremioBinding {
  video: StremioVideo;
  /** Título que publicaba Stremio para este vídeo. */
  title: string | null;
  /** Desde cuándo publica otro título sin haber pedido nada nuevo. */
  strayedAt: number | null;
}

export type BoundState =
  /** El vídeo del addon es el que suena. */
  | "current"
  /** El título ha cambiado: probablemente llega un vídeo nuevo. Se espera. */
  | "wait"
  /** El addon no sabe qué suena (apagado, sin peticiones, o suena otra cosa). */
  | "none";

/** La sesión de Stremio en los controles multimedia (la que suena, si hay varias). */
export function stremioSignal(snapshot: PlaybackSnapshot) {
  const sessions = snapshot.mediaSessions.items.filter((s) => /stremio/i.test(s.app));
  return sessions.find((s) => s.playing) ?? sessions[0] ?? null;
}

export function bindStremio(
  prev: StremioBinding | null,
  video: StremioVideo | null,
  /** Título que publica Stremio ahora, o `null` si no suena nada en Stremio. */
  title: string | null,
  at: number,
): { binding: StremioBinding | null; state: BoundState } {
  if (!video) return { binding: null, state: "none" };
  const same = prev !== null && prev.video.id === video.id && prev.video.at === video.at;
  const binding: StremioBinding = same ? prev : { video, title: null, strayedAt: null };
  if (title === null) return { binding, state: "none" };

  if (binding.title === null || binding.title === title || at <= video.at + SETTLE_MS) {
    return { binding: { video, title, strayedAt: null }, state: "current" };
  }
  const strayedAt = binding.strayedAt ?? at;
  return {
    binding: { ...binding, strayedAt },
    state: at - strayedAt < WAIT_MS ? "wait" : "none",
  };
}
