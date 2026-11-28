import { AnimatePresence, motion } from "motion/react";
import { type RefObject, useEffect, useState } from "react";
import { MAIN_SCROLL_ID } from "@/app/constants";
import type { MediaSummary } from "@/domain/media";
import { useEntry } from "@/library/hooks";
import { ProgressStepper } from "@/library/ui/ProgressStepper";
import { StatusPicker } from "@/library/ui/StatusPicker";
import { Tooltip } from "@/ui/Tooltip";

/** Barra compacta que aparece al dejar atrás la cabecera: título y +1 siempre a mano. */
export function StickyBar({
  media,
  heroRef,
}: {
  media: MediaSummary;
  heroRef: RefObject<HTMLElement | null>;
}) {
  const [visible, setVisible] = useState(false);
  const entry = useEntry(media.id);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const observer = new IntersectionObserver(([e]) => setVisible(e ? !e.isIntersecting : false), {
      root: document.getElementById(MAIN_SCROLL_ID),
      rootMargin: "-120px 0px 0px 0px",
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [heroRef]);

  return (
    <div className="pointer-events-none sticky top-16 z-20 -mb-16 h-16 px-10">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className="pointer-events-auto flex items-center gap-4 rounded-2xl border border-ink-line bg-ink-raised/85 p-2 pr-3 shadow-2xl shadow-black/50 backdrop-blur-xl"
          >
            <span
              className="block h-12 w-8 shrink-0 overflow-hidden rounded-md"
              style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
            >
              {media.cover.url && (
                <img src={media.cover.url} alt="" className="size-full object-cover" />
              )}
            </span>
            <Tooltip label={media.title.display} whenTruncated>
              <p className="font-display line-clamp-1 flex-1 text-lg">{media.title.display}</p>
            </Tooltip>
            {entry && <StatusPicker media={media} entry={entry} variant="seal" />}
            <ProgressStepper media={media} entry={entry} size="sm" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
