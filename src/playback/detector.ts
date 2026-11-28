import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { queryClient } from "@/app/query-client";
import type { LibraryEntry } from "@/domain/library";
import { changeProgress } from "@/library/actions";
import { getSession, libraryKey } from "@/library/session";
import { canReadPlayback, playbackSettings, readPlayback } from "./client";
import { detect, type PlaybackSource } from "./detect";
import type { PlaybackSnapshot } from "./types";

/*
 * "Viendo ahora": cada pocos segundos lee lo que se reproduce, lo empareja con tu lista y, si lo
 * reconoce, lo muestra. Al terminar un episodio (posición ≥ 85 %, o al pasar al siguiente) lo
 * marca como visto si está activado "Marcar al terminar".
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
  /** Desde cuándo se está viendo este episodio (ms epoch). */
  since: number;
}

import type { UnknownPlaying } from "./detect";

export type { UnknownPlaying };

interface State {
  now: NowPlaying | null;
  unknown: UnknownPlaying | null;
}

const POLL_MS = 5000;
const FINISHED_RATIO = 0.85;
/** Sin posición, se da un episodio por visto si se ha reproducido al menos este tiempo. */
const MIN_WATCH_MS = 15 * 60_000;

let state: State = { now: null, unknown: null };
const listeners = new Set<() => void>();
let pending: { key: string; hits: number } | null = null;
let misses = 0;
const marked = new Set<string>();

const nowListeners = new Set<(now: NowPlaying | null) => void>();

function setState(next: State) {
  const changed = next.now !== state.now;
  state = next;
  for (const l of listeners) l();
  if (changed) for (const l of nowListeners) l(next.now);
}

/** Avisa cada vez que cambia lo que se está viendo (para Discord). */
export function subscribeNowPlaying(listener: (now: NowPlaying | null) => void): () => void {
  nowListeners.add(listener);
  return () => nowListeners.delete(listener);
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

function libraryEntries(): LibraryEntry[] {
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
      const watched = Date.now() - previous.since;
      const ratio =
        previous.positionMs && previous.durationMs
          ? previous.positionMs / previous.durationMs
          : null;
      if (
        (ratio !== null && ratio >= FINISHED_RATIO) ||
        (ratio === null && watched >= MIN_WATCH_MS)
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
    // Cambio de episodio del mismo anime: el anterior se da por visto.
    if (
      previous &&
      previous.entry.mediaId === match.entry.mediaId &&
      match.episode !== null &&
      previous.episode !== null &&
      match.episode > previous.episode
    ) {
      maybeMark(previous, "next");
    }
  }
  pending = null;

  const next: NowPlaying = {
    entry: match.entry,
    episode: match.episode,
    source: candidate.source,
    app: candidate.signal.app,
    rawTitle: candidate.text,
    positionMs: candidate.signal.positionMs,
    durationMs: candidate.signal.durationMs,
    playing: candidate.signal.playing,
    since:
      previous && `${previous.entry.mediaId}:${previous.episode ?? "?"}` === key
        ? previous.since
        : Date.now(),
  };
  setState({ now: next, unknown: null });

  if (next.positionMs && next.durationMs && next.positionMs / next.durationMs >= FINISHED_RATIO)
    maybeMark(next, "progress");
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
