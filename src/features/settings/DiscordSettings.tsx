import { useState } from "react";
import { cn } from "@/lib/cn";
import { isDesktop } from "@/platform/desktop";
import { discordSettings, testDiscord, useDiscordStatus } from "@/playback/discord";

/** Ajustes de Discord Rich Presence: activar o no, el estado y una prueba. */
export function DiscordSettingsRows() {
  const settings = discordSettings.use();
  const status = useDiscordStatus();
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  const statusText =
    status.kind === "showing"
      ? `En Discord: ${status.title}`
      : status.kind === "idle"
        ? "Conectado a Discord. Se mostrará cuando la app reconozca lo que ves (mira Reproducción → Diagnóstico)."
        : status.kind === "error"
          ? status.message
          : settings.enabled
            ? "Conectando con Discord…"
            : "Desactivado.";

  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <p className="font-bold">Mostrar en Discord lo que veo</p>
        <p className="mt-0.5 text-sm text-paper-muted">
          «Viendo Sousou no Frieren, episodio 7 de 28» con la portada, visible para todos en tu
          perfil de Discord. Necesita Discord abierto en este ordenador.
        </p>
        <p
          className={cn(
            "mt-1.5 text-xs",
            status.kind === "error" || testError
              ? "text-status-dropped"
              : status.kind === "showing"
                ? "text-status-watching"
                : "text-paper-muted",
          )}
        >
          {isDesktop ? (testError ?? statusText) : "Solo en la app de escritorio."}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {settings.enabled && (
          <button
            type="button"
            disabled={!isDesktop || testing}
            onClick={async () => {
              setTesting(true);
              setTestError(null);
              try {
                await testDiscord();
              } catch (e) {
                setTestError(String(e));
              } finally {
                setTesting(false);
              }
            }}
            className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted disabled:opacity-40"
          >
            {testing ? "Probando…" : "Probar"}
          </button>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Mostrar en Discord lo que veo"
          onClick={() => discordSettings.set({ enabled: !settings.enabled })}
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-full transition-colors",
            settings.enabled ? "bg-sakura" : "bg-ink-line",
          )}
        >
          <span
            className={cn(
              "absolute top-1 left-1 size-5 rounded-full bg-paper shadow transition-transform",
              settings.enabled && "translate-x-5",
            )}
          />
        </button>
      </div>
    </div>
  );
}
