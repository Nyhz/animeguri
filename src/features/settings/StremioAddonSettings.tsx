import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { isDesktop } from "@/platform/desktop";
import {
  installStremioAddon,
  STREMIO_ADDON_URL,
  stremioAddonSettings,
  useStremioAddonStatus,
} from "@/playback/stremio-addon";
import { Switch } from "@/ui/Switch";

/** Addon local de Stremio: encenderlo, instalarlo en Stremio y ver su estado. */
export function StremioAddonRows() {
  const { enabled } = stremioAddonSettings.use();
  const status = useStremioAddonStatus();
  const [copied, setCopied] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);

  const statusText = !isDesktop
    ? "Solo en la app de escritorio."
    : (installError ??
      (status.kind === "error"
        ? status.message
        : status.kind === "listening"
          ? "Encendido. Si aún no lo has hecho, instálalo en Stremio."
          : "Apagado."));

  return (
    <div className="py-4">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0">
          <p className="font-bold">
            Addon de Stremio{" "}
            <span className="ml-1 rounded-full border border-ink-line px-2 py-0.5 align-middle text-[0.65rem] font-bold text-paper-muted">
              Experimento
            </span>
          </p>
          <p className="mt-0.5 text-sm text-paper-muted">
            Stremio le dice a Animeguri qué serie y qué episodio reproduces, en vez de adivinarlo
            por el título del vídeo, que a veces ni nombra la serie. No añade fuentes ni subtítulos,
            y solo funciona con Animeguri abierta en este ordenador.
          </p>
          <p
            className={cn(
              "mt-1.5 text-xs",
              status.kind === "error" || installError
                ? "text-status-dropped"
                : status.kind === "listening"
                  ? "text-status-watching"
                  : "text-paper-muted",
            )}
          >
            {statusText}
          </p>
        </div>
        <Switch
          checked={enabled}
          disabled={!isDesktop}
          label="Addon de Stremio"
          onChange={(next) => {
            setInstallError(null);
            stremioAddonSettings.set({ enabled: next });
          }}
        />
      </div>

      {enabled && isDesktop && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={async () => {
              setInstallError(null);
              try {
                await installStremioAddon();
              } catch {
                setInstallError(
                  "No se ha podido abrir Stremio. Copia el enlace y pégalo en el buscador de addons de Stremio.",
                );
              }
            }}
            className="rounded-full bg-sakura px-4 py-2 text-sm font-bold text-ink"
          >
            Instalar en Stremio
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(STREMIO_ADDON_URL);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted"
          >
            {copied ? (
              <Check className="size-4 text-status-watching" />
            ) : (
              <Copy className="size-4" />
            )}
            {copied ? "Copiado" : "Copiar enlace"}
          </button>
          <code className="text-xs text-paper-muted select-text">{STREMIO_ADDON_URL}</code>
        </div>
      )}
    </div>
  );
}
