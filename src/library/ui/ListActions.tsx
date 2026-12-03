import { ChevronDown, Play, Plus } from "lucide-react";
import { motion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import type { MediaSummary } from "@/domain/media";
import { changeProgress, setStatus } from "@/library/actions";
import { useEntry } from "@/library/hooks";
import { useSession } from "@/library/session";
import { MENU_CONTENT, useMenuFocusReturn } from "@/ui/menu";
import { Tooltip } from "@/ui/Tooltip";
import { NotesEditor } from "./NotesEditor";
import { ProgressStepper } from "./ProgressStepper";
import { ScorePicker } from "./ScorePicker";
import { StatusMenuItems } from "./StatusMenuItems";
import { StatusPicker } from "./StatusPicker";

/** Acciones de lista en la ficha de un anime. */
export function ListActions({ media }: { media: MediaSummary }) {
  const session = useSession();
  const entry = useEntry(media.id);
  const [notesOpen, setNotesOpen] = useState(false);
  const signedIn = session.status === "signed-in";
  const format = signedIn ? session.viewer.scoreFormat : "POINT_10";
  const focus = useMenuFocusReturn();

  if (!entry) {
    return (
      <div className="mt-6 flex items-center gap-3">
        <div className="flex items-center">
          <Tooltip label="Añadir a Plan to Watch">
            <motion.button
              type="button"
              onClick={() => setStatus(media, "planning")}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              className="inline-flex h-11 items-center gap-2 rounded-l-full bg-[var(--accent)] pr-4 pl-5 text-sm font-bold text-ink shadow-[0_8px_24px_-8px_var(--accent)] hover:brightness-110"
            >
              <Plus className="size-4" strokeWidth={3} aria-hidden />
              Añadir a Plan to Watch
            </motion.button>
          </Tooltip>
          <DropdownMenu.Root>
            <Tooltip label="Añadir a otra lista">
              <DropdownMenu.Trigger
                {...focus.trigger}
                aria-label="Añadir a otra lista"
                className="grid h-11 w-10 place-items-center rounded-r-full border-l border-ink/25 bg-[var(--accent)] text-ink hover:brightness-110"
              >
                <ChevronDown className="size-4" />
              </DropdownMenu.Trigger>
            </Tooltip>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                {...focus.content}
                align="start"
                sideOffset={8}
                className={MENU_CONTENT}
              >
                <StatusMenuItems media={media} entry={entry} kind="dropdown" />
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
        <Tooltip label="Empezar a verlo: episodio 1">
          <motion.button
            type="button"
            onClick={() => changeProgress(media, 1, entry)}
            whileTap={{ scale: 0.96 }}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-ink-line bg-ink-deep/70 px-4 text-sm font-bold backdrop-blur-sm hover:border-status-watching hover:text-status-watching"
          >
            <Play className="size-4" aria-hidden />
            Empezar a verlo
          </motion.button>
        </Tooltip>
      </div>
    );
  }

  return (
    // Abajo: la cinta de la nota lleva encima la pegatina con la cifra y es más alta que el resto.
    <div className="mt-6 flex flex-wrap items-end gap-3">
      <StatusPicker media={media} entry={entry} />
      <ProgressStepper media={media} entry={entry} />
      <ScorePicker media={media} entry={entry} format={format} />
      <NotesEditor media={media} entry={entry} open={notesOpen} onOpenChange={setNotesOpen} />
    </div>
  );
}
