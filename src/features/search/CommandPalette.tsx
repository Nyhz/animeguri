import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Command } from "cmdk";
import { LoaderCircle, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { normalizeSearch, SEARCH_MIN_LENGTH, searchQuery } from "@/catalog/search";
import type { MediaSummary } from "@/domain/media";
import { type ListStatus, STATUS_LABEL } from "@/domain/status";
import { useDebounced } from "@/lib/use-debounced";
import { setStatus } from "@/library/actions";
import { useStatusMap } from "@/library/hooks";
import { StatusIcon } from "@/ui/StatusIcon";
import { mediaDetailLine } from "../media/MediaPage";
import { isWelcomeOpen } from "../onboarding/store";
import { IS_MAC, setPaletteOpen, takeInitialTerm, usePaletteOpen } from "./palette-store";
import { type RecentMedia, recentMedia } from "./recent";

/** Atajos globales: ⌘K / Ctrl+K desde cualquier sitio, y "/" si no se está escribiendo. */
export function usePaletteShortcut(): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, [contenteditable=true]");
      // Con la bienvenida delante, la paleta se abriría por debajo de ella.
      if (isWelcomeOpen()) return;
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
  const statuses = useStatusMap();
  // Si se abrió con una búsqueda (p. ej. desde "Viendo ahora"), se escribe sola.
  useEffect(() => {
    if (!open) return;
    const term = takeInitialTerm();
    if (term) setTerm(term);
  }, [open]);
  const [selected, setSelected] = useState("");

  const searching = normalizeSearch(term).length >= SEARCH_MIN_LENGTH;
  const results = searching ? (search.data ?? []) : [];
  const waiting = searching && (search.isFetching || term !== debounced);

  function close() {
    setPaletteOpen(false);
    setTerm("");
  }

  /** ⌘↵ / Ctrl+↵ sobre un resultado: añadirlo a Plan to Watch sin salir de la búsqueda. */
  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
    const media = results.find((m) => String(m.id) === selected);
    if (!media) return;
    event.preventDefault();
    if (!statuses?.has(media.id)) setStatus(media, "planning");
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
      value={selected}
      onValueChange={setSelected}
      onKeyDown={onKeyDown}
      overlayClassName="fixed inset-0 z-40 bg-ink/70 backdrop-blur-sm"
      contentClassName="fixed top-[12vh] left-1/2 z-50 w-[min(42rem,calc(100vw-4rem))] -translate-x-1/2 overflow-hidden rounded-3xl border border-ink-line bg-ink-raised/95 shadow-2xl shadow-black/70 backdrop-blur-xl"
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

      <Command.List className="max-h-[min(60vh,32rem)] overflow-y-scroll p-2 [scrollbar-gutter:stable]">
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
          <ResultItem
            key={media.id}
            media={media}
            status={statuses?.get(media.id)}
            onSelect={() => goTo(media.id)}
          />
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
      <div className="flex gap-5 border-t border-ink-line px-4 py-2.5 text-xs text-paper-muted">
        <span>
          <Kbd>↵</Kbd> abrir ficha
        </span>
        <span>
          <Kbd>{IS_MAC ? "⌘↵" : "Ctrl ↵"}</Kbd> añadir a Plan to Watch
        </span>
      </div>
    </Command.Dialog>
  );
}

const ITEM =
  "flex cursor-pointer items-center gap-3 rounded-2xl px-2 py-1.5 transition-colors data-[selected=true]:bg-ink-line/70";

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

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="mr-1 rounded border border-ink-line px-1.5 py-0.5 font-sans">{children}</kbd>
  );
}

interface ResultItemProps {
  media: MediaSummary;
  status: ListStatus | undefined;
  onSelect: () => void;
}

function ResultItem({ media, status, onSelect }: ResultItemProps) {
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
      {status && (
        <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-paper-muted">
          <StatusIcon status={status} size="xs" />
          {STATUS_LABEL[status]}
        </span>
      )}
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
