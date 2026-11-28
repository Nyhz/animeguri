import { invoke } from "@tauri-apps/api/core";
import { createLocalStore } from "@/lib/local-store";
import { isDesktop } from "@/platform/desktop";
import type { PlaybackSnapshot } from "./types";

/** Ajustes de la detección de reproducción (solo en este equipo). */
export interface PlaybackSettings {
  /** Detectar lo que se reproduce (Stremio, VLC…) y mostrarlo como "Viendo ahora". */
  detect: boolean;
  /** Marcar el episodio como visto al terminarlo (con "Deshacer"). */
  autoMark: boolean;
  /** Contraseña de la interfaz web de VLC (es local; no da acceso a nada fuera del equipo). */
  vlcPassword: string;
}

const DEFAULTS: PlaybackSettings = { detect: true, autoMark: true, vlcPassword: "" };

export const playbackSettings = createLocalStore<PlaybackSettings>(
  "animeguri:playback",
  DEFAULTS,
  (v): v is PlaybackSettings => {
    const s = v as Partial<PlaybackSettings> | null;
    return (
      typeof s?.vlcPassword === "string" &&
      typeof s.detect === "boolean" &&
      typeof s.autoMark === "boolean"
    );
  },
);

/** En modo demo (navegador) se puede simular lo que suena con `localStorage["animeguri:fake-playback"]`. */
export const canReadPlayback = isDesktop || import.meta.env.VITE_DEMO === "1";

export async function readPlayback(): Promise<PlaybackSnapshot | null> {
  if (!isDesktop) {
    if (import.meta.env.VITE_DEMO !== "1") return null;
    const fake = localStorage.getItem("animeguri:fake-playback");
    return fake ? (JSON.parse(fake) as PlaybackSnapshot) : null;
  }
  const { vlcPassword } = playbackSettings.get();
  return invoke<PlaybackSnapshot>("playback_snapshot", { vlcPassword: vlcPassword || null });
}
