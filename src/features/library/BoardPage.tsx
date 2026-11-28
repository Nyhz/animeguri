import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Link } from "@tanstack/react-router";
import { type CSSProperties, useMemo, useState } from "react";
import type { LibraryEntry } from "@/domain/library";
import { LIST_STATUSES, type ListStatus, STATUS_LABEL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { setStatus } from "@/library/actions";
import { useLibrary } from "@/library/hooks";
import { useSession } from "@/library/session";
import { handleEntryShortcut } from "@/library/shortcuts";
import { EntryContextMenu } from "@/library/ui/EntryContextMenu";
import { SignInPrompt } from "@/library/ui/SignInPrompt";
import { StatusDot, statusColor } from "@/library/ui/StatusDot";
import { ErrorState } from "@/ui/states";

/** Tablero: una columna por estado; arrastrar una tarjeta a otra columna la mueve de lista. */
export function BoardPage() {
  const session = useSession();
  const library = useLibrary();
  const [dragging, setDragging] = useState<LibraryEntry | null>(null);

  // Distancia mínima para que un clic no se convierta en arrastre.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const columns = useMemo(() => {
    const byStatus = new Map<ListStatus, LibraryEntry[]>(LIST_STATUSES.map((s) => [s, []]));
    for (const e of library.data ?? []) byStatus.get(e.status)?.push(e);
    for (const list of byStatus.values()) list.sort((a, b) => b.updatedAt - a.updatedAt);
    return byStatus;
  }, [library.data]);

  function onDragStart(event: DragStartEvent) {
    setDragging((event.active.data.current?.entry as LibraryEntry | undefined) ?? null);
  }

  function onDragEnd(event: DragEndEvent) {
    setDragging(null);
    const entry = event.active.data.current?.entry as LibraryEntry | undefined;
    const target = event.over?.id as ListStatus | undefined;
    if (entry && target && target !== entry.status) setStatus(entry.media, target, entry);
  }

  return (
    <div className="flex h-full flex-col px-10 pt-12">
      <header className="mb-6">
        <h1 className="text-4xl font-bold tracking-tight">Tablero</h1>
        <p className="mt-2 text-paper-muted">
          Arrastra un anime a otra columna para cambiarlo de lista.
        </p>
      </header>

      {session.status !== "signed-in" ? (
        session.status === "restoring" ? null : (
          <SignInPrompt reason="Conecta tu cuenta de AniList para ver tu tablero." />
        )
      ) : library.isError ? (
        <ErrorState
          title="No se ha podido cargar tu lista."
          error={library.error}
          onRetry={() => library.refetch()}
        />
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onDragCancel={() => setDragging(null)}
        >
          <div className="grid min-h-0 flex-1 auto-cols-[minmax(11.5rem,1fr)] grid-flow-col gap-4 overflow-x-auto pb-6">
            {LIST_STATUSES.map((status) => (
              <Column
                key={status}
                status={status}
                entries={columns.get(status) ?? []}
                loading={library.isPending}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {dragging && <BoardCard entry={dragging} overlay />}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}

function Column({
  status,
  entries,
  loading,
}: {
  status: ListStatus;
  entries: LibraryEntry[];
  loading: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABEL[status]}
      className={cn(
        "flex min-h-0 flex-col rounded-xl border bg-ink-raised/40 transition-colors",
        isOver ? "border-[var(--col)] bg-ink-raised" : "border-transparent",
      )}
      style={{ "--col": statusColor(status) } as CSSProperties}
    >
      <h2 className="flex items-center gap-2 px-3 pt-3 pb-2 text-sm font-bold">
        <StatusDot status={status} />
        {STATUS_LABEL[status]}
        <span className="font-normal text-paper-muted tabular-nums">
          {loading ? "" : entries.length}
        </span>
      </h2>
      <ul className="min-h-24 flex-1 space-y-2 overflow-y-auto px-2 pb-2">
        {entries.map((entry) => (
          <li key={entry.mediaId}>
            <DraggableCard entry={entry} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function DraggableCard({ entry }: { entry: LibraryEntry }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: entry.mediaId,
    data: { entry },
  });
  return (
    <EntryContextMenu media={entry.media} entry={entry}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: `attributes` de dnd-kit aporta role="button" y tabIndex */}
      <div
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        className={cn("touch-none outline-none", isDragging && "opacity-30")}
        onKeyDown={(e) => {
          // Los atajos de lista primero; si no son suyos, los del arrastre por teclado.
          if (!handleEntryShortcut(e, entry.media, entry)) listeners?.onKeyDown?.(e);
        }}
      >
        <BoardCard entry={entry} />
      </div>
    </EntryContextMenu>
  );
}

function BoardCard({ entry, overlay }: { entry: LibraryEntry; overlay?: boolean }) {
  const { media } = entry;
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg bg-ink-raised p-2 ring-1 ring-ink-line",
        overlay
          ? "rotate-2 shadow-2xl shadow-black/60 ring-2 ring-paper-muted"
          : "hover:ring-paper-muted/50",
      )}
    >
      <span
        className="block h-16 w-11 shrink-0 overflow-hidden rounded"
        style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
      >
        {media.cover.url && (
          <img src={media.cover.url} alt="" className="size-full object-cover" draggable={false} />
        )}
      </span>
      <span className="min-w-0">
        <Link
          to="/anime/$id"
          params={{ id: media.id }}
          className="line-clamp-2 text-sm leading-snug font-medium hover:underline"
          onClick={(e) => overlay && e.preventDefault()}
        >
          {media.title.display}
        </Link>
        <span className="mt-0.5 block text-xs text-paper-muted tabular-nums">
          {entry.progress} / {media.episodes ?? "?"} ep
        </span>
      </span>
    </div>
  );
}
