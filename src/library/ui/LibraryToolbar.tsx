import { ArrowDownWideNarrow, Check } from "lucide-react";
import { motion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import type { LibraryEntry } from "@/domain/library";
import type { ListStatus } from "@/domain/status";
import { cn } from "@/lib/cn";
import {
  type LibraryFilters,
  librarySort,
  NO_FILTERS,
  SORT_KEYS,
  SORT_LABEL,
  type SortKey,
  unwatchedCount,
} from "@/library/sort";
import { MENU_CONTENT, MENU_ITEM, useMenuFocusReturn } from "@/ui/menu";

interface LibraryToolbarProps {
  status: ListStatus;
  all: LibraryEntry[];
  sortKey: SortKey;
  filters: LibraryFilters;
  onFiltersChange: (filters: LibraryFilters) => void;
}

/** Filtros rápidos (solo los que tienen sentido en esta lista) y el orden. */
export function LibraryToolbar({
  status,
  all,
  sortKey,
  filters,
  onFiltersChange,
}: LibraryToolbarProps) {
  const focus = useMenuFocusReturn();
  const airingCount = all.filter((e) => e.media.status === "RELEASING").length;
  const unwatched = all.filter((e) => unwatchedCount(e) > 0).length;
  const set = (patch: Partial<LibraryFilters>) => onFiltersChange({ ...filters, ...patch });

  const chips: {
    key: string;
    label: string;
    count?: number;
    active: boolean;
    toggle: () => void;
  }[] = [];
  if (unwatched > 0 && status !== "completed") {
    chips.push({
      key: "unwatched",
      label: "Con episodios sin ver",
      count: unwatched,
      active: filters.unwatched,
      toggle: () => set({ unwatched: !filters.unwatched }),
    });
  }
  if (airingCount > 0) {
    chips.push({
      key: "airing",
      label: "En emisión",
      count: airingCount,
      active: filters.airing,
      toggle: () => set({ airing: !filters.airing }),
    });
  }
  for (const [format, label] of [
    ["tv", "TV"],
    ["movie", "Películas"],
    ["other", "OVA, ONA y especiales"],
  ] as const) {
    chips.push({
      key: format,
      label,
      active: filters.format === format,
      toggle: () => set({ format: filters.format === format ? "all" : format }),
    });
  }

  return (
    <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((chip) => (
          <motion.button
            key={chip.key}
            type="button"
            aria-pressed={chip.active}
            onClick={chip.toggle}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
              chip.active
                ? "border-[var(--accent)] bg-[var(--accent)] text-ink"
                : "border-ink-line bg-ink-deep/60 text-paper-muted hover:border-paper-muted hover:text-paper",
            )}
          >
            {chip.active && <Check className="size-3.5" strokeWidth={3} />}
            {chip.label}
            {chip.count !== undefined && (
              <span className={chip.active ? "opacity-70" : "opacity-60"}>{chip.count}</span>
            )}
          </motion.button>
        ))}
        {filters !== NO_FILTERS && (
          <button
            type="button"
            onClick={() => onFiltersChange(NO_FILTERS)}
            className="px-2 text-sm text-paper-muted underline-offset-4 hover:text-paper hover:underline"
          >
            Quitar filtros
          </button>
        )}
      </div>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          {...focus.trigger}
          className="inline-flex items-center gap-2 rounded-full border border-ink-line bg-ink-deep/60 px-4 py-1.5 text-sm hover:border-paper-muted"
        >
          <ArrowDownWideNarrow className="size-4 text-paper-muted" aria-hidden />
          <span className="text-paper-muted">Ordenar:</span>
          <span className="font-bold">{SORT_LABEL[sortKey]}</span>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            {...focus.content}
            align="end"
            sideOffset={8}
            className={MENU_CONTENT}
          >
            {SORT_KEYS.map((key) => (
              <DropdownMenu.Item
                key={key}
                className={MENU_ITEM}
                onSelect={() => librarySort.set((current) => ({ ...current, [status]: key }))}
              >
                <Check
                  className={cn("size-4", key === sortKey ? "text-[var(--accent)]" : "invisible")}
                />
                {SORT_LABEL[key]}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
