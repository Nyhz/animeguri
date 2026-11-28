import { invoke } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/lib/local-store";
import { isDesktop } from "@/platform/desktop";
import { toActivity } from "./activity";
import { type NowPlaying, subscribeNowPlaying } from "./detector";

/*
 * Discord Rich Presence: lo que se está viendo ("Viendo Frieren, episodio 7 de 28") con la
 * portada y el tiempo del episodio. Necesita una aplicación de Discord del usuario (su id).
 */

export interface DiscordSettings {
  enabled: boolean;
  /** "Application ID" de la app creada en el portal de desarrolladores de Discord. */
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

async function send(activity: object | null, key: string) {
  const { enabled, appId } = discordSettings.get();
  if (!isDesktop || !enabled || !appId.trim()) {
    if (lastKey) void invoke("discord_disconnect").catch(() => undefined);
    lastKey = "";
    setStatus({ kind: "off" });
    return;
  }
  if (key === lastKey) return;
  lastKey = key;
  try {
    await invoke("discord_set_activity", { clientId: appId.trim(), activity });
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

function sync(now: NowPlaying | null) {
  if (!now) {
    void send(null, "none");
    return;
  }
  // La posición avanza sola en Discord: solo se reenvía si cambia el episodio, la pausa o hay un salto.
  const bucket =
    now.positionMs !== null && now.durationMs
      ? Math.round((Date.now() - now.positionMs) / 15_000)
      : now.since;
  const key = `${now.entry.mediaId}:${now.episode}:${now.playing}:${bucket}`;
  void send(toActivity(now), key);
}

/** Arranca la sincronización con Discord (sigue a "Viendo ahora" y a los ajustes). */
export function startDiscordPresence(): () => void {
  if (!isDesktop) return () => undefined;
  let current: NowPlaying | null = null;
  const offNow = subscribeNowPlaying((now) => {
    current = now;
    sync(now);
  });
  const offSettings = discordSettings.subscribe(() => {
    lastKey = "";
    sync(current);
  });
  return () => {
    offNow();
    offSettings();
  };
}

/** Envía una actividad de prueba durante 15 s, para comprobar el id de la app. */
export async function testDiscord(): Promise<void> {
  const { appId } = discordSettings.get();
  lastKey = "";
  await invoke("discord_set_activity", {
    clientId: appId.trim(),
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
    void send(null, "none");
  }, 15_000);
}
