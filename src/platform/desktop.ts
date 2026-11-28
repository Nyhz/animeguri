import { invoke, isTauri } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";

/** `true` dentro de la app de escritorio; `false` con `pnpm dev` en un navegador. */
export const isDesktop = isTauri();

export type SecretKey = "anilist-token" | "mal-token";

/** Llavero del sistema (ver `src-tauri/src/secrets.rs`). */
export const secrets = {
  get: (key: SecretKey) => invoke<string | null>("secret_get", { key }),
  set: (key: SecretKey, value: string) => invoke<void>("secret_set", { key, value }),
  delete: (key: SecretKey) => invoke<void>("secret_delete", { key }),
};

/** Servidor de loopback para OAuth (ver `src-tauri/src/oauth.rs`). */
export const oauth = {
  waitCallback: () => invoke<Record<string, string>>("oauth_wait_callback"),
  cancel: () => invoke<void>("oauth_cancel"),
};

export function openInBrowser(url: string): Promise<void> {
  if (isDesktop) return openUrl(url);
  window.open(url, "_blank", "noreferrer");
  return Promise.resolve();
}
