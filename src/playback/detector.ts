import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { queryClient } from "@/app/query-client";
import type { LibraryEntry } from "@/domain/library";
import { createLocalStore } from "@/lib/local-store";
import { changeProgress } from "@/library/actions";
import { getSession, libraryKey } from "@/library/session";
import { canReadPlayback, playbackSettings, readPlayback } from "./client";
import { detect, type PlaybackSource, type UnknownPlaying } from "./detect";
import type { PlaybackSnapshot } from "./types";
import {
  createTracker,
  type Effect,
  EMPTY_LOG,
  type EndReason,
  isWatchLog,
  POLL_MS,
  type Session,
  settleByHand,
  shown,
  step,
  stop,
  toLog,
  type WatchLog,
} from "./watch";

/*
 * "Viendo ahora": cada pocos segundos lee lo que se reproduce, lo empareja con tu lista y, si lo
 * reconoce, lo muestra. Cuándo un episodio cuenta como visto lo decide el motor de `watch.ts`
 * (nunca mientras se está viendo); aquí solo se le dan las lecturas y se aplica lo que decide,
 * si está activado "Marcar al terminar".
 */

export type { PlaybackSource, UnknownPlaying };

/** Lo que se está viendo (la sesión del motor). */
export type NowPlaying = Session;

interface State {
  now: NowPlaying | null;
  unknown: UnknownPlaying | null;
}

/** Lo acumulado de cada episodio a medias: sobrevive a cerrar la app. */
const watchLog = createLocalStore<WatchLog>("animeguri:watch-log", EMPTY_LOG, isWatchLog);
let tracker = createTracker(watchLog.get());
let savedLog = JSON.stringify(watchLog.get());

function persist() {
  const log = toLog(tracker);
  const json = JSON.stringify(log);
  if (json === savedLog) return;
  savedLog = json;
  watchLog.set(log);
}

let state: State = { now: null, unknown: null };
const listeners = new Set<() => void>();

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

const REASON: Record<EndReason, string> = {
  closed: "Lo has terminado de ver.",
  next: "Has pasado al siguiente.",
  ended: "Ha llegado al final.",
  "last-time": "Lo terminaste la última vez.",
};

/** Marca un episodio a mano (botón "Visto", o al responder que sí a la pregunta). */
function markEpisode(mediaId: number, episode: number, fallback: LibraryEntry | null) {
  tracker = settleByHand(tracker, mediaId, episode);
  persist();
  const current = libraryEntries().find((e) => e.mediaId === mediaId) ?? fallback;
  if (current && current.progress < episode)
    changeProgress(current.media, episode - current.progress, current);
}

/** Aplica lo que decide el motor: marcar el episodio, o preguntar si no está claro. */
function apply(effect: Effect) {
  if (!playbackSettings.get().autoMark) return;
  const { mediaId, episode } = effect;
  const current = libraryEntries().find((e) => e.mediaId === mediaId) ?? effect.entry;
  if (!current || current.progress >= episode) return;
  const { media } = current;

  if (effect.kind === "ask") {
    toast(`¿Has visto el episodio ${episode} de ${media.title.display}?`, {
      id: `ask-${mediaId}`,
      description: "Llegó casi al final, pero la app apenas lo vio reproducirse.",
      duration: Number.POSITIVE_INFINITY,
      closeButton: true,
      action: { label: "Sí, marcar", onClick: () => markEpisode(mediaId, episode, current) },
    });
    return;
  }
  changeProgress(media, episode - current.progress, current);
  // Terminar la serie tiene su propio panel (con deshacer): no lleva aviso.
  const completes =
    media.episodes !== null && episode >= media.episodes && current.status !== "completed";
  if (completes) return;
  toast.message(`Episodio ${episode} de ${media.title.display} marcado como visto`, {
    id: `progress-${mediaId}`,
    description: REASON[effect.reason],
  });
}

async function tick() {
  if (!playbackSettings.get().detect) {
    tracker = stop(tracker);
    persist();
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

  const entries = libraryEntries();
  const { best, unknown } = detect(snapshot, entries);
  // Si los controles multimedia fallan, no ver nada no significa que se haya cerrado.
  const smtc = snapshot.mediaSessions;
  const readable = !(tracker.session?.source === "smtc" && smtc.available && smtc.note !== null);
  const result = step(tracker, {
    observed: best
      ? {
          entry: best.match.entry,
          episode: best.match.episode,
          source: best.candidate.source,
          app: best.candidate.signal.app,
          rawTitle: best.candidate.text,
          positionMs: best.candidate.signal.positionMs,
          durationMs: best.candidate.signal.durationMs,
          playing: best.candidate.signal.playing,
        }
      : null,
    at: Date.now(),
    ready: entries.length > 0,
    readable,
  });
  tracker = result.tracker;
  persist();
  for (const effect of result.effects) apply(effect);

  const now = shown(tracker);
  // Si se retoma un episodio por el que se había preguntado, la pregunta sobra.
  if (now && now.key !== state.now?.key) toast.dismiss(`ask-${now.entry.mediaId}`);
  const nextUnknown = now ? null : unknown;
  if (now || nextUnknown || state.now || state.unknown) setState({ now, unknown: nextUnknown });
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
  markEpisode(now.entry.mediaId, now.episode, now.entry);
}
