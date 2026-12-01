import { invoke } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/lib/local-store";
import { isDesktop } from "@/platform/desktop";

/*
 * Addon local de Stremio (ver `src-tauri/playback/src/addon.rs`). Stremio publica en los controles
 * multimedia el título que trae cada fichero, que a veces ni nombra la serie; pero a sus addons
 * les pide los subtítulos con el identificador exacto del episodio. Aquí solo se enciende y se
 * apaga: lo que recibe llega con cada lectura (`stremioVideo`) y lo usa el detector.
 */

/** Dirección que se instala en Stremio (el puerto es fijo, ver `addon.rs`). */
export const STREMIO_ADDON_URL = "http://127.0.0.1:47616/manifest.json";

export const stremioAddonSettings = createLocalStore<{ enabled: boolean }>(
  "animeguri:stremio-addon",
  { enabled: false },
  (v): v is { enabled: boolean } => typeof (v as { enabled?: unknown })?.enabled === "boolean",
);

export type StremioAddonStatus =
  | { kind: "off" }
  | { kind: "listening" }
  | { kind: "error"; message: string };

let status: StremioAddonStatus = { kind: "off" };
const listeners = new Set<() => void>();
function setStatus(next: StremioAddonStatus) {
  status = next;
  for (const l of listeners) l();
}

export function useStremioAddonStatus(): StremioAddonStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );
}

async function sync() {
  const { enabled } = stremioAddonSettings.get();
  try {
    await invoke("stremio_addon_set", { enabled });
    setStatus(enabled ? { kind: "listening" } : { kind: "off" });
  } catch (e) {
    setStatus({ kind: "error", message: String(e) });
  }
}

/** Enciende el addon si está activado, y sigue al ajuste. */
export function startStremioAddon(): () => void {
  if (!isDesktop) return () => undefined;
  void sync();
  return stremioAddonSettings.subscribe(() => void sync());
}

/** Abre Stremio con el diálogo para instalar el addon. */
export function installStremioAddon(): Promise<void> {
  return invoke("stremio_addon_install");
}
