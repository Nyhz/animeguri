/** Estado de un anime en la lista del usuario. Común a AniList y MAL. Este es el orden por defecto. */
export const LIST_STATUSES = ["planning", "watching", "on_hold", "completed", "dropped"] as const;

export type ListStatus = (typeof LIST_STATUSES)[number];

export const STATUS_LABEL: Record<ListStatus, string> = {
  planning: "Plan to Watch",
  watching: "Watching",
  on_hold: "On Hold",
  completed: "Completed",
  dropped: "Dropped",
};

/** Kanji del sello (hanko) de cada estado: 予定, 視聴中, 休止, 完了, 中断. */
export const STATUS_SEAL: Record<ListStatus, string> = {
  planning: "予",
  watching: "視",
  on_hold: "休",
  completed: "完",
  dropped: "断",
};

/** Tecla para mover la entrada enfocada a cada estado (SPEC §2.3). */
export const STATUS_SHORTCUT: Record<ListStatus, string> = {
  planning: "p",
  watching: "w",
  on_hold: "h",
  completed: "c",
  dropped: "d",
};

export function isListStatus(value: string): value is ListStatus {
  return (LIST_STATUSES as readonly string[]).includes(value);
}
