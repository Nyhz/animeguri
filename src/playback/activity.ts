import type { LibraryEntry } from "@/domain/library";

/** Lo mínimo de "Viendo ahora" que necesita la actividad de Discord. */
export interface ActivitySource {
  entry: LibraryEntry;
  episode: number | null;
  positionMs: number | null;
  durationMs: number | null;
  playing: boolean | null;
  since: number;
}

/** Actividad de Discord para lo que se está viendo. */
export function toActivity(now: ActivitySource, at = Date.now()) {
  const media = now.entry.media;
  const total = media.episodes;
  const episode =
    now.episode === null
      ? "Viendo"
      : total
        ? `Episodio ${now.episode} de ${total}`
        : `Episodio ${now.episode}`;
  const paused = now.playing === false;
  const timestamps = paused
    ? undefined
    : now.positionMs !== null && now.durationMs
      ? { start: at - now.positionMs, end: at - now.positionMs + now.durationMs }
      : { start: now.since };
  return {
    type: 3, // "Viendo"
    details: media.title.display.slice(0, 128).padEnd(2, " "),
    state: paused ? `${episode} (en pausa)` : episode,
    ...(timestamps ? { timestamps } : {}),
    assets: {
      ...(media.cover.url
        ? { large_image: media.cover.url, large_text: media.title.display.slice(0, 128) }
        : {}),
      small_image: "animeguri",
      small_text: "Animeguri",
    },
    buttons: [{ label: "Ver en AniList", url: `https://anilist.co/anime/${media.id}` }],
  };
}

/** Actividad para algo que no está en tu lista: el título y episodio que da el reproductor. */
export function toUnknownActivity(
  unknown: {
    title: string;
    episode: number | null;
    positionMs?: number | null;
    durationMs?: number | null;
    playing?: boolean | null;
  },
  since: number,
  at = Date.now(),
) {
  const episode = unknown.episode === null ? "Viendo" : `Episodio ${unknown.episode}`;
  const paused = unknown.playing === false;
  const timestamps = paused
    ? undefined
    : unknown.positionMs != null && unknown.durationMs
      ? { start: at - unknown.positionMs, end: at - unknown.positionMs + unknown.durationMs }
      : { start: since };
  return {
    type: 3,
    details: unknown.title.slice(0, 128).padEnd(2, " "),
    state: paused ? `${episode} (en pausa)` : episode,
    ...(timestamps ? { timestamps } : {}),
    assets: { large_image: "animeguri", large_text: "Animeguri" },
  };
}
