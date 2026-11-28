import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { mediaDetailQuery } from "@/catalog/media-detail";
import { readableAccent } from "@/lib/color";
import { setStatus } from "@/library/actions";
import { closeCompletion, useCompletion } from "@/library/completion";
import { useEntry, useStatusMap } from "@/library/hooks";
import { useSession } from "@/library/session";
import { Seal } from "@/ui/Seal";
import { StatusIcon } from "@/ui/StatusIcon";
import { ScorePicker } from "./ScorePicker";

const AUTO_CLOSE_MS = 14_000;

/**
 * El momento de terminar una serie: el sello 完, la nota (sin abrir la ficha) y, si hay secuela
 * que aún no está en tu lista, añadirla con un clic. Se cierra sola si no la tocas.
 */
export function CompletionPanel() {
  const completion = useCompletion();
  return (
    <AnimatePresence>
      {completion && <Panel key={completion.key} completion={completion} />}
    </AnimatePresence>
  );
}

function Panel({ completion }: { completion: NonNullable<ReturnType<typeof useCompletion>> }) {
  const { media, undo } = completion;
  const session = useSession();
  const entry = useEntry(media.id);
  const statuses = useStatusMap();
  // La ficha suele estar en caché; si no, una sola petición para saber si hay secuela.
  const detail = useQuery(mediaDetailQuery(media.id));
  const sequel = detail.data?.relations.find(
    (r) => r.relation === "SEQUEL" && r.media.type === "ANIME",
  )?.media;
  const sequelStatus = sequel ? statuses?.get(sequel.id) : undefined;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [rated, setRated] = useState(false);
  const scoreAtOpen = useRef(entry?.score ?? 0);
  const format = session.status === "signed-in" ? session.viewer.scoreFormat : "POINT_10";

  // Cerrar sola salvo que el ratón esté encima o el foco dentro (puntuando con teclado);
  // Escape la cierra.
  useEffect(() => {
    if (hovered || focused) return;
    const timer = setTimeout(closeCompletion, AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [hovered, focused]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCompletion();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if ((entry?.score ?? 0) !== scoreAtOpen.current) setRated(true);
  }, [entry?.score]);

  const accent = readableAccent(media.cover.color);

  return (
    <motion.section
      role="dialog"
      aria-label={`Has terminado ${media.title.display}`}
      initial={{ opacity: 0, y: 60, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 40, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className="fixed bottom-6 left-1/2 z-50 w-[min(44rem,calc(100vw-8rem))] -translate-x-1/2 overflow-hidden rounded-3xl border border-[var(--accent)]/40 bg-ink-raised shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
      style={{ "--accent": accent ?? undefined } as CSSProperties}
    >
      <span
        aria-hidden
        className="screentone screentone-fade absolute inset-0 text-status-completed opacity-15"
      />
      <div className="relative flex gap-5 p-5">
        <div className="relative w-24 shrink-0">
          <div
            className="aspect-[2/3] overflow-hidden rounded-xl shadow-lg shadow-black/50"
            style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
          >
            {media.cover.url && (
              <img src={media.cover.url} alt="" className="size-full object-cover" />
            )}
          </div>
          <span className="absolute -right-3 -bottom-3">
            <Seal status="completed" size="md" filled stamp />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-status-completed">Has terminado</p>
          <h2 className="font-display mt-1 line-clamp-1 text-2xl">{media.title.display}</h2>

          <div className="mt-4">
            <p className="mb-2 text-sm text-paper-muted">
              {rated ? "Nota guardada." : "¿Qué nota le das?"}
            </p>
            <ScorePicker media={media} entry={entry} format={format} silent />
          </div>

          {sequel && !sequelStatus && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 flex items-center gap-3 rounded-2xl bg-ink/60 p-2 pr-3"
            >
              <span
                className="block h-14 w-10 shrink-0 overflow-hidden rounded-md"
                style={{ backgroundColor: sequel.cover.color ?? "var(--color-ink-line)" }}
              >
                {sequel.cover.url && (
                  <img src={sequel.cover.url} alt="" className="size-full object-cover" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-paper-muted">Sigue con la secuela</span>
                <Link
                  to="/anime/$id"
                  params={{ id: sequel.id }}
                  onClick={closeCompletion}
                  className="line-clamp-1 text-sm font-bold hover:text-[var(--accent)]"
                >
                  {sequel.title.display}
                </Link>
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setStatus(sequel, "planning")}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-ink hover:brightness-110"
              >
                <Plus className="size-3.5" strokeWidth={3} />
                Plan to Watch
              </motion.button>
            </motion.div>
          )}
          {sequel && sequelStatus && (
            <p className="mt-5 flex items-center gap-2 text-sm text-paper-muted">
              <StatusIcon status={sequelStatus} size="xs" />
              La secuela, {sequel.title.display}, ya está en tu lista.
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end justify-between">
          <button
            type="button"
            aria-label="Cerrar"
            onClick={closeCompletion}
            className="grid size-8 place-items-center rounded-full text-paper-muted hover:bg-ink-line hover:text-paper"
          >
            <X className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              undo();
              closeCompletion();
            }}
            className="text-xs text-paper-muted underline-offset-4 hover:text-paper hover:underline"
          >
            Deshacer
          </button>
        </div>
      </div>
      {/* Barra de tiempo hasta que se cierra sola (se pausa con el ratón encima). */}
      {!hovered && (
        <motion.span
          aria-hidden
          className="absolute bottom-0 left-0 h-0.5 bg-[var(--accent)]"
          initial={{ width: "100%" }}
          animate={{ width: "0%" }}
          transition={{ duration: AUTO_CLOSE_MS / 1000, ease: "linear" }}
        />
      )}
    </motion.section>
  );
}
