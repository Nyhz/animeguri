import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { LayoutGrid, Rows3, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, useMemo } from "react";
import { usePageTitle } from "@/app/history";
import { isListStatus, type ListStatus, STATUS_LABEL, STATUS_SEAL } from "@/domain/status";
import { PALETTE_SHORTCUT, setPaletteOpen } from "@/features/search/palette-store";
import { cn } from "@/lib/cn";
import { useNow } from "@/lib/use-now";
import { useLibrary } from "@/library/hooks";
import { useSession } from "@/library/session";
import {
  filterEntries,
  type LibraryFilters,
  librarySort,
  NO_FILTERS,
  sortEntries,
} from "@/library/sort";
import { LibraryCard } from "@/library/ui/LibraryCard";
import { LibraryRow } from "@/library/ui/LibraryRow";
import { LibraryToolbar } from "@/library/ui/LibraryToolbar";
import { SignInPrompt } from "@/library/ui/SignInPrompt";
import { libraryViewMode } from "@/library/view-mode";
import { MEDIA_GRID, MediaCardSkeleton } from "@/ui/MediaCard";
import { Seal } from "@/ui/Seal";
import { ErrorState } from "@/ui/states";
import { Tooltip } from "@/ui/Tooltip";

const SUBTITLE: Record<ListStatus, string> = {
  planning: "Lo que te espera.",
  watching: "Lo que estás viendo ahora.",
  on_hold: "En pausa, para cuando te apetezca.",
  completed: "Todo lo que has terminado.",
  dropped: "Lo que dejaste a medias.",
};

export function StatusPage() {
  const { status } = useParams({ from: "/list/$status" });
  if (!isListStatus(status)) return <p className="p-10 text-paper-muted">Esta lista no existe.</p>;
  return <StatusView key={status} status={status} />;
}

function StatusView({ status }: { status: ListStatus }) {
  usePageTitle(STATUS_LABEL[status]);
  const session = useSession();
  const library = useLibrary();
  const view = libraryViewMode.use();
  const now = useNow();
  // Texto y filtros en la URL: al volver de una ficha siguen como estaban.
  const search = useSearch({ from: "/list/$status" });
  const navigate = useNavigate({ from: "/list/$status" });
  const filter = search.q ?? "";
  const filters = useMemo<LibraryFilters>(
    () => ({
      airing: search.airing === true,
      unwatched: search.unwatched === true,
      format: search.format ?? "all",
    }),
    [search.airing, search.unwatched, search.format],
  );
  const setFilter = (q: string) =>
    void navigate({ search: (prev) => ({ ...prev, q: q || undefined }), replace: true });
  const setFilters = (f: LibraryFilters) =>
    void navigate({
      search: (prev) => ({
        ...prev,
        airing: f.airing || undefined,
        unwatched: f.unwatched || undefined,
        format: f.format === "all" ? undefined : f.format,
      }),
      replace: true,
    });

  const all = useMemo(
    () =>
      (library.data ?? [])
        .filter((e) => e.status === status)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [library.data, status],
  );
  const sortKey = librarySort.use()[status];
  const entries = useMemo(() => {
    const term = filter.trim().toLowerCase();
    const matching = term
      ? all.filter((e) =>
          [e.media.title.display, e.media.title.english, e.media.title.romaji].some((t) =>
            t?.toLowerCase().includes(term),
          ),
        )
      : all;
    return sortEntries(filterEntries(matching, filters), sortKey);
  }, [all, filter, filters, sortKey]);
  const filtered =
    filter.trim() !== "" ||
    filters.airing !== NO_FILTERS.airing ||
    filters.unwatched !== NO_FILTERS.unwatched ||
    filters.format !== NO_FILTERS.format;

  const format = session.status === "signed-in" ? session.viewer.scoreFormat : "POINT_10";
  const color = `var(--color-status-${status})`;
  const signedIn = session.status === "signed-in";

  return (
    <div className="pb-20" style={{ "--accent": color } as CSSProperties}>
      <header className="relative overflow-hidden px-10 pt-24 pb-10">
        {/* Trama de puntos y kanji gigante del estado como fondo de la cabecera. */}
        <span
          aria-hidden
          className="screentone screentone-fade absolute inset-0 opacity-25"
          style={{ color }}
        />
        <motion.span
          aria-hidden
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 0.08, x: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          className="font-display pointer-events-none absolute top-8 right-10 text-[11rem] leading-none select-none"
          style={{ color }}
        >
          {STATUS_SEAL[status]}
        </motion.span>

        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-center gap-5">
            <Seal status={status} size="lg" stamp />
            <div>
              <h1 className="font-display flex items-baseline gap-4 text-5xl">
                {STATUS_LABEL[status]}
                {signedIn && library.data && (
                  <span className="text-3xl text-paper-muted tabular-nums">{all.length}</span>
                )}
              </h1>
              <p className="mt-1.5 text-paper-muted">{SUBTITLE[status]}</p>
            </div>
          </div>

          {signedIn && all.length > 0 && (
            <div className="flex items-center gap-2">
              <label className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-paper-muted" />
                <input
                  type="search"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filtrar esta lista"
                  className="h-10 w-60 rounded-full border border-ink-line bg-ink-deep/70 pr-4 pl-10 text-sm outline-none backdrop-blur-sm placeholder:text-paper-muted focus:border-[var(--accent)] focus-visible:outline-none"
                />
              </label>
              <div className="relative flex rounded-full border border-ink-line bg-ink-deep/70 p-1">
                {(
                  [
                    ["grid", "Portadas", LayoutGrid],
                    ["list", "Tiras", Rows3],
                  ] as const
                ).map(([mode, label, Icon]) => (
                  <Tooltip key={mode} label={label}>
                    <button
                      type="button"
                      aria-label={label}
                      aria-pressed={view === mode}
                      onClick={() => libraryViewMode.set(mode)}
                      className={cn(
                        "relative grid size-8 place-items-center rounded-full transition-colors",
                        view === mode ? "text-ink" : "text-paper-muted hover:text-paper",
                      )}
                    >
                      {view === mode && (
                        <motion.span
                          layoutId="view-toggle"
                          className="absolute inset-0 rounded-full bg-[var(--accent)]"
                          transition={{ type: "spring", stiffness: 500, damping: 34 }}
                        />
                      )}
                      <Icon className="relative size-4" />
                    </button>
                  </Tooltip>
                ))}
              </div>
            </div>
          )}
        </div>
        {signedIn && all.length > 0 && (
          <LibraryToolbar
            status={status}
            all={all}
            sortKey={sortKey}
            filters={filters}
            onFiltersChange={setFilters}
          />
        )}
      </header>

      <div className="px-10">
        {!signedIn ? (
          session.status === "restoring" ? null : (
            <SignInPrompt
              reason={`Conecta tu cuenta de AniList para ver tu lista de ${STATUS_LABEL[status]}.`}
            />
          )
        ) : library.isPending ? (
          <div className={MEDIA_GRID}>
            {Array.from({ length: 12 }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholders estáticos
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : library.isError ? (
          <ErrorState
            title="No se ha podido cargar tu lista."
            error={library.error}
            onRetry={() => library.refetch()}
          />
        ) : all.length === 0 ? (
          <EmptyList status={status} />
        ) : entries.length === 0 ? (
          <div className="flex items-center gap-4 text-paper-muted">
            {filter.trim()
              ? `Ningún título de esta lista contiene «${filter.trim()}».`
              : "Ningún anime de esta lista cumple los filtros."}
            {filtered && (
              <button
                type="button"
                onClick={() => void navigate({ search: {}, replace: true })}
                className="rounded-full border border-ink-line px-3 py-1 text-sm text-paper hover:border-[var(--accent)]"
              >
                Quitar filtros
              </button>
            )}
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {view === "grid" ? (
                <div data-hint="context" className={MEDIA_GRID}>
                  {entries.map((entry) => (
                    <LibraryCard key={entry.mediaId} entry={entry} format={format} now={now} />
                  ))}
                </div>
              ) : (
                <ul data-hint="context" className="space-y-2.5">
                  {entries.map((entry) => (
                    <LibraryRow key={entry.mediaId} entry={entry} format={format} now={now} />
                  ))}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function EmptyList({ status }: { status: ListStatus }) {
  return (
    <div className="relative grid max-w-xl place-items-start overflow-hidden rounded-3xl border-2 border-dashed border-ink-line p-10">
      <span
        aria-hidden
        className="font-display absolute -right-4 -bottom-10 text-[10rem] leading-none opacity-10"
        style={{ color: `var(--color-status-${status})` }}
      >
        {STATUS_SEAL[status]}
      </span>
      <p className="font-display text-2xl">Aún no hay nada aquí.</p>
      <p className="mt-2 max-w-sm text-paper-muted">
        Busca un anime y añádelo a {STATUS_LABEL[status]} desde la búsqueda, su ficha o con clic
        derecho sobre cualquier portada.
      </p>
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-ink transition hover:brightness-110"
      >
        <Search className="size-4" />
        Buscar un anime
        <kbd className="rounded-full bg-ink/20 px-2 py-0.5 text-[0.7rem]">{PALETTE_SHORTCUT}</kbd>
      </button>
    </div>
  );
}
