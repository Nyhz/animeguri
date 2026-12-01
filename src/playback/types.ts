/** Lo que devuelve el comando `playback_snapshot` (crate `playback` en src-tauri). */
export interface PlaybackSignal {
  app: string;
  title: string;
  subtitle: string | null;
  positionMs: number | null;
  durationMs: number | null;
  playing: boolean | null;
}

export interface SourceReport {
  available: boolean;
  note: string | null;
  items: PlaybackSignal[];
  raw: string | null;
}

export interface PlaybackSnapshot {
  platform: string;
  mediaSessions: SourceReport;
  windows: SourceReport;
  stremioServer: SourceReport;
  vlc: SourceReport;
  /** Lo que Stremio le pide a nuestro addon local, para el diagnóstico. */
  stremioAddon: SourceReport;
  /** Lo último que Stremio ha puesto a reproducir, según el addon (`null` si está apagado). */
  stremioVideo: StremioVideo | null;
}

/** Un vídeo de Stremio tal como lo identifica Stremio (ver `src-tauri/playback/src/addon.rs`). */
export interface StremioVideo {
  /** `series` o `movie`. */
  mediaType: string;
  /** `tt13706018:1:13` (serie:temporada:episodio) o `tt5311514` (película). */
  id: string;
  filename: string | null;
  /** Cuándo lo pidió Stremio (ms epoch): más o menos cuando empezó el vídeo. */
  at: number;
}

export type SourceKey = "mediaSessions" | "windows" | "stremioServer" | "vlc" | "stremioAddon";

export const SOURCE_LABEL: Record<SourceKey, { title: string; description: string }> = {
  mediaSessions: {
    title: "Controles multimedia del sistema",
    description: "Lo que las apps publican en Windows (el panel que sale al subir el volumen).",
  },
  windows: {
    title: "Ventanas de reproductores",
    description: "El título de las ventanas de Stremio, VLC, mpv, MPC y navegadores.",
  },
  stremioServer: {
    title: "Servidor de Stremio",
    description: "El servidor local de Stremio. Con torrents muestra el nombre del fichero.",
  },
  vlc: {
    title: "Interfaz web de VLC",
    description: "Título y posición exactos, si activas la interfaz web de VLC con contraseña.",
  },
  stremioAddon: {
    title: "Addon de Stremio",
    description:
      "Lo que Stremio le pide a nuestro addon: el identificador exacto de la serie y el episodio.",
  },
};
