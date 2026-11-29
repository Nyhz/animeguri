import { checkUpdate, installUpdate, openReleases, useUpdates } from "@/app/updates";
import { isDesktop } from "@/platform/desktop";

/** Versión instalada, si hay otra nueva y el botón para buscar o instalar. */
export function VersionRows() {
  const update = useUpdates();
  const status = !isDesktop
    ? "Las actualizaciones solo funcionan en la app de escritorio."
    : update.status === "checking"
      ? "Buscando…"
      : update.status === "available"
        ? `Hay una versión nueva: ${update.version}.`
        : update.status === "installing"
          ? `Instalando la ${update.version}… ${update.progress} %`
          : update.status === "current"
            ? `Tienes la última versión${update.remote ? ` (en GitHub: ${update.remote})` : ""}.`
            : update.status === "error"
              ? update.error
              : "La app busca versiones nuevas al arrancar.";

  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div>
        <p className="font-bold">Animeguri {update.current ?? __APP_VERSION__}</p>
        <p
          className={
            update.status === "error"
              ? "mt-0.5 text-sm text-status-dropped"
              : "mt-0.5 text-sm text-paper-muted"
          }
        >
          {status}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={openReleases}
          disabled={!isDesktop}
          className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted disabled:opacity-40"
        >
          Novedades
        </button>
        {update.status === "available" || (update.status === "error" && update.version) ? (
          <button
            type="button"
            onClick={() => void installUpdate()}
            className="rounded-full bg-sakura px-4 py-2 text-sm font-bold text-ink hover:brightness-110"
          >
            Actualizar
          </button>
        ) : (
          <button
            type="button"
            disabled={!isDesktop || update.status === "checking" || update.status === "installing"}
            onClick={() => void checkUpdate(true)}
            className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted disabled:opacity-40"
          >
            Buscar ahora
          </button>
        )}
      </div>
    </div>
  );
}
