import { Clapperboard, LoaderCircle, Play, Search, Tv } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { stremioHint, stremioLabel, useStremio } from "@/playback/stremio/use-stremio";
import { Tooltip } from "@/ui/Tooltip";

/** Morado de Stremio: se reconoce de un vistazo al lado de las plataformas oficiales. */
const STREMIO = "#7b5bf5";

const ICONS = { episode: Play, series: Tv, movie: Clapperboard, search: Search } as const;

/**
 * "Ver en Stremio" en la fila "Dónde verlo": abre el siguiente episodio sin ver en la ficha de
 * Stremio (con su lista de fuentes, sin reproducir), la serie si no hay episodio que abrir, o la
 * búsqueda si no la encuentra. Mientras busca, late; al pulsar, el icono sale disparado.
 */
export function StremioButton({ media }: { media: MediaSummary }) {
  const { action, pending, open } = useStremio(media);
  const [launches, setLaunches] = useState(0);
  const Icon = pending ? LoaderCircle : ICONS[action.link.kind];
  const label = pending ? "Stremio" : stremioLabel(action);

  return (
    <Tooltip label={pending ? "Buscando en Stremio…" : stremioHint(action, media.title.display)}>
      <motion.button
        type="button"
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => {
          setLaunches((n) => n + 1);
          void open();
        }}
        aria-label={pending ? "Ver en Stremio" : `Stremio: ${label}`}
        className="group flex h-10 items-center gap-2 overflow-hidden rounded-xl pr-3.5 pl-2.5 text-sm font-bold text-white shadow-lg ring-1 shadow-black/40 ring-white/15"
        style={{ backgroundColor: STREMIO }}
      >
        <span className="relative grid size-6 place-items-center rounded-lg bg-white/18">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`${action.link.kind}-${pending}-${launches}`}
              initial={launches > 0 ? { x: -14, opacity: 0 } : { scale: 0.4, opacity: 0 }}
              animate={{ x: 0, scale: 1, opacity: 1 }}
              exit={{ x: 16, opacity: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 26 }}
              className="grid place-items-center"
            >
              <Icon
                className={cn("size-3.5", pending && "animate-spin motion-reduce:animate-none")}
                strokeWidth={3}
                fill={action.link.kind === "episode" && !pending ? "currentColor" : "none"}
                aria-hidden
              />
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="flex items-baseline gap-1.5 whitespace-nowrap">
          {!pending && <span className="text-xs font-medium text-white/70">Stremio</span>}
          <motion.span
            key={label}
            initial={{ y: 6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
          >
            {label}
          </motion.span>
        </span>
      </motion.button>
    </Tooltip>
  );
}
