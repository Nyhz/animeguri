import type { LibraryEntry } from "@/domain/library";
import { matchToLibrary } from "./match";
import { parseEpisodeTitle } from "./parse";
import type { PlaybackSignal, PlaybackSnapshot } from "./types";

/** Parte pura de la detección (sin estado ni efectos), para poder probarla. */

const PLAYER_APPS = /stremio|vlc|mpv|mpc-hc|mpc-be|potplayer|kodi|jellyfin|plex/i;

/** Apps que son reproductores (en los controles multimedia, el navegador sale como "Brave", "Chrome"…). */
export function isPlayerApp(app: string): boolean {
  return PLAYER_APPS.test(app);
}

export type PlaybackSource = "smtc" | "vlc" | "window" | "stremio";

/** Algo que suena pero no está en tu lista: se ofrece buscarlo (y se muestra igual en Discord). */
export interface UnknownPlaying {
  title: string;
  episode: number | null;
  season?: number | null;
  positionMs?: number | null;
  durationMs?: number | null;
  playing?: boolean | null;
}

interface Candidate {
  signal: PlaybackSignal;
  source: PlaybackSource;
  text: string;
}

/** Textos a probar, de la fuente más fiable a la menos. */
function candidates(snapshot: PlaybackSnapshot): Candidate[] {
  const out: Candidate[] = [];
  const add = (signal: PlaybackSignal, source: PlaybackSource) => {
    out.push({ signal, source, text: signal.title });
    if (signal.subtitle) {
      out.push({ signal, source, text: signal.subtitle });
      out.push({ signal, source, text: `${signal.subtitle} - ${signal.title}` });
    }
  };
  // Primero lo que está sonando de verdad.
  const sessions = [...snapshot.mediaSessions.items].sort(
    (a, b) => Number(b.playing) - Number(a.playing),
  );
  for (const s of sessions) add(s, "smtc");
  for (const s of snapshot.vlc.items) add(s, "vlc");
  for (const s of snapshot.windows.items) add(s, "window");
  for (const s of snapshot.stremioServer.items) add(s, "stremio");
  return out.filter((c) => c.text.trim());
}

export function detect(snapshot: PlaybackSnapshot, entries: readonly LibraryEntry[]) {
  let best: { match: ReturnType<typeof matchToLibrary>; candidate: Candidate } | null = null;
  let unknown: UnknownPlaying | null = null;
  for (const candidate of candidates(snapshot)) {
    const parsed = parseEpisodeTitle(candidate.text);
    if (!parsed) continue;
    const match = matchToLibrary(parsed, entries);
    // A igual parecido, gana la lectura que trae número de episodio.
    const rank = (m: NonNullable<typeof match>) => m.score + (m.episode !== null ? 0.01 : 0);
    if (match && (!best?.match || rank(match) > rank(best.match))) best = { match, candidate };
    // Algo con pinta de episodio que no está en la lista: solo si viene de un reproductor (no de
    // un vídeo cualquiera del navegador, como YouTube).
    if (
      !match &&
      !unknown &&
      parsed.episode !== null &&
      candidate.source !== "window" &&
      isPlayerApp(candidate.signal.app)
    ) {
      unknown = {
        title: parsed.title,
        episode: parsed.episode,
        season: parsed.season,
        positionMs: candidate.signal.positionMs,
        durationMs: candidate.signal.durationMs,
        playing: candidate.signal.playing,
      };
    }
  }
  return { best: best?.match ? { match: best.match, candidate: best.candidate } : null, unknown };
}

/** Duración mínima para aplicar la regla de "quedan pocos minutos" (no a cortos ni OVAs breves). */
const MIN_EPISODE_MS = 15 * 60_000;
/** Lo que suelen durar el ending y el avance: si queda esto o menos, el episodio está visto. */
const CREDITS_MS = 4 * 60_000;
const FINISHED_RATIO = 0.85;

/** ¿Se puede dar el episodio por visto en esta posición? */
export function isFinished(positionMs: number | null, durationMs: number | null): boolean {
  if (positionMs === null || !durationMs) return false;
  if (positionMs / durationMs >= FINISHED_RATIO) return true;
  return durationMs >= MIN_EPISODE_MS && durationMs - positionMs <= CREDITS_MS;
}

/** Se vio lo bastante como para contarlo si luego se pasa al siguiente (no se abrió por error). */
export function watchedEnough(
  positionMs: number | null,
  durationMs: number | null,
  watchedMs: number,
): boolean {
  if (positionMs !== null && durationMs) return positionMs / durationMs >= 0.5;
  return watchedMs >= 10 * 60_000;
}
