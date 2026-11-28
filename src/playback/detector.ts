import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { queryClient } from "@/app/query-client";
import type { LibraryEntry } from "@/domain/library";
import { changeProgress } from "@/library/actions";
import { getSession, libraryKey } from "@/library/session";
import { canReadPlayback, playbackSettings, readPlayback } from "./client";
import { detect, isFinished, type PlaybackSource, watchedEnough } from "./detect";
import type { PlaybackSnapshot } from "./types";

/*
 * "Viendo ahora": cada pocos segundos lee lo que se reproduce, lo empareja con tu lista y, si lo
 * reconoce, lo muestra. Al terminar un episodio (posición ≥ 85 %, o al pasar al siguiente) lo
 * marca como visto si está activado "Marcar al terminar". "Terminar" es llegar al 85 % o a los
 * últimos 4 minutos (ending y avance), o empezar el siguiente episodio aunque se haya salido al
 * menú entre medias.
 */

export type { PlaybackSource };

export interface NowPlaying {
  entry: LibraryEntry;
  episode: number | null;
  source: PlaybackSource;
  app: string;
  rawTitle: string;
  positionMs: number | null;
  durationMs: number | null;
  playing: boolean | null;
  /** Desde cuándo se está viendo este episodio (ms epoch). Para Discord. */
  since: number;
  /**
   * Tiempo reproduciéndose de verdad: solo cuenta mientras no está en pausa y como mucho dos
   * lecturas por intervalo (si el Mac duerme, el hueco no suma). Es lo que decide "visto" cuando
   * la fuente no da posición.
   */
  watchedMs: number;
  /** Cuándo se leyó por última vez (ms epoch). */
  seenAt: number;
}

import type { UnknownPlaying } from "./detect";

export type { UnknownPlaying };

interface State {
  now: NowPlaying | null;
  unknown: UnknownPlaying | null;
}

const POLL_MS = 5000;
/** Sin posición, se da un episodio por visto si se ha reproducido al menos este tiempo. */
const MIN_WATCH_MS = 15 * 60_000;
/** Cuánto se recuerda el último episodio de cada anime para marcarlo al poner el siguiente. */
const RECENT_MS = 60 * 60_000;

/** Último episodio visto de cada anime, aunque ya no se esté reproduciendo. */
const recent = new Map<number, { now: NowPlaying; at: number }>();

let state: State = { now: null, unknown: null };
const listeners = new Set<() => void>();
let pending: { key: string; hits: number } | null = null;
let misses = 0;
const marked = new Set<string>();

const stateListeners = new Set<
  (state: { now: NowPlaying | null; unknown: UnknownPlaying | null }) => void
>();

function setState(next: State) {
  const changed = next.now !== state.now || next.unknown !== state.unknown;
  state = next;
  for (const l of listeners) l();
  if (changed) for (const l of stateListeners) l(next);
}

/** Avisa cada vez que cambia lo que se está viendo, esté o no en la lista (para Discord). */
export function subscribeNowPlaying(
  listener: (state: { now: NowPlaying | null; unknown: UnknownPlaying | null }) => void,
): () => void {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export function useNowPlaying(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export function getNowPlaying(): NowPlaying | null {
  return state.now;
}

/** Lista del usuario cargada (vacía sin sesión). */
export function libraryEntries(): LibraryEntry[] {
  const session = getSession();
  if (session.status !== "signed-in") return [];
  return queryClient.getQueryData<LibraryEntry[]>(libraryKey(session.viewer.id)) ?? [];
}

/** Marca el episodio como visto si toca (una vez por anime y episodio). */
function maybeMark(now: NowPlaying, reason: "progress" | "next" | "ended") {
  if (!playbackSettings.get().autoMark || now.episode === null) return;
  const key = `${now.entry.mediaId}:${now.episode}`;
  if (marked.has(key)) return;
  const current = libraryEntries().find((e) => e.mediaId === now.entry.mediaId) ?? now.entry;
  if (current.progress >= now.episode) {
    marked.add(key);
    return;
  }
  marked.add(key);
  changeProgress(current.media, now.episode - current.progress, current);
  if (reason !== "progress") {
    toast.message(
      `Episodio ${now.episode} de ${now.entry.media.title.display} marcado como visto`,
      {
        id: `progress-${now.entry.mediaId}`,
        description: reason === "next" ? "Has pasado al siguiente." : "Lo has terminado de ver.",
      },
    );
  }
}

async function tick() {
  if (!playbackSettings.get().detect) {
    if (state.now || state.unknown) setState({ now: null, unknown: null });
    return;
  }
  let snapshot: PlaybackSnapshot | null;
  try {
    snapshot = await readPlayback();
  } catch {
    return;
  }
  if (!snapshot) return;

  const { best, unknown } = detect(snapshot, libraryEntries());
  const previous = state.now;

  if (!best) {
    // Dos lecturas seguidas sin nada: se da por terminado.
    misses++;
    if (previous && misses >= 2) {
      const watched = previous.watchedMs;
      const known = previous.positionMs !== null && previous.durationMs !== null;
      if (
        (known && isFinished(previous.positionMs, previous.durationMs)) ||
        (!known && watched >= MIN_WATCH_MS)
      )
        maybeMark(previous, "ended");
      setState({ now: null, unknown });
    } else if (!previous) {
      setState({ now: null, unknown });
    }
    return;
  }
  misses = 0;

  const { match, candidate } = best;
  const key = `${match.entry.mediaId}:${match.episode ?? "?"}`;
  // Para no parpadear, hace falta verlo dos veces seguidas antes de mostrarlo.
  if (!previous || `${previous.entry.mediaId}:${previous.episode ?? "?"}` !== key) {
    if (pending?.key === key) pending.hits++;
    else pending = { key, hits: 1 };
    if (pending.hits < 2) return;
    // Pasar al siguiente episodio del mismo anime (aunque se saliera al menú entre medias): el
    // anterior se da por visto si se vio al menos la mitad.
    const last = recent.get(match.entry.mediaId);
    if (
      last &&
      Date.now() - last.at < RECENT_MS &&
      match.episode !== null &&
      last.now.episode !== null &&
      match.episode > last.now.episode &&
      watchedEnough(last.now.positionMs, last.now.durationMs, last.now.watchedMs)
    ) {
      maybeMark(last.now, "next");
    }
  }
  pending = null;

  const same = previous !== null && `${previous.entry.mediaId}:${previous.episode ?? "?"}` === key;
  const at = Date.now();
  const elapsed = same ? Math.min(Math.max(0, at - previous.seenAt), 2 * POLL_MS) : 0;
  const next: NowPlaying = {
    entry: match.entry,
    episode: match.episode,
    source: candidate.source,
    app: candidate.signal.app,
    rawTitle: candidate.text,
    positionMs: candidate.signal.positionMs,
    durationMs: candidate.signal.durationMs,
    playing: candidate.signal.playing,
    since: same ? previous.since : at,
    watchedMs: (same ? previous.watchedMs : 0) + (candidate.signal.playing === false ? 0 : elapsed),
    seenAt: at,
  };
  setState({ now: next, unknown: null });
  recent.set(next.entry.mediaId, { now: next, at: Date.now() });

  if (isFinished(next.positionMs, next.durationMs)) maybeMark(next, "progress");
}

/** Arranca la detección (en la app de escritorio, o simulada en modo demo). */
export function startPlaybackDetection(): () => void {
  if (!canReadPlayback) return () => undefined;
  void tick();
  const timer = setInterval(() => void tick(), POLL_MS);
  return () => clearInterval(timer);
}

/** Marca a mano el episodio que se está viendo (botón "Visto"). */
export function markNowPlaying(): void {
  const now = state.now;
  if (!now || now.episode === null) return;
  const current = libraryEntries().find((e) => e.mediaId === now.entry.mediaId) ?? now.entry;
  marked.add(`${now.entry.mediaId}:${now.episode}`);
  if (current.progress < now.episode)
    changeProgress(current.media, now.episode - current.progress, current);
}
