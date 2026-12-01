import type { LibraryEntry } from "@/domain/library";
import type { PlaybackSource } from "./detect";

/*
 * Cuándo un episodio cuenta como visto. Motor puro (sin reloj, red ni almacenamiento) para poder
 * simular sesiones enteras en los tests; `detector.ts` le da las lecturas y aplica lo que decide.
 *
 * La regla: un episodio está visto si se ha reproducido al menos 10 minutos y se ha llegado al
 * 75 % del vídeo. Nunca se decide mientras se está viendo, solo cuando deja de verse:
 *
 * - al cerrar el reproductor (o salir al menú, o poner otra cosa),
 * - al empezar el siguiente episodio,
 * - o cuando el vídeo llega a su final y el reproductor se queda abierto.
 *
 * Lo visto se acumula por episodio aunque se vea en varias sentadas o se reinicie la app. Si se
 * llegó al tramo final pero la app apenas lo vio reproducirse (se abrió tarde, se retomó casi al
 * final), no marca: pregunta.
 */

export const POLL_MS = 5000;
/** Tiempo reproducido mínimo para dar un episodio por visto (o la mitad, si es más corto). */
export const MIN_WATCH_MS = 10 * 60_000;
/** Hasta dónde hay que haber llegado. */
export const REACHED_RATIO = 0.75;
/** Sin posición (título de ventana, torrents de Stremio) solo cuenta el tiempo reproducido. */
export const BLIND_WATCH_MS = 15 * 60_000;
/**
 * Cuánto tiene que llevar sin verse para darlo por cerrado. Cambiar de fuente o recargar el
 * vídeo lo hace desaparecer unos segundos, y eso no es cerrarlo.
 */
export const CLOSE_GRACE_MS = 20_000;
/** A esta distancia del final el vídeo ha terminado (redondeos de cada reproductor). */
export const END_SLACK_MS = 5000;
/** Si la fuente falla (no es que no suene nada), cuánto se espera antes de darlo por cerrado. */
export const BLIND_MAX_MS = 2 * 60_000;
/** Lo acumulado de un episodio a medias se olvida pasado este tiempo. */
export const RECORD_TTL_MS = 30 * 24 * 60 * 60_000;

/** Velocidad máxima a la que se considera reproducción normal (no un salto). */
const MAX_RATE = 2;
const JUMP_SLACK_MS = 3000;
/** Lecturas seguidas avanzando al ritmo del reloj para fiarse de la posición de la fuente. */
const FRESH_HITS = 3;

export type Verdict = "watched" | "unsure" | "no";

export interface Evidence {
  /** Tiempo reproduciéndose de verdad (sin pausas), sumando todas las sentadas. */
  watchedMs: number;
  /** Punto más avanzado al que se ha llegado reproduciendo (no de un salto). */
  furthestMs: number | null;
  durationMs: number | null;
}

/** ¿Está visto? `unsure`: llegó al tramo final pero la app apenas lo vio reproducirse. */
export function verdict(e: Evidence): Verdict {
  if (e.furthestMs === null || !e.durationMs) {
    return e.watchedMs >= BLIND_WATCH_MS ? "watched" : "no";
  }
  if (e.furthestMs / e.durationMs < REACHED_RATIO) return "no";
  return e.watchedMs >= Math.min(MIN_WATCH_MS, e.durationMs / 2) ? "watched" : "unsure";
}

/** El vídeo ha llegado a su final. */
export function atEnd(e: Evidence): boolean {
  if (e.furthestMs === null || !e.durationMs) return false;
  return e.furthestMs >= e.durationMs - END_SLACK_MS;
}

/** Lo acumulado de un episodio. Se guarda en disco: sobrevive a cerrar la app. */
export interface EpisodeRecord extends Evidence {
  mediaId: number;
  episode: number;
  updatedAt: number;
}

/** Lo que se reconoce en una lectura. */
export interface Observed {
  entry: LibraryEntry;
  episode: number | null;
  source: PlaybackSource;
  app: string;
  rawTitle: string;
  positionMs: number | null;
  durationMs: number | null;
  playing: boolean | null;
}

/** Lo que se está viendo. */
export interface Session {
  key: string;
  entry: LibraryEntry;
  episode: number | null;
  source: PlaybackSource;
  app: string;
  rawTitle: string;
  /**
   * Posición estimada. Es la de la fuente, salvo en las que solo la actualizan al pausar o saltar
   * (los navegadores): ahí se le suma lo reproducido desde entonces.
   */
  positionMs: number | null;
  durationMs: number | null;
  playing: boolean | null;
  /** Desde cuándo se está viendo este episodio (ms epoch). Para Discord. */
  since: number;
  /** Cuándo se leyó por última vez (ms epoch). */
  seenAt: number;
  /** Última posición tal como la dio la fuente, y lo reproducido desde que cambió. */
  rawMs: number | null;
  driftMs: number;
  /** La fuente da la posición al día (se ha visto avanzar lectura a lectura). */
  fresh: boolean;
  freshHits: number;
  /** Ya se decidió (marcado, preguntado o marcado a mano): no se vuelve a decidir al cerrar. */
  settled: boolean;
}

export interface Tracker {
  session: Session | null;
  /** Lecturas seguidas sin ver la sesión. */
  misses: number;
  /** Algo distinto de la sesión, pendiente de verse dos veces seguidas. */
  pending: { key: string; hits: number } | null;
  records: Record<string, EpisodeRecord>;
  /** Episodio que se estaba viendo cuando la app se cerró: se decide al volver a abrirla. */
  orphan: string | null;
  /** Lecturas válidas desde el arranque (para dar tiempo a reconocer lo que sigue sonando). */
  ticks: number;
}

export type EndReason = "closed" | "next" | "ended" | "last-time";

/** Lo que el motor decide; quien lo usa lo aplica (marcar, preguntar). */
export interface Effect {
  kind: "mark" | "ask";
  reason: EndReason;
  mediaId: number;
  episode: number;
  /** La entrada tal como se vio, por si la lista aún no está cargada. */
  entry: LibraryEntry | null;
}

/** Lo que se guarda en disco. */
export interface WatchLog {
  records: Record<string, EpisodeRecord>;
  /** El episodio abierto al guardar. */
  open: string | null;
}

export const EMPTY_LOG: WatchLog = { records: {}, open: null };

export function isWatchLog(v: unknown): v is WatchLog {
  const log = v as Partial<WatchLog> | null;
  if (!log || typeof log.records !== "object" || log.records === null) return false;
  if (log.open !== null && typeof log.open !== "string") return false;
  return Object.values(log.records).every(
    (r) =>
      typeof r?.mediaId === "number" &&
      typeof r.episode === "number" &&
      typeof r.watchedMs === "number" &&
      typeof r.updatedAt === "number" &&
      (r.furthestMs === null || typeof r.furthestMs === "number") &&
      (r.durationMs === null || typeof r.durationMs === "number"),
  );
}

export function createTracker(log: WatchLog = EMPTY_LOG): Tracker {
  return {
    session: null,
    misses: 0,
    pending: null,
    records: { ...log.records },
    orphan: log.open !== null && log.records[log.open] ? log.open : null,
    ticks: 0,
  };
}

export function toLog(tracker: Tracker): WatchLog {
  const { session } = tracker;
  const open = session && !session.settled && session.episode !== null ? session.key : null;
  return { records: tracker.records, open: open ?? tracker.orphan };
}

/** La sesión que se enseña ("Viendo ahora"): desaparece a las dos lecturas sin verla. */
export function shown(tracker: Tracker): Session | null {
  return tracker.session && tracker.misses < 2 ? tracker.session : null;
}

const keyOf = (mediaId: number, episode: number | null) => `${mediaId}:${episode ?? "?"}`;

/**
 * Clave de lo observado. Una lectura del mismo anime sin número de episodio (el título a veces
 * llega recortado) no es otro episodio: sigue siendo la sesión que había.
 */
function observedKey(session: Session | null, o: Observed): string {
  if (session && o.episode === null && session.entry.mediaId === o.entry.mediaId) {
    return session.key;
  }
  return keyOf(o.entry.mediaId, o.episode);
}

export interface StepInput {
  /** Lo reconocido en esta lectura, o `null` si no suena nada de la lista. */
  observed: Observed | null;
  at: number;
  /** La lista está cargada (hace falta para decidir sobre lo que quedó abierto al cerrar la app). */
  ready?: boolean;
  /** `false` si la fuente de la sesión ha fallado: no ver nada no significa que se haya cerrado. */
  readable?: boolean;
}

export interface StepResult {
  tracker: Tracker;
  effects: Effect[];
}

/** Avanza el motor con una lectura. No modifica el `tracker` recibido. */
export function step(prev: Tracker, input: StepInput): StepResult {
  const { observed, at, ready = true, readable = true } = input;
  const t: Tracker = { ...prev, records: { ...prev.records } };
  const effects: Effect[] = [];

  const key = observed ? observedKey(t.session, observed) : null;

  if (observed && key && t.session?.key === key) {
    t.session = advance(t, t.session, observed, at);
    t.misses = 0;
    t.pending = null;
    // El vídeo ha llegado al final con el reproductor abierto: no hace falta esperar a cerrarlo.
    const record = t.records[key];
    if (!t.session.settled && record && atEnd(record)) {
      effects.push(...settle(t, t.session, "ended"));
      t.session = { ...t.session, settled: true };
    }
  } else if (!observed && t.session && !readable && at - t.session.seenAt < BLIND_MAX_MS) {
    // La fuente ha fallado: no se sabe si sigue sonando. Se espera.
    return { tracker: t, effects };
  } else {
    if (t.session) t.misses++;
    // Algo distinto de lo que se estaba viendo: hace falta verlo dos veces seguidas.
    if (observed && key) {
      t.pending = t.pending?.key === key ? { key, hits: t.pending.hits + 1 } : { key, hits: 1 };
    } else t.pending = null;

    if (observed && key && t.pending && t.pending.hits >= 2) {
      if (t.session) {
        const next =
          t.session.entry.mediaId === observed.entry.mediaId &&
          t.session.episode !== null &&
          observed.episode !== null &&
          observed.episode > t.session.episode;
        effects.push(...settle(t, t.session, next ? "next" : "closed"));
      }
      t.session = start(observed, key, at);
      t.misses = 0;
      t.pending = null;
    } else if (t.session && t.misses >= 2 && at - t.session.seenAt >= CLOSE_GRACE_MS) {
      effects.push(...settle(t, t.session, "closed"));
      t.session = null;
      t.misses = 0;
    }
  }

  // Lo que quedó abierto al cerrar la app: si no es lo que sigue sonando, se decide ahora.
  if (ready) {
    t.ticks++;
    if (t.orphan) {
      if (t.session?.key === t.orphan) t.orphan = null;
      else if (t.ticks >= 3 && t.pending?.key !== t.orphan) {
        const record = t.records[t.orphan];
        t.orphan = null;
        if (record) effects.push(...decide(t, record, null, "last-time"));
      }
    }
  }

  for (const [k, r] of Object.entries(t.records)) {
    if (at - r.updatedAt > RECORD_TTL_MS && k !== t.session?.key) delete t.records[k];
  }
  return { tracker: t, effects };
}

function start(o: Observed, key: string, at: number): Session {
  return {
    key,
    entry: o.entry,
    episode: o.episode,
    source: o.source,
    app: o.app,
    rawTitle: o.rawTitle,
    positionMs: o.positionMs,
    durationMs: o.durationMs,
    playing: o.playing,
    since: at,
    seenAt: at,
    rawMs: o.positionMs,
    driftMs: 0,
    fresh: false,
    freshHits: 0,
    settled: false,
  };
}

/** Una lectura más del mismo episodio: actualiza la posición estimada y acumula lo visto. */
function advance(t: Tracker, s: Session, o: Observed, at: number): Session {
  // Como mucho dos intervalos por lectura: si el equipo duerme, el hueco no suma.
  const elapsed = Math.min(Math.max(0, at - s.seenAt), 2 * POLL_MS);
  const playing = o.playing !== false;
  const raw = o.positionMs;

  let { fresh, freshHits, driftMs } = s;
  if (raw === null || s.rawMs === null || raw !== s.rawMs) {
    // La fuente ha movido la posición. ¿Al ritmo del reloj? Entonces la lleva al día.
    const moved = raw !== null && s.rawMs !== null ? raw - s.rawMs : null;
    const inStep =
      moved !== null &&
      elapsed > 0 &&
      moved >= elapsed / 4 &&
      moved <= elapsed * MAX_RATE + JUMP_SLACK_MS;
    freshHits = inStep ? freshHits + 1 : 0;
    if (freshHits >= FRESH_HITS) fresh = true;
    driftMs = 0;
  } else if (playing && !fresh) {
    // Sigue sonando y la fuente no ha movido la posición: se estima con lo reproducido.
    driftMs += elapsed;
    freshHits = 0;
  }
  const durationMs = o.durationMs ?? s.durationMs;
  let positionMs = raw === null ? null : raw + driftMs;
  if (positionMs !== null && durationMs) positionMs = Math.min(positionMs, durationMs);

  const next: Session = {
    ...s,
    entry: o.entry,
    source: o.source,
    app: o.app,
    rawTitle: o.rawTitle,
    positionMs,
    durationMs,
    playing: o.playing,
    seenAt: at,
    rawMs: raw,
    driftMs,
    fresh,
    freshHits,
  };

  if (s.episode !== null && !s.settled) {
    const record = t.records[s.key] ?? {
      mediaId: s.entry.mediaId,
      episode: s.episode,
      watchedMs: 0,
      furthestMs: null,
      durationMs: null,
      updatedAt: at,
    };
    // Solo cuenta como "llegar hasta aquí" si se llegó reproduciendo, no de un salto.
    const moved = positionMs !== null && s.positionMs !== null ? positionMs - s.positionMs : null;
    const continuous = moved !== null && moved >= 0 && moved <= elapsed * MAX_RATE + JUMP_SLACK_MS;
    t.records[s.key] = {
      ...record,
      watchedMs: record.watchedMs + (playing ? elapsed : 0),
      furthestMs:
        continuous && positionMs !== null
          ? Math.max(record.furthestMs ?? 0, positionMs)
          : record.furthestMs,
      durationMs: durationMs ?? record.durationMs,
      updatedAt: at,
    };
  }
  return next;
}

/** Fin de una sesión: decide con lo acumulado. */
function settle(t: Tracker, s: Session, reason: EndReason): Effect[] {
  if (s.episode === null) return [];
  // Si ya se decidió (o se marcó a mano), no se decide otra vez.
  if (s.settled) return [];
  const record = t.records[s.key];
  return record ? decide(t, record, s.entry, reason) : [];
}

function decide(
  t: Tracker,
  record: EpisodeRecord,
  entry: LibraryEntry | null,
  reason: EndReason,
): Effect[] {
  const v = verdict(record);
  if (v === "no") return [];
  // Marcado: lo acumulado se gasta. Si se deshace, hará falta verlo otra vez para volver a marcarlo.
  if (v === "watched") delete t.records[keyOf(record.mediaId, record.episode)];
  return [
    {
      kind: v === "watched" ? "mark" : "ask",
      reason,
      mediaId: record.mediaId,
      episode: record.episode,
      entry,
    },
  ];
}

/** El usuario lo ha marcado a mano: ya no hay nada que decidir sobre este episodio. */
export function settleByHand(prev: Tracker, mediaId: number, episode: number): Tracker {
  const key = keyOf(mediaId, episode);
  const records = { ...prev.records };
  delete records[key];
  return {
    ...prev,
    records,
    orphan: prev.orphan === key ? null : prev.orphan,
    session: prev.session?.key === key ? { ...prev.session, settled: true } : prev.session,
  };
}

/** Se ha apagado la detección: se deja de seguir, sin decidir nada. Lo acumulado se conserva. */
export function stop(prev: Tracker): Tracker {
  return { ...prev, session: null, misses: 0, pending: null };
}
