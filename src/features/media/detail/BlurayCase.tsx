import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { MediaSummary } from "@/domain/media";
import { CompletionStamp } from "@/library/ui/CompletionStamp";
import { coverLayoutId } from "@/ui/MediaCard";

const DEPTH = 40; // grosor del estuche en px
const PERSPECTIVE = "perspective(1100px)";
const SPINE_FADE = "linear-gradient(to bottom, black 85%, transparent)";

// Estuches pintados ya por el esqueleto de la ficha: el de la cabecera, al sustituirlo, no repite
// la entrada (girar desde más ladeado), que se vería como un salto.
const introduced = new Set<number>();

/**
 * La portada como un estuche físico sacado de la estantería: ladeado, con el lomo visible y el
 * título en vertical. Al pasar el ratón se endereza hacia ti.
 *
 * Portada y lomo se transforman cada uno con su propia perspectiva y comparten el borde de giro
 * (que queda en z = 0), así encajan sin `preserve-3d`, que WebKit aplana con facilidad.
 */
export function BlurayCase({
  media,
  placeholder = false,
}: {
  media: MediaSummary;
  /** Lo pinta el esqueleto mientras carga la ficha; el de la cabecera lo sustituirá. */
  placeholder?: boolean;
}) {
  const [hover, setHover] = useState(false);
  // Se lee al montar (sin modificar nada: en modo estricto el inicializador corre dos veces).
  const [intro] = useState(() => placeholder || !introduced.has(media.id));
  useEffect(() => {
    if (placeholder) introduced.add(media.id);
    else introduced.delete(media.id);
  }, [placeholder, media.id]);
  const spineTitle = media.title.native ?? media.title.display;
  const color = media.cover.color ?? "#2f2a4a";
  // Poco girado: se ve el lomo sin que la portada parezca estrecha.
  const front = hover ? 4 : 14;
  const spring = { type: "spring" as const, stiffness: 160, damping: 20 };

  return (
    <motion.div
      layoutId={coverLayoutId(media.id)}
      className="relative shrink-0"
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
    >
      <div className="flex">
        {/* Lomo. */}
        <motion.div
          aria-hidden
          className="relative flex items-center justify-center overflow-hidden"
          style={{
            width: DEPTH,
            transformOrigin: "right center",
            background: `linear-gradient(90deg, color-mix(in oklab, ${color} 45%, black), color-mix(in oklab, ${color} 80%, black))`,
          }}
          initial={intro ? { transform: `${PERSPECTIVE} rotateY(-64deg)` } : false}
          animate={{ transform: `${PERSPECTIVE} rotateY(${front - 90}deg)` }}
          transition={spring}
        >
          <span className="font-display absolute top-3 text-[0.65rem] text-white/70">巡</span>
          {/* Absoluto para que un título largo no alargue el lomo (y con él, estire la portada):
              la altura la marca la portada y el título se desvanece si no cabe. */}
          <div
            className="absolute inset-x-0 top-9 bottom-4 flex justify-center overflow-hidden"
            style={{ maskImage: SPINE_FADE, WebkitMaskImage: SPINE_FADE }}
          >
            <span className="tategaki text-sm font-bold whitespace-nowrap text-white/90 [text-orientation:mixed]">
              {spineTitle}
            </span>
          </div>
        </motion.div>

        {/* Portada. */}
        <motion.div
          className="relative aspect-[2/3] w-60 self-start overflow-hidden rounded-r-md shadow-[22px_26px_50px_-14px_rgba(0,0,0,0.8)]"
          style={{ transformOrigin: "left center", backgroundColor: color }}
          initial={intro ? { transform: `${PERSPECTIVE} rotateY(26deg) scale(1)` } : false}
          animate={{ transform: `${PERSPECTIVE} rotateY(${front}deg) scale(${hover ? 1.03 : 1})` }}
          transition={spring}
        >
          {media.cover.url && (
            <img
              src={media.cover.url}
              alt=""
              draggable={false}
              className="size-full object-cover"
            />
          )}
          {/* Brillo del plástico y bisagra del estuche. */}
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/30" />
          <span className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/50 to-transparent" />
          <CompletionStamp mediaId={media.id} size="lg" />
        </motion.div>
      </div>
      {/* Sombra en el "estante". */}
      <div
        aria-hidden
        className="mx-auto mt-4 h-3 rounded-[50%] bg-black/50 blur-md transition-all duration-500"
        style={{ width: hover ? "92%" : "78%" }}
      />
    </motion.div>
  );
}
