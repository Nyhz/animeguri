import {
  type CollisionDetection,
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link, useNavigate } from "@tanstack/react-router";
import { GripHorizontal, Plus, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { usePageTitle } from "@/app/history";
import type { LibraryEntry } from "@/domain/library";
import { type ListStatus, STATUS_LABEL, STATUS_SEAL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { readableAccent } from "@/lib/color";
import { changeProgress, setStatus } from "@/library/actions";
import { boardOrder, DEFAULT_BOARD_ORDER, isDefaultOrder } from "@/library/board-order";
import { useLibrary } from "@/library/hooks";
import { useSession } from "@/library/session";
import { CompletionStamp } from "@/library/ui/CompletionStamp";
import { EntryContextMenu } from "@/library/ui/EntryContextMenu";
import { SignInPrompt } from "@/library/ui/SignInPrompt";
import { EpisodeStrip } from "@/ui/EpisodeStrip";
import { StatusIcon } from "@/ui/StatusIcon";
import { ErrorState } from "@/ui/states";
import { Tooltip } from "@/ui/Tooltip";

type DragData = { type: "card"; entry: LibraryEntry } | { type: "column"; status: ListStatus };

const columnId = (status: ListStatus) => `column-${status}`;

/**
 * Las tarjetas solo pueden caer en columnas (lo que hay bajo el puntero); las columnas se
 * ordenan entre sí por cercanía.
 */
const collisionDetection: CollisionDetection = (args) => {
  const type = (args.active.data.current as DragData | undefined)?.type;
  const columns = args.droppableContainers.filter(
    (c) => (c.data.current as DragData | undefined)?.type === "column",
  );
  if (type === "column") return closestCenter({ ...args, droppableContainers: columns });
  const within = pointerWithin({ ...args, droppableContainers: columns });
  return within.length ? within : rectIntersection({ ...args, droppableContainers: columns });
};

/** Tablero: una columna por estado. Arrastra tarjetas entre columnas y columnas entre sí. */
export function BoardPage() {
  usePageTitle("Tablero");
  const session = useSession();
  const library = useLibrary();
  const order = boardOrder.use();
  const [active, setActive] = useState<DragData | null>(null);

  const sensors = useSensors(
    // Distancia mínima para que un clic no se convierta en arrastre.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const columns = useMemo(() => {
    const byStatus = new Map<ListStatus, LibraryEntry[]>(order.map((s) => [s, []]));
    for (const e of library.data ?? []) byStatus.get(e.status)?.push(e);
    for (const list of byStatus.values()) list.sort((a, b) => b.updatedAt - a.updatedAt);
    return byStatus;
  }, [library.data, order]);

  function onDragStart(event: DragStartEvent) {
    setActive((event.active.data.current as DragData | undefined) ?? null);
  }

  function onDragEnd(event: DragEndEvent) {
    setActive(null);
    const data = event.active.data.current as DragData | undefined;
    const over = event.over?.data.current as DragData | undefined;
    if (!data || !over || over.type !== "column") return;
    if (data.type === "card") {
      if (over.status !== data.entry.status) setStatus(data.entry.media, over.status, data.entry);
    } else if (data.status !== over.status) {
      boardOrder.set((current) =>
        arrayMove(current, current.indexOf(data.status), current.indexOf(over.status)),
      );
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="relative flex items-end justify-between gap-6 px-10 pt-24 pb-6">
        <span
          aria-hidden
          className="screentone screentone-fade absolute inset-0 text-paper opacity-15"
        />
        <div className="relative">
          <h1 className="font-display text-5xl">Tablero</h1>
          <p className="mt-1.5 text-paper-muted">
            Arrastra un anime a otra columna para cambiarlo de lista. Las columnas se ordenan
            arrastrando su cabecera.
          </p>
        </div>
        <AnimatePresence>
          {!isDefaultOrder(order) && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={() => boardOrder.set([...DEFAULT_BOARD_ORDER])}
              className="relative inline-flex items-center gap-2 rounded-full border border-ink-line px-4 py-2 text-sm text-paper-muted hover:border-paper-muted hover:text-paper"
            >
              <RotateCcw className="size-4" />
              Orden por defecto
            </motion.button>
          )}
        </AnimatePresence>
      </header>

      {session.status !== "signed-in" ? (
        session.status === "restoring" ? null : (
          <div className="px-10">
            <SignInPrompt reason="Conecta tu cuenta de AniList para ver tu tablero." />
          </div>
        )
      ) : library.isError ? (
        <div className="px-10">
          <ErrorState
            title="No se ha podido cargar tu lista."
            error={library.error}
            onRetry={() => library.refetch()}
          />
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onDragCancel={() => setActive(null)}
        >
          <SortableContext items={order.map(columnId)} strategy={horizontalListSortingStrategy}>
            {/* Columnas con anime: ancho cómodo; vacías: más estrechas. Si no caben, se desplaza en horizontal. */}
            <div
              className="grid min-h-0 flex-1 grid-flow-col gap-4 overflow-x-auto px-10 pb-6"
              style={{
                gridTemplateColumns: order
                  .map((status) =>
                    library.isPending || (columns.get(status)?.length ?? 0) > 0
                      ? "minmax(13rem, 1fr)"
                      : "minmax(10rem, 0.6fr)",
                  )
                  .join(" "),
              }}
            >
              {order.map((status) => (
                <Column
                  key={status}
                  status={status}
                  entries={columns.get(status) ?? []}
                  loading={library.isPending}
                  draggingCard={active?.type === "card" ? active.entry : null}
                />
              ))}
            </div>
          </SortableContext>
          <DragOverlay
            dropAnimation={{ duration: 220, easing: "cubic-bezier(0.2, 0.9, 0.3, 1.2)" }}
          >
            {active?.type === "card" && <BoardCard entry={active.entry} overlay />}
            {active?.type === "column" && (
              <ColumnShell
                status={active.status}
                count={columns.get(active.status)?.length ?? 0}
                overlay
              />
            )}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}

interface ColumnProps {
  status: ListStatus;
  entries: LibraryEntry[];
  loading: boolean;
  draggingCard: LibraryEntry | null;
}

function Column({ status, entries, loading, draggingCard }: ColumnProps) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: columnId(status), data: { type: "column", status } satisfies DragData });

  const receiving = isOver && draggingCard !== null && draggingCard.status !== status;
  const color = `var(--color-status-${status})`;

  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABEL[status]}
      className={cn(
        "relative flex min-h-0 flex-col overflow-hidden rounded-2xl border-t-4 bg-ink-raised/40 transition-[box-shadow,background-color]",
        isDragging && "opacity-30",
        receiving && "bg-ink-raised/80 shadow-[0_0_0_2px_var(--col),0_0_40px_-8px_var(--col)]",
      )}
      style={
        {
          "--col": color,
          borderTopColor: color,
          transform: CSS.Translate.toString(transform),
          transition,
        } as CSSProperties
      }
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32"
        style={{
          background: `linear-gradient(180deg, color-mix(in oklab, ${color} 14%, transparent), transparent)`,
        }}
      />

      <Tooltip label="Arrastra para mover la columna">
        <header
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className="group/header relative flex cursor-grab items-center gap-2.5 rounded-t-xl px-3.5 pt-3.5 pb-3 outline-none focus-visible:ring-2 focus-visible:ring-[var(--col)] focus-visible:ring-inset active:cursor-grabbing"
        >
          <StatusIcon status={status} size="sm" />
          <h2 className="font-display truncate text-base whitespace-nowrap">
            {STATUS_LABEL[status]}
          </h2>
          <span className="text-sm text-paper-muted tabular-nums">
            {loading ? "" : entries.length}
          </span>
          {/* El asa no ocupa sitio: así el nombre de la columna no se recorta. */}
          <GripHorizontal className="absolute right-3.5 size-4 text-paper-muted opacity-0 transition-opacity group-hover/header:opacity-100" />
        </header>
      </Tooltip>

      <ul className="relative min-h-24 flex-1 space-y-2 overflow-y-scroll px-2.5 pb-3 [scrollbar-gutter:stable]">
        {entries.map((entry) => (
          <motion.li
            key={entry.mediaId}
            layout="position"
            transition={{ type: "spring", stiffness: 500, damping: 40 }}
          >
            <DraggableCard entry={entry} />
          </motion.li>
        ))}
        {!loading && entries.length === 0 && (
          <li className="relative grid h-40 place-items-center rounded-xl border-2 border-dashed border-ink-line text-sm text-paper-muted">
            <span
              aria-hidden
              className="font-display absolute text-7xl opacity-10"
              style={{ color }}
            >
              {STATUS_SEAL[status]}
            </span>
            <span className="relative">Arrastra aquí</span>
          </li>
        )}
        {receiving && (
          <li className="rounded-xl border-2 border-dashed border-[var(--col)] py-4 text-center text-sm font-bold text-[var(--col)]">
            Soltar en {STATUS_LABEL[status]}
          </li>
        )}
      </ul>
    </section>
  );
}

/** Columna simplificada para mostrarla mientras se arrastra. */
function ColumnShell({
  status,
  count,
  overlay,
}: {
  status: ListStatus;
  count: number;
  overlay?: boolean;
}) {
  const color = `var(--color-status-${status})`;
  return (
    <div
      className={cn(
        "flex h-40 flex-col rounded-2xl border-t-4 bg-ink-raised p-3.5",
        overlay && "rotate-2 shadow-2xl shadow-black/60",
      )}
      style={{ borderTopColor: color }}
    >
      <div className="flex items-center gap-3">
        <StatusIcon status={status} size="sm" />
        <span className="font-display">{STATUS_LABEL[status]}</span>
        <span className="text-sm text-paper-muted">{count}</span>
      </div>
    </div>
  );
}

/** Tarjeta arrastrable. Un clic (sin arrastrar) en cualquier parte abre la ficha. */
function DraggableCard({ entry }: { entry: LibraryEntry }) {
  const navigate = useNavigate();
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: `card-${entry.mediaId}`,
    data: { type: "card", entry } satisfies DragData,
  });
  // Si el gesto acabó en arrastre, el clic que lo cierra no abre la ficha.
  const dragged = useRef(false);
  useEffect(() => {
    if (isDragging) dragged.current = true;
  }, [isDragging]);

  return (
    <EntryContextMenu media={entry.media} entry={entry}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: `attributes` de dnd-kit aporta role="button" y tabIndex */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: con teclado se abre desde el enlace del título; Enter/Espacio arrastran */}
      <div
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        onPointerDown={(e) => {
          dragged.current = false;
          listeners?.onPointerDown?.(e);
        }}
        onClick={(e) => {
          if (dragged.current || (e.target as HTMLElement).closest("a, button")) return;
          void navigate({ to: "/anime/$id", params: { id: entry.mediaId } });
        }}
        className={cn(
          "cursor-pointer touch-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
          isDragging && "opacity-25",
        )}
      >
        <BoardCard entry={entry} />
      </div>
    </EntryContextMenu>
  );
}

function BoardCard({ entry, overlay }: { entry: LibraryEntry; overlay?: boolean }) {
  const { media } = entry;
  const accent = readableAccent(media.cover.color);
  const canAdd = media.episodes === null || entry.progress < media.episodes;
  return (
    <motion.div
      whileHover={overlay ? undefined : { y: -2 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={cn(
        "group relative flex gap-3 overflow-hidden rounded-xl bg-ink-raised p-2 ring-1 ring-white/5",
        overlay
          ? "w-64 rotate-3 scale-105 shadow-2xl shadow-black/70 ring-2 ring-[var(--accent)]"
          : "hover:ring-[var(--accent)]/60",
      )}
      style={{ "--accent": accent ?? undefined } as CSSProperties}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100"
        style={{
          background: `linear-gradient(90deg, color-mix(in oklab, ${media.cover.color ?? "#2f2a4a"} 25%, transparent), transparent 70%)`,
        }}
      />
      <span
        className="relative block h-20 w-14 shrink-0 overflow-hidden rounded-lg shadow-md shadow-black/40"
        style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
      >
        {media.cover.url && (
          <img src={media.cover.url} alt="" className="size-full object-cover" draggable={false} />
        )}
        <CompletionStamp mediaId={media.id} size="sm" />
      </span>
      <span className="relative flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <Tooltip label={media.title.display} whenTruncated>
          <Link
            to="/anime/$id"
            params={{ id: media.id }}
            className="line-clamp-2 text-[0.8rem] leading-snug font-bold hover:text-[var(--accent)]"
            onClick={(e) => overlay && e.preventDefault()}
          >
            {media.title.display}
          </Link>
        </Tooltip>
        <span>
          <span className="mb-1.5 flex items-center justify-between text-[0.7rem] text-paper-muted tabular-nums">
            Ep {entry.progress} de {media.episodes ?? "?"}
            {canAdd && !overlay && (
              <Tooltip label="Sumar un episodio">
                <motion.button
                  type="button"
                  aria-label="Sumar un episodio"
                  whileTap={{ scale: 0.8 }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => changeProgress(media, 1, entry)}
                  className="grid size-6 place-items-center rounded-full bg-[var(--accent)] text-ink opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Plus className="size-3.5" strokeWidth={3} />
                </motion.button>
              </Tooltip>
            )}
          </span>
          <EpisodeStrip progress={entry.progress} total={media.episodes} />
        </span>
      </span>
    </motion.div>
  );
}
