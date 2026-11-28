import { invoke } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/lib/local-store";
import { isDesktop } from "@/platform/desktop";
import { toActivity, toUnknownActivity } from "./activity";
import type { UnknownPlaying } from "./detect";
import { type NowPlaying, subscribeNowPlaying } from "./detector";

/*
 * Discord Rich Presence: lo que se está viendo ("Viendo Frieren, episodio 7 de 28") con la
 * portada y el tiempo del episodio. Necesita una aplicación de Discord del usuario (su id).
 */

/** Aplicación "Animeguri" de Discord (su id es público). Se puede cambiar por otra en Ajustes. */
export const DEFAULT_DISCORD_APP_ID = "1576312829022310532";

/** El id que se usa: el escrito en Ajustes o, si está vacío, el de Animeguri. */
export function discordAppId(settings: DiscordSettings = discordSettings.get()): string {
  return settings.appId.trim() || DEFAULT_DISCORD_APP_ID;
}

export interface DiscordSettings {
  enabled: boolean;
  /** "Application ID" propio; vacío usa el de Animeguri. */
  appId: string;
}

export const discordSettings = createLocalStore<DiscordSettings>(
  "animeguri:discord",
  { enabled: false, appId: "" },
  (v): v is DiscordSettings =>
    typeof (v as DiscordSettings)?.enabled === "boolean" &&
    typeof (v as DiscordSettings)?.appId === "string",
);

export type DiscordStatus =
  | { kind: "off" }
  | { kind: "idle" }
  | { kind: "showing"; title: string }
  | { kind: "error"; message: string };

let status: DiscordStatus = { kind: "off" };
const listeners = new Set<() => void>();
function setStatus(next: DiscordStatus) {
  status = next;
  for (const l of listeners) l();
}

export function useDiscordStatus(): DiscordStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );
}

let lastKey = "";

/*
 * Los envíos van de uno en uno y solo cuenta el último pedido: los `invoke` en paralelo pueden
 * llegar a Rust en otro orden, y un "mostrar A" viejo pisaría un "borrar" posterior.
 */
let wanted: { activity: object | null; key: string } | null = null;
let sending = false;

function send(activity: object | null, key: string): void {
  wanted = { activity, key };
  if (!sending) void drain();
}

async function drain() {
  sending = true;
  try {
    while (wanted) {
      const { activity, key } = wanted;
      wanted = null;
      await apply(activity, key);
    }
  } finally {
    sending = false;
  }
}

async function apply(activity: object | null, key: string) {
  const { enabled } = discordSettings.get();
  const appId = discordAppId();
  if (!isDesktop || !enabled) {
    if (lastKey) await invoke("discord_disconnect").catch(() => undefined);
    lastKey = "";
    setStatus({ kind: "off" });
    return;
  }
  if (key === lastKey) return;
  lastKey = key;
  try {
    await invoke("discord_set_activity", { clientId: appId, activity });
    setStatus(
      activity
        ? { kind: "showing", title: (activity as { details: string }).details }
        : { kind: "idle" },
    );
  } catch (e) {
    lastKey = ""; // reintentar en la siguiente actualización
    setStatus({ kind: "error", message: String(e) });
  }
}

let unknownSince = 0;
let unknownKey = "";

function sync(now: NowPlaying | null, unknown: UnknownPlaying | null) {
  if (now) {
    // La posición avanza sola en Discord: solo se reenvía si cambia el episodio, la pausa o hay un salto.
    const bucket =
      now.positionMs !== null && now.durationMs
        ? Math.round((Date.now() - now.positionMs) / 15_000)
        : now.since;
    send(toActivity(now), `${now.entry.mediaId}:${now.episode}:${now.playing}:${bucket}`);
    return;
  }
  if (unknown) {
    // Algo que no está en tu lista: se muestra igual, con el título del reproductor.
    const id = `${unknown.title}:${unknown.episode}`;
    if (id !== unknownKey) {
      unknownKey = id;
      unknownSince = Date.now();
    }
    const bucket =
      unknown.positionMs != null && unknown.durationMs
        ? Math.round((Date.now() - unknown.positionMs) / 15_000)
        : 0;
    send(toUnknownActivity(unknown, unknownSince), `unknown:${id}:${unknown.playing}:${bucket}`);
    return;
  }
  unknownKey = "";
  send(null, "none");
}

/** Arranca la sincronización con Discord (sigue a "Viendo ahora" y a los ajustes). */
export function startDiscordPresence(): () => void {
  if (!isDesktop) return () => undefined;
  let current: { now: NowPlaying | null; unknown: UnknownPlaying | null } = {
    now: null,
    unknown: null,
  };
  const offNow = subscribeNowPlaying((next) => {
    current = next;
    sync(next.now, next.unknown);
  });
  const offSettings = discordSettings.subscribe(() => {
    lastKey = "";
    sync(current.now, current.unknown);
  });
  // Conecta ya (sin actividad) para que el estado confirme que Discord está al otro lado.
  sync(null, null);
  return () => {
    offNow();
    offSettings();
  };
}

/** Envía una actividad de prueba durante 15 s, para comprobar el id de la app. */
export async function testDiscord(): Promise<void> {
  lastKey = "";
  await invoke("discord_set_activity", {
    clientId: discordAppId(),
    activity: {
      type: 3,
      details: "Probando Animeguri",
      state: "Si ves esto, funciona",
      assets: { small_image: "animeguri" },
    },
  });
  setStatus({ kind: "showing", title: "Probando Animeguri" });
  setTimeout(() => {
    lastKey = "";
    send(null, "none");
  }, 15_000);
}
