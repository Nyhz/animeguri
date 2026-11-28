import { useParams } from "@tanstack/react-router";
import { LayoutGrid, List } from "lucide-react";
import { useMemo, useState } from "react";
import { isListStatus, STATUS_LABEL } from "@/domain/status";
import { PALETTE_SHORTCUT } from "@/features/search/palette-store";
import { cn } from "@/lib/cn";
import { useNow } from "@/lib/use-now";
import { useLibrary } from "@/library/hooks";
import { useSession } from "@/library/session";
import { LibraryCard } from "@/library/ui/LibraryCard";
import { LIBRARY_ROW_GRID, LibraryRow } from "@/library/ui/LibraryRow";
import { SignInPrompt } from "@/library/ui/SignInPrompt";
import { StatusDot } from "@/library/ui/StatusDot";
import { libraryViewMode } from "@/library/view-mode";
import { MEDIA_GRID, MediaCardSkeleton } from "@/ui/MediaCard";
import { ErrorState } from "@/ui/states";

export function StatusPage() {
  const { status } = useParams({ from: "/list/$status" });
  const session = useSession();
  const library = useLibrary();
  const view = libraryViewMode.use();
  const [filter, setFilter] = useState("");
  const now = useNow();

  const valid = isListStatus(status);
  const entries = useMemo(() => {
    if (!valid) return [];
    const term = filter.trim().toLowerCase();
    return (library.data ?? [])
      .filter((e) => e.status === status)
      .filter(
        (e) =>
          !term ||
          [e.media.title.display, e.media.title.english, e.media.title.romaji].some((t) =>
            t?.toLowerCase().includes(term),
          ),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [library.data, status, filter, valid]);

  if (!valid) return <p className="p-10 text-paper-muted">Esta lista no existe.</p>;
  const format = session.status === "signed-in" ? session.viewer.scoreFormat : "POINT_10";
  const total = (library.data ?? []).filter((e) => e.status === status).length;

  return (
    <div className="px-10 pt-12 pb-20">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="flex items-center gap-3 text-4xl font-bold tracking-tight">
          <StatusDot status={status} className="size-3" />
          {STATUS_LABEL[status]}
          {session.status === "signed-in" && library.data && (
            <span className="text-2xl font-normal text-paper-muted tabular-nums">{total}</span>
          )}
        </h1>
        {session.status === "signed-in" && total > 0 && (
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtrar por título"
              className="h-9 w-56 rounded-lg border border-ink-line bg-transparent px-3 text-sm outline-none placeholder:text-paper-muted focus:border-paper-muted focus-visible:outline-none"
            />
            <div className="flex rounded-lg border border-ink-line p-0.5">
              {(
                [
                  ["grid", "Cuadrícula", LayoutGrid],
                  ["list", "Lista", List],
                ] as const
              ).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  aria-label={label}
                  aria-pressed={view === mode}
                  title={label}
                  onClick={() => libraryViewMode.set(mode)}
                  className={cn(
                    "grid size-8 place-items-center rounded-md",
                    view === mode ? "bg-ink-line text-paper" : "text-paper-muted hover:text-paper",
                  )}
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {session.status !== "signed-in" ? (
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
      ) : total === 0 ? (
        <div className="max-w-prose rounded-lg border border-dashed border-ink-line p-8">
          <p className="font-medium">Aún no tienes nada en {STATUS_LABEL[status]}.</p>
          <p className="mt-1 text-sm text-paper-muted">
            Busca un anime con {PALETTE_SHORTCUT} y añádelo desde la búsqueda o desde su ficha.
          </p>
        </div>
      ) : entries.length === 0 ? (
        <p className="text-paper-muted">Ningún título de esta lista contiene «{filter.trim()}».</p>
      ) : view === "grid" ? (
        <div className={MEDIA_GRID}>
          {entries.map((entry) => (
            <LibraryCard key={entry.mediaId} entry={entry} format={format} />
          ))}
        </div>
      ) : (
        <div>
          <div className={`${LIBRARY_ROW_GRID} px-2 pb-2 text-xs text-paper-muted`}>
            <span>Título</span>
            <span>Estado</span>
            <span>Episodios</span>
            <span>Nota</span>
            <span>Actualizado</span>
          </div>
          <ul className="space-y-0.5">
            {entries.map((entry) => (
              <LibraryRow key={entry.mediaId} entry={entry} format={format} now={now} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
