import { ChevronsDown, CloudOff, LoaderCircle, RotateCw } from "lucide-react";
import { motion } from "motion/react";

interface ErrorStateProps {
  title: string;
  error: Error;
  onRetry?: () => void;
}

/**
 * Algo no ha cargado: un sello hanko "roto" estampado (ladeado y en rojo) sobre una tarjeta con
 * trama de puntos, el motivo en pequeño y "Reintentar" como píldora.
 */
export function ErrorState({ title, error, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="relative flex max-w-xl items-start gap-5 overflow-hidden rounded-2xl border border-hanko/30 bg-ink-raised/50 p-6"
    >
      <span
        aria-hidden
        className="screentone screentone-fade pointer-events-none absolute inset-0 text-hanko opacity-20"
      />
      <motion.span
        aria-hidden
        initial={{ scale: 1.6, rotate: -18, opacity: 0 }}
        animate={{ scale: 1, rotate: -8, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 16 }}
        className="relative grid size-12 shrink-0 place-items-center rounded-[0.8rem] border-2 border-dashed border-hanko text-hanko"
      >
        <CloudOff className="size-5" strokeWidth={2.5} />
      </motion.span>
      <div className="relative min-w-0">
        <p className="font-display text-lg leading-snug">{title}</p>
        <p className="mt-1 text-sm break-words text-paper-muted">{friendlyMessage(error)}</p>
        {onRetry && (
          <motion.button
            type="button"
            onClick={onRetry}
            whileTap={{ scale: 0.95 }}
            className="group mt-4 inline-flex items-center gap-2 rounded-full border border-ink-line bg-ink-deep/70 px-4 py-2 text-sm font-bold transition-colors hover:border-hanko hover:text-hanko"
          >
            <RotateCw
              className="size-4 transition-transform duration-500 group-hover:rotate-180"
              aria-hidden
            />
            Reintentar
          </motion.button>
        )}
      </div>
    </div>
  );
}

/** Los errores de red llegan en inglés y distintos en cada motor ("Load failed", "Failed to fetch"…). */
function friendlyMessage(error: Error): string {
  if (error instanceof TypeError && /load failed|failed to fetch|network/i.test(error.message))
    return "Sin conexión con AniList. Comprueba tu red y vuelve a intentarlo.";
  return error.message;
}

interface LoadMoreProps {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
}

/** "Cargar más" de las listas paginadas: una píldora con flecha que rebota al pasar el ratón. */
export function LoadMore({ hasMore, loading, onLoadMore }: LoadMoreProps) {
  if (!hasMore) return null;
  return (
    <div className="mt-10 flex items-center justify-center gap-4">
      <span aria-hidden className="h-px w-16 bg-gradient-to-r from-transparent to-ink-line" />
      <motion.button
        type="button"
        disabled={loading}
        onClick={onLoadMore}
        whileTap={{ scale: 0.95 }}
        className="group inline-flex items-center gap-2 rounded-full border border-ink-line bg-ink-deep/70 px-5 py-2.5 text-sm font-bold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : (
          <ChevronsDown
            className="size-4 transition-transform group-hover:translate-y-0.5"
            aria-hidden
          />
        )}
        {loading ? "Cargando…" : "Cargar más"}
      </motion.button>
      <span aria-hidden className="h-px w-16 bg-gradient-to-l from-transparent to-ink-line" />
    </div>
  );
}
