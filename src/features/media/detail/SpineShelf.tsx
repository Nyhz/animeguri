import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";
import type { MediaSummary } from "@/domain/media";
import { useStatusMap } from "@/library/hooks";
import { Seal } from "@/ui/Seal";

/**
 * Recomendaciones como lomos en una estantería: cada anime es un lomo de su color con el título
 * en vertical; al pasar el ratón (o con el foco) el lomo se abre y enseña la portada.
 */
export function SpineShelf({ items }: { items: MediaSummary[] }) {
  const [open, setOpen] = useState<number | null>(items[0]?.id ?? null);
  const statuses = useStatusMap();

  return (
    <div className="relative">
      <ul
        className="flex h-80 items-end gap-1.5 overflow-x-auto pb-3"
        onMouseLeave={() => setOpen(items[0]?.id ?? null)}
      >
        {items.map((m, i) => {
          const isOpen = open === m.id;
          const status = statuses?.get(m.id);
          return (
            <motion.li
              key={m.id}
              layout
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 260, damping: 28, delay: i * 0.03 }}
              className="h-full shrink-0"
              style={{ width: isOpen ? "12.5rem" : "3.25rem" }}
            >
              <Link
                to="/anime/$id"
                params={{ id: m.id }}
                onMouseEnter={() => setOpen(m.id)}
                onFocus={() => setOpen(m.id)}
                aria-label={m.title.display}
                className="relative block h-full overflow-hidden rounded-lg shadow-lg shadow-black/50 outline-none ring-white/10 focus-visible:ring-2"
                style={{
                  backgroundColor: m.cover.color ?? "#2f2a4a",
                  height: `${88 + ((m.id * 7) % 12)}%`,
                  marginTop: "auto",
                }}
              >
                {m.cover.url && (
                  <motion.img
                    src={m.cover.url}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="absolute inset-0 size-full object-cover"
                    animate={{ opacity: isOpen ? 1 : 0 }}
                    transition={{ duration: 0.25 }}
                  />
                )}
                {/* Lomo cerrado: degradado de su color y título vertical. */}
                <motion.span
                  className="absolute inset-0 flex flex-col items-center justify-between py-3"
                  style={{
                    background: `linear-gradient(90deg, color-mix(in oklab, ${m.cover.color ?? "#2f2a4a"} 60%, black), ${m.cover.color ?? "#2f2a4a"}, color-mix(in oklab, ${m.cover.color ?? "#2f2a4a"} 60%, black))`,
                  }}
                  animate={{ opacity: isOpen ? 0 : 1 }}
                  transition={{ duration: 0.2 }}
                >
                  {status ? (
                    <Seal status={status} size="xs" filled />
                  ) : (
                    <span className="font-display text-[0.6rem] text-white/60">巡</span>
                  )}
                  <span className="tategaki line-clamp-1 max-h-[80%] overflow-hidden text-xs font-bold text-white [text-orientation:mixed] [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]">
                    {m.title.display}
                  </span>
                  <span className="text-[0.6rem] text-white/70">{m.seasonYear}</span>
                </motion.span>
                {isOpen && (
                  <motion.span
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-3 pt-12"
                  >
                    <span className="line-clamp-2 text-sm leading-tight font-bold">
                      {m.title.display}
                    </span>
                    <span className="mt-0.5 block text-xs text-paper-muted">
                      {m.averageScore ? `${m.averageScore} de media` : m.seasonYear}
                    </span>
                  </motion.span>
                )}
              </Link>
            </motion.li>
          );
        })}
      </ul>
      {/* El estante. */}
      <div
        aria-hidden
        className="h-2.5 rounded-full bg-gradient-to-b from-ink-line to-ink-deep shadow-[0_8px_20px_rgba(0,0,0,0.6)]"
      />
    </div>
  );
}
