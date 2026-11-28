import { Download, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { hideUpdate, installUpdate, openReleases, useUpdates } from "./updates";

/** Aviso de versión nueva, abajo a la derecha. Durante la instalación muestra el progreso. */
export function UpdateNotice() {
  const update = useUpdates();
  const visible =
    !update.hidden &&
    (update.status === "available" ||
      update.status === "installing" ||
      (update.status === "error" && update.version));
  const installing = update.status === "installing";

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          role="status"
          initial={{ opacity: 0, y: 30, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className="fixed right-6 bottom-6 z-40 w-[22rem] overflow-hidden rounded-3xl border border-sakura/40 bg-ink-raised shadow-[0_24px_60px_-16px_rgba(0,0,0,0.8)]"
        >
          <span
            aria-hidden
            className="screentone screentone-fade absolute inset-0 text-sakura opacity-15"
          />
          <div className="relative flex gap-4 p-4">
            <span className="font-display grid size-12 shrink-0 rotate-[-6deg] place-items-center rounded-2xl border-[3px] border-sakura text-xl text-sakura">
              新
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-sakura">
                {installing
                  ? "Actualizando"
                  : update.status === "error"
                    ? "No se ha podido actualizar"
                    : "Versión nueva"}
              </p>
              <p className="font-display text-lg leading-tight">Animeguri {update.version}</p>
              <p className="mt-1 text-xs text-paper-muted">
                {installing
                  ? `Descargando… ${update.progress} %. La app se reiniciará sola.`
                  : update.status === "error"
                    ? update.error
                    : "Se instala en un momento y tu sesión se conserva."}
              </p>
              {!installing && (
                <div className="mt-3 flex items-center gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => void installUpdate()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-sakura px-4 py-1.5 text-sm font-bold text-ink hover:brightness-110"
                  >
                    <Download className="size-3.5" strokeWidth={3} />
                    {update.status === "error" ? "Reintentar" : "Actualizar"}
                  </motion.button>
                  <button
                    type="button"
                    onClick={openReleases}
                    className="text-xs text-paper-muted underline-offset-4 hover:text-paper hover:underline"
                  >
                    Novedades
                  </button>
                </div>
              )}
            </div>
            {!installing && (
              <button
                type="button"
                aria-label="Cerrar el aviso (sigue en Ajustes → Versión)"
                onClick={hideUpdate}
                className="grid size-7 shrink-0 place-items-center rounded-full text-paper-muted hover:bg-ink-line hover:text-paper"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          {installing && (
            <span className="absolute inset-x-0 bottom-0 h-1 bg-ink-line">
              <motion.span
                className="block h-full bg-sakura"
                animate={{ width: `${update.progress}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </span>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
