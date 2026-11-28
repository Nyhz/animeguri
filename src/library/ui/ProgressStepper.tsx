import { Minus, Plus } from "lucide-react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { changeProgress } from "@/library/actions";

interface ProgressStepperProps {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
  size?: "sm" | "md";
}

/** Episodios vistos con botones -/+. El +1 es la acción más repetida de la app: botón grande. */
export function ProgressStepper({ media, entry, size = "md" }: ProgressStepperProps) {
  const progress = entry?.progress ?? 0;
  const max = media.episodes;
  const sm = size === "sm";
  const button = cn(
    "grid place-items-center rounded-md transition-colors hover:bg-ink-line disabled:opacity-30 disabled:hover:bg-transparent",
    sm ? "size-7" : "size-9",
  );
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-ink-line",
        sm ? "gap-0.5 p-0.5" : "gap-1 p-1",
      )}
    >
      <button
        type="button"
        aria-label="Restar un episodio"
        title="Restar un episodio (-)"
        disabled={progress <= 0}
        onClick={(e) => {
          e.stopPropagation();
          changeProgress(media, -1, entry);
        }}
        className={button}
      >
        <Minus className="size-4" />
      </button>
      <span className={cn("min-w-14 text-center tabular-nums", sm ? "text-xs" : "text-sm")}>
        <span className="font-bold">{progress}</span>
        <span className="text-paper-muted"> / {max ?? "?"}</span>
      </span>
      <button
        type="button"
        aria-label="Sumar un episodio"
        title="Sumar un episodio (+)"
        disabled={max !== null && progress >= max}
        onClick={(e) => {
          e.stopPropagation();
          changeProgress(media, 1, entry);
        }}
        className={cn(button, "text-[var(--accent)]")}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
