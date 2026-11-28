import { invoke } from "@tauri-apps/api/core";
import { createLocalStore } from "@/lib/local-store";
import { isDesktop } from "@/platform/desktop";
import type { PlaybackSnapshot } from "./types";

/** Ajustes de la detección de reproducción (solo en este equipo). */
export interface PlaybackSettings {
  /** Contraseña de la interfaz web de VLC (es local; no da acceso a nada fuera del equipo). */
  vlcPassword: string;
}

export const playbackSettings = createLocalStore<PlaybackSettings>(
  "animeguri:playback",
  { vlcPassword: "" },
  (v): v is PlaybackSettings => typeof (v as PlaybackSettings)?.vlcPassword === "string",
);

export async function readPlayback(): Promise<PlaybackSnapshot | null> {
  if (!isDesktop) return null;
  const { vlcPassword } = playbackSettings.get();
  return invoke<PlaybackSnapshot>("playback_snapshot", { vlcPassword: vlcPassword || null });
}
