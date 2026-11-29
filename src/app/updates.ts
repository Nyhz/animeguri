import { Channel, invoke } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";
import { isDesktop } from "@/platform/desktop";

/*
 * Actualizaciones de la app: al arrancar y al volver a la ventana (cada pocas horas) se mira si
 * hay versión nueva publicada en GitHub. Si la hay, se avisa; "Actualizar" la descarga, comprueba
 * la firma, la instala y reinicia la app (ver src-tauri/src/updates.rs).
 */

export type UpdateStatus = "idle" | "checking" | "current" | "available" | "installing" | "error";

export interface UpdateState {
  status: UpdateStatus;
  /** Versión instalada. */
  current: string | null;
  /** Versión nueva disponible. */
  version: string | null;
  /** La última versión según GitHub en la última comprobación (para ver qué ha recibido). */
  remote: string | null;
  notes: string;
  progress: number;
  error: string | null;
  checkedAt: number | null;
  /** El aviso se ha cerrado (sigue en Ajustes → Versión). */
  hidden: boolean;
}

const CHECK_EVERY_MS = 3 * 60 * 60 * 1000;

let state: UpdateState = {
  status: "idle",
  current: null,
  version: null,
  remote: null,
  notes: "",
  progress: 0,
  error: null,
  checkedAt: null,
  hidden: false,
};
const listeners = new Set<() => void>();

function set(patch: Partial<UpdateState>) {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

export function useUpdates(): UpdateState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function checkUpdate(manual = false): Promise<void> {
  if (!isDesktop || state.status === "checking" || state.status === "installing") return;
  const before = state;
  set({ status: "checking", error: null });
  try {
    const { update: found, remote } = await invoke<{
      update: { version: string; notes: string } | null;
      remote: string | null;
    }>("check_update");
    set(
      found
        ? {
            status: "available",
            version: found.version,
            remote,
            notes: found.notes,
            checkedAt: Date.now(),
            hidden: before.hidden && before.version === found.version,
          }
        : { status: "current", version: null, remote, notes: "", checkedAt: Date.now() },
    );
  } catch (e) {
    // Sin red al arrancar no merece un error a la vista; si lo pidió el usuario, sí. Un fallo al
    // *comprobar* no es un fallo al *instalar*: si ya se conocía una versión nueva, se sigue
    // ofreciendo; si no, el error va sin versión (y sin botón de instalar).
    if (!manual) set({ status: before.status === "checking" ? "idle" : before.status });
    else if (before.status === "available")
      set({ status: "available", error: `No se ha podido comprobar de nuevo: ${message(e)}` });
    else set({ status: "error", error: message(e), version: null, checkedAt: Date.now() });
  }
}

/** Descarga e instala la versión nueva. Si va bien, la app se reinicia y esto no vuelve. */
export async function installUpdate(): Promise<void> {
  if (state.status !== "available" && state.status !== "error") return;
  set({ status: "installing", progress: 0, error: null, hidden: false });
  try {
    const channel = new Channel<number>();
    channel.onmessage = (progress) => set({ progress });
    await invoke("install_update", { onProgress: channel });
  } catch (e) {
    set({ status: "error", error: message(e) });
  }
}

export function hideUpdate(): void {
  set({ hidden: true });
}

export function openReleases(): void {
  void invoke("open_releases").catch(() => undefined);
}

/** Lee la versión instalada y mira si hay otra; vuelve a mirar al enfocar la ventana. */
export function startUpdateChecks(): () => void {
  if (!isDesktop) return () => undefined;
  void invoke<string>("app_version").then((current) => set({ current }));
  // Un poco después de arrancar, para no competir con la carga de la lista.
  const timer = setTimeout(() => void checkUpdate(), 4000);
  const onFocus = () => {
    if (!state.checkedAt || Date.now() - state.checkedAt > CHECK_EVERY_MS) void checkUpdate();
  };
  window.addEventListener("focus", onFocus);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("focus", onFocus);
  };
}
