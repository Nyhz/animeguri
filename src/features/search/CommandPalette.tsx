import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Command } from "cmdk";
import { LoaderCircle, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { normalizeSearch, SEARCH_MIN_LENGTH, searchQuery } from "@/catalog/search";
import type { MediaSummary } from "@/domain/media";
import { useDebounced } from "@/lib/use-debounced";
import { mediaDetailLine } from "../media/MediaPage";
import { setPaletteOpen, usePaletteOpen } from "./palette-store";
import { type RecentMedia, recentMedia } from "./recent";

/** Atajos globales: ⌘K / Ctrl+K desde cualquier sitio, y "/" si no se está escribiendo. */
export function usePaletteShortcut(): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, [contenteditable=true]");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

export function CommandPalette() {
  const open = usePaletteOpen();
  const [term, setTerm] = useState("");
  const debounced = useDebounced(term, 250);
  const search = useQuery(searchQuery(debounced));
  const recent = recentMedia.use();
  const navigate = useNavigate();

  const searching = normalizeSearch(term).length >= SEARCH_MIN_LENGTH;
  const results = searching ? (search.data ?? []) : [];
  const waiting = searching && (search.isFetching || term !== debounced);

  function close() {
    setPaletteOpen(false);
    setTerm("");
  }

  function goTo(id: number) {
    close();
    void navigate({ to: "/anime/$id", params: { id } });
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={(next) => (next ? setPaletteOpen(true) : close())}
      label="Buscar anime"
      shouldFilter={false}
      loop
      overlayClassName="fixed inset-0 z-40 bg-ink/70 backdrop-blur-sm"
      contentClassName="fixed top-[12vh] left-1/2 z-50 w-[min(40rem,calc(100vw-4rem))] -translate-x-1/2 overflow-hidden rounded-xl border border-ink-line bg-ink-raised shadow-2xl shadow-black/60"
    >
      <div className="flex items-center gap-3 border-b border-ink-line px-4">
        {waiting ? (
          <LoaderCircle className="size-5 shrink-0 animate-spin text-paper-muted" aria-hidden />
        ) : (
          <Search className="size-5 shrink-0 text-paper-muted" aria-hidden />
        )}
        <Command.Input
          value={term}
          onValueChange={setTerm}
          placeholder="Busca un anime por su nombre"
          className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-paper-muted focus-visible:outline-none"
        />
        <kbd className="rounded border border-ink-line px-1.5 py-0.5 text-[0.7rem] text-paper-muted">
          esc
        </kbd>
      </div>

      <Command.List className="max-h-[min(60vh,32rem)] overflow-y-auto p-2">
        {searching && search.isError && (
          <p className="px-3 py-6 text-center text-sm text-paper-muted">
            No se ha podido buscar en AniList: {search.error.message}
          </p>
        )}

        {searching && !waiting && search.isSuccess && results.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-paper-muted">
            Ningún anime coincide con «{term.trim()}».
          </p>
        )}

        {results.map((media) => (
          <ResultItem key={media.id} media={media} onSelect={() => goTo(media.id)} />
        ))}

        {!searching &&
          (recent.length > 0 ? (
            <Command.Group
              heading="Vistos hace poco"
              className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-paper-muted"
            >
              {recent.map((media) => (
                <RecentItem key={media.id} media={media} onSelect={() => goTo(media.id)} />
              ))}
            </Command.Group>
          ) : (
            <p className="px-3 py-6 text-center text-sm text-paper-muted">
              Escribe al menos {SEARCH_MIN_LENGTH} letras para buscar.
            </p>
          ))}
      </Command.List>
    </Command.Dialog>
  );
}

const ITEM =
  "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 data-[selected=true]:bg-ink-line/70";

function Thumb({ url, color }: { url: string | null; color: string | null }) {
  return (
    <span
      className="block h-14 w-10 shrink-0 overflow-hidden rounded"
      style={{ backgroundColor: color ?? "var(--color-ink-line)" }}
    >
      {url && <img src={url} alt="" className="size-full object-cover" draggable={false} />}
    </span>
  );
}

function ResultItem({ media, onSelect }: { media: MediaSummary; onSelect: () => void }) {
  const alt =
    media.title.english && media.title.english !== media.title.display ? media.title.english : null;
  return (
    <Command.Item value={String(media.id)} onSelect={onSelect} className={ITEM}>
      <Thumb url={media.cover.url} color={media.cover.color} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{media.title.display}</span>
        {alt && <span className="block truncate text-xs text-paper/70">{alt}</span>}
        <span className="block truncate text-xs text-paper-muted">{mediaDetailLine(media)}</span>
      </span>
    </Command.Item>
  );
}

function RecentItem({ media, onSelect }: { media: RecentMedia; onSelect: () => void }) {
  return (
    <Command.Item value={`recent-${media.id}`} onSelect={onSelect} className={ITEM}>
      <Thumb url={media.coverUrl} color={media.color} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{media.title}</span>
        <span className="block truncate text-xs text-paper-muted">{media.detail}</span>
      </span>
    </Command.Item>
  );
}
