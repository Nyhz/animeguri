import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { parseRichText, type TextRun } from "@/lib/rich-text";

function Spoiler({ text }: { text: string }) {
  const [shown, setShown] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setShown(true)}
      aria-label={shown ? undefined : "Spoiler oculto, pulsa para mostrarlo"}
      className={cn(
        "rounded-sm px-0.5 text-left transition-colors",
        shown
          ? "cursor-text select-text"
          : "cursor-pointer bg-ink-line text-transparent hover:bg-paper-muted/40",
      )}
    >
      {text}
    </button>
  );
}

function Run({ run }: { run: TextRun }) {
  if (run.spoiler) return <Spoiler text={run.text} />;
  const className = cn(run.bold && "font-bold text-paper", run.italic && "italic");
  return className ? <span className={className}>{run.text}</span> : run.text;
}

interface RichTextProps {
  source: string | null;
  /** Líneas visibles antes de "Leer más". Sin valor, se muestra entero. */
  clampLines?: number;
  className?: string;
}

/** Descripción de AniList pintada sin HTML crudo, con spoilers que se revelan al pulsar. */
export function RichText({ source, clampLines, className }: RichTextProps) {
  const paragraphs = useMemo(() => parseRichText(source), [source]);
  const [expanded, setExpanded] = useState(false);
  if (!paragraphs.length) return null;

  const clamped = clampLines !== undefined && !expanded;
  const long = clampLines !== undefined && (source?.length ?? 0) > clampLines * 90;

  return (
    <div className={className}>
      <div
        className={cn(
          "space-y-3 leading-relaxed text-paper/85 select-text",
          clamped && long && "line-clamp-[var(--lines)]",
        )}
        style={clamped && long ? ({ "--lines": clampLines } as React.CSSProperties) : undefined}
      >
        {paragraphs.map((lines, p) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: texto estático
          <p key={p} className="max-w-[68ch]">
            {lines.map((runs, l) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: texto estático
              <span key={l}>
                {l > 0 && <br />}
                {runs.map((run, r) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: texto estático
                  <Run key={r} run={run} />
                ))}
              </span>
            ))}
          </p>
        ))}
      </div>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 text-sm font-medium text-[var(--accent)] hover:underline"
        >
          {expanded ? "Leer menos" : "Leer más"}
        </button>
      )}
    </div>
  );
}
