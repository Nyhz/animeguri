import { ChevronDown, Plus } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useEffect, useState } from "react";
import type { MediaSummary } from "@/domain/media";
import { STATUS_LABEL } from "@/domain/status";
import { usePaletteOpen } from "@/features/search/palette-store";
import { setStatus } from "@/library/actions";
import { useEntry } from "@/library/hooks";
import { useSession } from "@/library/session";
import { handleEntryShortcut } from "@/library/shortcuts";
import { MENU_CONTENT } from "@/ui/menu";
import { NotesEditor } from "./NotesEditor";
import { ProgressStepper } from "./ProgressStepper";
import { ScorePicker } from "./ScorePicker";
import { StatusDot } from "./StatusDot";
import { StatusMenuItems } from "./StatusMenuItems";

/** Acciones de lista en la ficha de un anime. Los atajos funcionan en toda la página. */
export function ListActions({ media }: { media: MediaSummary }) {
  const session = useSession();
  const entry = useEntry(media.id);
  const [notesOpen, setNotesOpen] = useState(false);
  const paletteOpen = usePaletteOpen();
  const signedIn = session.status === "signed-in";
  const format = signedIn ? session.viewer.scoreFormat : "POINT_10";

  useEffect(() => {
    if (!signedIn || paletteOpen || notesOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      // Con un menú de Radix abierto, las teclas son suyas.
      if (document.querySelector("[data-radix-popper-content-wrapper]")) return;
      handleEntryShortcut(event, media, entry, { openNotes: () => setNotesOpen(true) });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [signedIn, paletteOpen, notesOpen, media, entry]);

  if (!entry) {
    return (
      <div className="mt-6 flex items-center">
        <button
          type="button"
          onClick={() => setStatus(media, "planning")}
          className="inline-flex h-10 items-center gap-2 rounded-l-lg bg-[var(--accent)] px-4 text-sm font-bold text-ink hover:brightness-110"
          title="Añadir a Plan to Watch (P)"
        >
          <Plus className="size-4" aria-hidden />
          Añadir a Plan to Watch
        </button>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            aria-label="Añadir a otra lista"
            className="grid h-10 w-9 place-items-center rounded-r-lg border-l border-ink/30 bg-[var(--accent)] text-ink hover:brightness-110"
          >
            <ChevronDown className="size-4" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="start" sideOffset={6} className={MENU_CONTENT}>
              <StatusMenuItems media={media} entry={entry} kind="dropdown" />
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="inline-flex h-10 items-center gap-2.5 rounded-lg border border-ink-line bg-ink-raised px-3.5 text-sm font-medium hover:border-paper-muted">
          <StatusDot status={entry.status} className="size-2.5" />
          {entry.rewatching ? "Re-viendo" : STATUS_LABEL[entry.status]}
          <ChevronDown className="size-4 text-paper-muted" aria-hidden />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={6} className={MENU_CONTENT}>
            <StatusMenuItems media={media} entry={entry} kind="dropdown" />
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <ProgressStepper media={media} entry={entry} />
      <ScorePicker media={media} entry={entry} format={format} />
      <NotesEditor media={media} entry={entry} open={notesOpen} onOpenChange={setNotesOpen} />
    </div>
  );
}
