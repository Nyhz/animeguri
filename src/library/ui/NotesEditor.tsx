import { NotebookPen } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef, useState } from "react";
import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { setNotes } from "@/library/actions";
import { Tooltip } from "@/ui/Tooltip";

interface NotesEditorProps {
  media: MediaSummary;
  entry: LibraryEntry | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AUTOSAVE_MS = 800;

/** Notas personales. Se guardan solas mientras escribes y al cerrar; sin botón de guardar. */
export function NotesEditor({ media, entry, open, onOpenChange }: NotesEditorProps) {
  const saved = entry?.notes ?? "";
  const [draft, setDraft] = useState(saved);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Al abrir, se parte de lo guardado. Solo al abrir: mientras escribes, el autoguardado cambia
  // `saved` (recortado) y resincronizar se comería los espacios y saltos de línea del final.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(saved);
  }

  function flush(value: string) {
    clearTimeout(timer.current);
    setNotes(media, value.trim(), entry);
  }

  function onChange(value: string) {
    setDraft(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush(value), AUTOSAVE_MS);
  }

  const dirty = draft.trim() !== saved;

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) flush(draft);
        onOpenChange(next);
      }}
    >
      <Tooltip label="Tus notas sobre este anime">
        <Popover.Trigger
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-full border border-ink-line bg-ink-deep/70 px-4 text-sm font-bold backdrop-blur-sm transition-colors hover:border-[var(--accent)]",
            saved && "text-[var(--accent)]",
          )}
        >
          <NotebookPen className="size-4" aria-hidden />
          {saved ? "Tus notas" : "Añadir notas"}
        </Popover.Trigger>
      </Tooltip>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          className="z-50 w-96 rounded-2xl border border-ink-line bg-ink-raised p-3 shadow-2xl shadow-black/60"
        >
          <textarea
            // biome-ignore lint/a11y/noAutofocus: el popover se abre para escribir
            autoFocus
            value={draft}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Qué te ha parecido, en qué episodio lo dejaste, con quién lo ves…"
            rows={6}
            className="w-full resize-none rounded-xl bg-ink-deep p-3 text-sm leading-relaxed outline-none select-text placeholder:text-paper-muted focus-visible:outline-none"
          />
          <p className="mt-2 text-xs text-paper-muted">
            {dirty ? "Guardando al dejar de escribir…" : saved ? "Guardado" : "Se guarda solo."}
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
