import { motion } from "motion/react";
import type { MediaSummary } from "@/domain/media";
import { CompletionStamp } from "@/library/ui/CompletionStamp";
import { coverLayoutId } from "@/ui/MediaCard";

const DEPTH = 30; // grosor del estuche en px

/**
 * La portada como un estuche físico sacado de la estantería: ladeado, con el lomo visible y el
 * título en vertical. Al pasar el ratón se endereza hacia ti.
 */
export function BlurayCase({ media }: { media: MediaSummary }) {
  const spineTitle = media.title.native ?? media.title.display;
  const color = media.cover.color ?? "#2f2a4a";

  return (
    <motion.div
      layoutId={coverLayoutId(media.id)}
      className="group relative w-60 shrink-0 [perspective:1400px]"
    >
      <motion.div
        className="relative aspect-[2/3] [transform-style:preserve-3d]"
        initial={{ rotateY: 34, rotateX: 4 }}
        animate={{ rotateY: 24, rotateX: 2 }}
        whileHover={{ rotateY: 6, rotateX: 0, scale: 1.03 }}
        transition={{ type: "spring", stiffness: 140, damping: 18 }}
      >
        {/* Lomo: perpendicular a la portada, por su borde izquierdo. */}
        <div
          aria-hidden
          className="absolute top-0 left-0 flex h-full items-center justify-center overflow-hidden"
          style={{
            width: DEPTH,
            transformOrigin: "left center",
            transform: "rotateY(90deg)",
            background: `linear-gradient(90deg, color-mix(in oklab, ${color} 55%, black), color-mix(in oklab, ${color} 85%, black))`,
          }}
        >
          <span className="font-display tategaki max-h-[85%] overflow-hidden text-sm text-white/90 [text-orientation:mixed]">
            {spineTitle}
          </span>
          <span className="font-display absolute bottom-3 text-[0.6rem] text-white/70">巡</span>
        </div>

        {/* Portada. */}
        <div
          className="absolute inset-0 overflow-hidden rounded-r-md shadow-[18px_24px_50px_-12px_rgba(0,0,0,0.75)]"
          style={{ backgroundColor: color }}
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
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/25" />
          <span className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/45 to-transparent" />
          <CompletionStamp mediaId={media.id} size="lg" />
        </div>
      </motion.div>
      {/* Reflejo en el "estante". */}
      <div
        aria-hidden
        className="mx-auto mt-4 h-3 w-4/5 rounded-[50%] bg-black/50 blur-md transition-all duration-500 group-hover:w-11/12"
      />
    </motion.div>
  );
}
