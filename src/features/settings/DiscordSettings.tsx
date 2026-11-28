import { useState } from "react";
import { cn } from "@/lib/cn";
import { ExternalLink } from "@/lib/external-link";
import { isDesktop } from "@/platform/desktop";
import { discordSettings, testDiscord, useDiscordStatus } from "@/playback/discord";

/** Ajustes de Discord Rich Presence: activar, id de la aplicación, estado y prueba. */
export function DiscordSettingsRows() {
  const settings = discordSettings.use();
  const status = useDiscordStatus();
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const hasId = /^\d{15,22}$/.test(settings.appId.trim());

  const statusText =
    status.kind === "showing"
      ? `En Discord: ${status.title}`
      : status.kind === "idle"
        ? "Conectado. Se mostrará cuando veas algo."
        : status.kind === "error"
          ? status.message
          : settings.enabled
            ? hasId
              ? "Esperando a que veas algo."
              : "Falta el id de la aplicación."
            : "Desactivado.";

  return (
    <>
      <div className="flex items-center justify-between gap-6 py-4">
        <div>
          <p className="font-bold">Mostrar en Discord lo que veo</p>
          <p className="mt-0.5 text-sm text-paper-muted">
            «Viendo Sousou no Frieren, episodio 7 de 28» con la portada, en tu perfil de Discord.
          </p>
          <p
            className={cn(
              "mt-1.5 text-xs",
              status.kind === "error"
                ? "text-status-dropped"
                : status.kind === "showing"
                  ? "text-status-watching"
                  : "text-paper-muted",
            )}
          >
            {isDesktop ? statusText : "Solo en la app de escritorio."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          onClick={() => discordSettings.set({ ...settings, enabled: !settings.enabled })}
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

      <div className="py-4">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <p className="font-bold">Id de la aplicación de Discord</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-sm text-paper-muted">
              <li>
                Entra en el{" "}
                <ExternalLink
                  href="https://discord.com/developers/applications"
                  className="text-paper underline"
                >
                  portal de desarrolladores de Discord
                </ExternalLink>{" "}
                y crea una aplicación llamada «Animeguri» (es el nombre que verán tus amigos).
              </li>
              <li>Copia su «Application ID» y pégalo aquí.</li>
              <li>
                Opcional: en Rich Presence → Art Assets, sube el icono de la app con el nombre
                «animeguri».
              </li>
            </ol>
          </div>
          <input
            value={settings.appId}
            onChange={(e) => discordSettings.set({ ...settings, appId: e.target.value.trim() })}
            placeholder="1234567890123456789"
            inputMode="numeric"
            className="h-9 w-52 shrink-0 rounded-full border border-ink-line bg-ink-deep/70 px-4 text-sm tabular-nums outline-none placeholder:text-paper-muted focus:border-sakura focus-visible:outline-none"
          />
        </div>
        <div className="mt-3 flex items-center justify-end gap-3">
          {testError && <span className="text-xs text-status-dropped">{testError}</span>}
          <button
            type="button"
            disabled={!isDesktop || !hasId || testing}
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
        </div>
      </div>
    </>
  );
}
