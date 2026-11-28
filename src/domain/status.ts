/** Estado de un anime en la lista del usuario. Común a AniList y MAL. */
export const LIST_STATUSES = ["watching", "completed", "on_hold", "dropped", "planning"] as const;

export type ListStatus = (typeof LIST_STATUSES)[number];

export const STATUS_LABEL: Record<ListStatus, string> = {
  watching: "Watching",
  completed: "Completed",
  on_hold: "On Hold",
  dropped: "Dropped",
  planning: "Plan to Watch",
};

/** Tecla para mover la entrada enfocada a cada estado (SPEC §2.3). */
export const STATUS_SHORTCUT: Record<ListStatus, string> = {
  watching: "w",
  completed: "c",
  on_hold: "h",
  dropped: "d",
  planning: "p",
};

export function isListStatus(value: string): value is ListStatus {
  return (LIST_STATUSES as readonly string[]).includes(value);
}
