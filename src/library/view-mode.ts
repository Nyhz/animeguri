import { createLocalStore } from "@/lib/local-store";

export type ViewMode = "grid" | "list";

export const libraryViewMode = createLocalStore<ViewMode>(
  "animeguri:library-view",
  "grid",
  (v): v is ViewMode => v === "grid" || v === "list",
);
