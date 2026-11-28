import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MediaSummary } from "@/domain/media";
import { MediaCard } from "@/ui/MediaCard";
import { Tooltip } from "@/ui/Tooltip";

interface RecommendationsRowProps {
  items: { media: MediaSummary; rating: number }[];
}

/**
 * Recomendaciones como una fila de portadas que se desliza con las flechas o con scroll lateral.
 * Cada portada dice cuánta gente la recomienda y se puede añadir sin abrirla.
 */
export function RecommendationsRow({ items }: RecommendationsRowProps) {
  const scroller = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const updateEdges = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
    });
  }, []);

  // Al montar y cada vez que cambia el ancho (ventana, raíl), por si ahora cabe todo o ya no.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges]);

  function scrollBy(direction: 1 | -1) {
    const el = scroller.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <ul
        ref={scroller}
        onScroll={updateEdges}
        className="-mx-2 flex snap-x snap-mandatory scroll-px-2 gap-6 overflow-x-auto scroll-smooth px-2 pt-1 pb-4 [scrollbar-width:none]"
      >
        {items.map(({ media, rating }, i) => (
          <motion.li
            key={media.id}
            className="w-44 shrink-0 snap-start"
            // Entran desde abajo, no desde un lado: un desplazamiento horizontal hace que el
            // scroll-snap recoloque la fila durante la animación (aparecía la flecha izquierda y
            // al acabar la fila saltaba).
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              type: "spring",
              stiffness: 240,
              damping: 26,
              delay: Math.min(i, 6) * 0.04,
            }}
          >
            <MediaCard
              media={media}
              label={rating > 0 ? `${rating.toLocaleString("es")} lo recomiendan` : undefined}
            />
          </motion.li>
        ))}
      </ul>

      {/* Desvanecidos y flechas en los bordes con más contenido. */}
      <AnimatePresence>
        {!edges.start && <Edge key="left" side="left" onClick={() => scrollBy(-1)} />}
        {!edges.end && <Edge key="right" side="right" onClick={() => scrollBy(1)} />}
      </AnimatePresence>
    </div>
  );
}

function Edge({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const left = side === "left";
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={`pointer-events-none absolute top-0 bottom-4 flex w-24 items-start pt-28 ${left ? "-left-2 justify-start bg-gradient-to-r" : "-right-2 justify-end bg-gradient-to-l"} from-ink to-transparent`}
    >
      <Tooltip label={left ? "Anteriores" : "Más recomendaciones"}>
        <motion.button
          type="button"
          aria-label={left ? "Ver anteriores" : "Ver más recomendaciones"}
          onClick={onClick}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="pointer-events-auto grid size-11 place-items-center rounded-full border border-ink-line bg-ink-raised/90 shadow-xl backdrop-blur-sm hover:border-[var(--accent)]"
        >
          {left ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
        </motion.button>
      </Tooltip>
    </motion.div>
  );
}
