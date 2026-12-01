import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { queryClient } from "@/app/query-client";
import type { LibraryEntry } from "@/domain/library";
import { createLocalStore } from "@/lib/local-store";
import { changeProgress } from "@/library/actions";
import { getSession, libraryKey } from "@/library/session";
import { canReadPlayback, playbackSettings, readPlayback } from "./client";
import { detect, type PlaybackSource, type UnknownPlaying } from "./detect";
import { lookupStremio, type StremioLookup } from "./stremio/lookup";
import { bindStremio, type StremioBinding, stremioSignal } from "./stremio/session";
import type { PlaybackSnapshot, StremioVideo } from "./types";
import {
  createTracker,
  type Effect,
  EMPTY_LOG,
  type EndReason,
  isWatchLog,
  type Observed,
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
 * "Viendo ahora": cada pocos segundos lee lo que se reproduce, averigua qué anime y episodio es y,
 * si está en tu lista, lo muestra. Cuándo un episodio cuenta como visto lo decide el motor de
 * `watch.ts` (nunca mientras se está viendo); aquí solo se le dan las lecturas y se aplica lo que
 * decide, si está activado "Marcar al terminar".
 *
 * Qué se está viendo sale de dos sitios. Con Stremio y su addon instalado, de lo que Stremio dice
 * que reproduce (serie, temporada y episodio exactos, traducidos a AniList en `stremio/`). Si no,
 * del título que publica el reproductor, que se compara con los de tu lista (`detect.ts`).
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

  // Un número que la entrada no tiene es una identificación equivocada: no se toca nada.
  if (media.episodes !== null && episode > media.episodes) return;

  const ask = (title: string, description: string) =>
    toast(title, {
      id: `ask-${mediaId}`,
      description,
      duration: Number.POSITIVE_INFINITY,
      closeButton: true,
      action: { label: "Sí, marcar", onClick: () => markEpisode(mediaId, episode, current) },
    });
  if (effect.kind === "ask") {
    ask(
      `¿Has visto el episodio ${episode} de ${media.title.display}?`,
      "Llegó casi al final, pero la app apenas lo vio reproducirse.",
    );
    return;
  }
  // Saltarse episodios no se da por hecho: marcar hasta aquí marcaría también los de en medio.
  if (episode > current.progress + 1) {
    ask(
      `¿Marco ${media.title.display} hasta el episodio ${episode}?`,
      current.progress > 0
        ? `Ibas por el ${current.progress} y has visto el ${episode}: se marcarían también los de en medio.`
        : `Has visto el ${episode} sin tener marcados los anteriores: se marcarían también.`,
    );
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

/** A qué vídeo de Stremio está atado lo que suena (ver `stremio/session.ts`). */
let binding: StremioBinding | null = null;

/** Qué ha dicho el addon de Stremio en la última lectura, para el diagnóstico. */
export interface StremioTrace {
  video: StremioVideo;
  lookup: StremioLookup | { status: "wait" };
}
let trace: StremioTrace | null = null;
export function getStremioTrace(): StremioTrace | null {
  return trace;
}

interface Reading {
  observed: Observed | null;
  unknown: UnknownPlaying | null;
  /** No se sabe aún qué suena (se está preguntando): esta lectura no cuenta como "no suena nada". */
  hold: boolean;
}

/** Qué se está viendo según esta lectura: primero lo que dice Stremio, si no el título. */
function read(snapshot: PlaybackSnapshot, entries: LibraryEntry[], at: number): Reading {
  const signal = stremioSignal(snapshot);
  const bound = bindStremio(binding, snapshot.stremioVideo, signal?.title ?? null, at);
  binding = bound.binding;
  trace = null;

  if (signal && bound.binding && bound.state !== "none") {
    const { video } = bound.binding;
    if (bound.state === "wait") {
      trace = { video, lookup: { status: "wait" } };
      return { observed: null, unknown: null, hold: true };
    }
    const lookup = lookupStremio(video);
    trace = { video, lookup };
    // Sin la lista cargada no se puede decir si está en ella.
    if (lookup.status === "pending" || (lookup.status === "found" && entries.length === 0)) {
      return { observed: null, unknown: null, hold: true };
    }
    // Stremio dice que no es animación: el título no va a decir otra cosa.
    if (lookup.status === "not-anime") return { observed: null, unknown: null, hold: false };
    if (lookup.status === "found") {
      const { positionMs, durationMs, playing } = signal;
      const entry = entries.find((e) => e.mediaId === lookup.media.id);
      if (entry) {
        const observed: Observed = {
          entry,
          episode: lookup.episode,
          source: "smtc",
          app: signal.app,
          rawTitle: signal.title,
          positionMs,
          durationMs,
          playing,
        };
        return { observed, unknown: null, hold: false };
      }
      const unknown: UnknownPlaying = {
        title: lookup.media.title.display,
        episode: lookup.episode,
        mediaId: lookup.media.id,
        positionMs,
        durationMs,
        playing,
      };
      return { observed: null, unknown, hold: false };
    }
    // No se ha podido traducir: se intenta por el título, como sin addon.
  }

  const { best, unknown } = detect(snapshot, entries);
  if (!best) return { observed: null, unknown, hold: false };
  const { entry } = best.match;
  return {
    observed: {
      entry,
      // Una película no lleva número: es su único episodio.
      episode: best.match.episode ?? (entry.media.episodes === 1 ? 1 : null),
      source: best.candidate.source,
      app: best.candidate.signal.app,
      rawTitle: best.candidate.text,
      positionMs: best.candidate.signal.positionMs,
      durationMs: best.candidate.signal.durationMs,
      playing: best.candidate.signal.playing,
    },
    unknown,
    hold: false,
  };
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
  const at = Date.now();
  const { observed, unknown, hold } = read(snapshot, entries, at);
  // Si los controles multimedia fallan, no ver nada no significa que se haya cerrado.
  const smtc = snapshot.mediaSessions;
  const blind = tracker.session?.source === "smtc" && smtc.available && smtc.note !== null;
  const result = step(tracker, {
    observed,
    at,
    ready: entries.length > 0,
    readable: !blind && !hold,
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
