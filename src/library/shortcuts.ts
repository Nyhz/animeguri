import type { LibraryEntry } from "@/domain/library";
import type { MediaSummary } from "@/domain/media";
import { LIST_STATUSES, STATUS_SHORTCUT } from "@/domain/status";
import { changeProgress, setScore, setStatus } from "./actions";

const STATUS_BY_KEY = new Map(LIST_STATUSES.map((s) => [STATUS_SHORTCUT[s], s]));

export function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest("input, textarea, select, [contenteditable=true]"))
  );
}

/**
 * Atajos de lista sobre un anime (SPEC §2.3). Devuelve `true` si ha gestionado la tecla.
 * W/C/H/D/P estado · +/- episodio · 1–9 nota (0 = 10) · Retroceso borra la nota · N notas.
 */
export function handleEntryShortcut(
  event: KeyboardEvent | React.KeyboardEvent,
  media: MediaSummary,
  entry: LibraryEntry | undefined,
  actions: { openNotes?: () => void } = {},
): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return false;
  const key = event.key.toLowerCase();

  const status = STATUS_BY_KEY.get(key);
  if (status) {
    setStatus(media, status, entry);
  } else if (key === "+" || key === "=") {
    changeProgress(media, 1, entry);
  } else if (key === "-" || key === "_") {
    changeProgress(media, -1, entry);
  } else if (/^[0-9]$/.test(key)) {
    setScore(media, key === "0" ? 100 : Number(key) * 10, entry);
  } else if (key === "backspace") {
    if (entry?.score) setScore(media, 0, entry);
  } else if (key === "n" && actions.openNotes) {
    actions.openNotes();
  } else {
    return false;
  }
  event.preventDefault();
  return true;
}
