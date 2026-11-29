import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Check, ChevronLeft, ChevronRight, FastForward, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, useMemo } from "react";
import { usePageTitle } from "@/app/history";
import { type AiringEpisode, airingWeekQuery } from "@/catalog/airing";
import type { LibraryEntry } from "@/domain/library";
import { cn } from "@/lib/cn";
import { readableAccent } from "@/lib/color";
import { createLocalStore } from "@/lib/local-store";
import { formatCountdown } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { formatAgo, formatWeekRange, sameDay, startOfWeek, weekDays } from "@/lib/week";
import { changeProgress } from "@/library/actions";
import { useLibrary } from "@/library/hooks";
import { useSession } from "@/library/session";
import { unwatchedCount } from "@/library/sort";
import { SignInPrompt } from "@/library/ui/SignInPrompt";
import { SectionTitle } from "@/ui/SectionTitle";
import { StatusIcon } from "@/ui/StatusIcon";
import { ErrorState } from "@/ui/states";
import { Tooltip } from "@/ui/Tooltip";

const scope = createLocalStore<"mine" | "all">(
  "animeguri:calendar-scope",
  "mine",
  (v): v is "mine" | "all" => v === "mine" || v === "all",
);

const WEEKDAY = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

export function CalendarPage() {
  usePageTitle("Calendario");
  const session = useSession();
  const library = useLibrary();
  // La semana va en la URL: al volver de una ficha sigue en la que estabas.
  const offset = useSearch({ from: "/calendar" }).semana ?? 0;
  const navigate = useNavigate({ from: "/calendar" });
  const setOffset = (week: number) =>
    void navigate({ search: week ? { semana: week } : {}, replace: true });
  const mode = scope.use();
  const now = useNow(30_000);

  const monday = startOfWeek(new Date(now), offset);
  const days = weekDays(monday);
  const start = monday.getTime();
  // El lunes siguiente a las 00:00 (no +7×24 h: la semana del cambio de hora tiene 167 o 169 h).
  const end = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7).getTime();

  // Tu lista: lo que estás viendo, tienes pendiente o en pausa y aún se emite.
  const entries = library.data ?? [];
  const byMedia = useMemo(() => new Map(entries.map((e) => [e.mediaId, e])), [entries]);
  const ids = useMemo(
    () =>
      entries
        .filter(
          (e) =>
            e.status !== "completed" &&
            e.status !== "dropped" &&
            (e.media.status === "RELEASING" || e.media.status === "NOT_YET_RELEASED"),
        )
        .map((e) => e.mediaId),
    [entries],
  );
  const signedIn = session.status === "signed-in";
  const week = useQuery({
    ...airingWeekQuery(start, end, mode === "mine" ? ids : null),
    enabled: mode === "all" || (signedIn && library.isSuccess),
  });

  const fresh = entries
    .filter((e) => e.status === "watching" && unwatchedCount(e) > 0)
    .sort((a, b) => (b.media.nextAiring?.airingAt ?? 0) - (a.media.nextAiring?.airingAt ?? 0));

  return (
    <div className="pb-24">
      <header className="relative overflow-hidden px-10 pt-24 pb-8">
        <span
          aria-hidden
          className="screentone screentone-fade absolute inset-0 text-sakura opacity-20"
        />
        <div className="relative flex items-end gap-6">
          <motion.span
            aria-hidden
            initial={{ scale: 1.5, rotate: -16, opacity: 0 }}
            animate={{ scale: 1, rotate: -6, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="font-display grid size-24 shrink-0 place-items-center rounded-3xl border-4 border-sakura text-6xl text-sakura"
          >
            暦
          </motion.span>
          <div className="pb-1">
            <h1 className="font-display text-5xl">Calendario</h1>
            <p className="mt-2 text-paper-muted">
              Cuándo sale cada episodio y qué tienes nuevo por ver.
            </p>
          </div>
        </div>
      </header>

      <div className="space-y-14 px-10">
        {signedIn && fresh.length > 0 && (
          <section>
            <SectionTitle
              kanji="新"
              title="Nuevos para ti"
              hint={`${fresh.length} ${fresh.length === 1 ? "anime tiene" : "anime tienen"} episodios que aún no has visto.`}
            />
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-3">
              <AnimatePresence initial={false}>
                {fresh.map((entry) => (
                  <FreshCard key={entry.mediaId} entry={entry} now={now} />
                ))}
              </AnimatePresence>
            </ul>
          </section>
        )}

        {/* `@container`: la semana pasa a filas por día cuando no caben siete columnas legibles. */}
        <section className="@container">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Tooltip label="Semana anterior">
                <button
                  type="button"
                  aria-label="Semana anterior"
                  onClick={() => setOffset(offset - 1)}
                  className="grid size-10 place-items-center rounded-full border border-ink-line hover:border-paper-muted"
                >
                  <ChevronLeft className="size-5" />
                </button>
              </Tooltip>
              <h2 className="font-display min-w-48 text-center text-2xl">
                {formatWeekRange(monday)}
              </h2>
              <Tooltip label="Semana siguiente">
                <button
                  type="button"
                  aria-label="Semana siguiente"
                  onClick={() => setOffset(offset + 1)}
                  className="grid size-10 place-items-center rounded-full border border-ink-line hover:border-paper-muted"
                >
                  <ChevronRight className="size-5" />
                </button>
              </Tooltip>
              <AnimatePresence>
                {offset !== 0 && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    onClick={() => setOffset(0)}
                    className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-sakura hover:text-sakura"
                  >
                    Esta semana
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <div className="flex rounded-full border border-ink-line bg-ink-deep/70 p-1">
              {(
                [
                  ["mine", "Mi lista"],
                  ["all", "Todo lo que se emite"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={mode === key}
                  onClick={() => scope.set(key)}
                  className={cn(
                    "relative rounded-full px-4 py-1.5 text-sm font-bold transition-colors",
                    mode === key ? "text-ink" : "text-paper-muted hover:text-paper",
                  )}
                >
                  {mode === key && (
                    <motion.span
                      layoutId="calendar-scope"
                      className="absolute inset-0 rounded-full bg-sakura"
                      transition={{ type: "spring", stiffness: 500, damping: 36 }}
                    />
                  )}
                  <span className="relative">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {mode === "mine" && !signedIn ? (
            session.status === "restoring" ? null : (
              <SignInPrompt reason="Conecta tu cuenta de AniList para ver cuándo salen los episodios de tu lista." />
            )
          ) : week.isError ? (
            <ErrorState
              title="No se ha podido cargar el calendario."
              error={week.error}
              onRetry={() => week.refetch()}
            />
          ) : (
            <Week
              days={days}
              episodes={week.data}
              loading={week.isPending}
              byMedia={byMedia}
              now={now}
            />
          )}
          {mode === "mine" && signedIn && library.isSuccess && ids.length === 0 && (
            <p className="mt-6 text-paper-muted">
              No tienes en tu lista nada que se esté emitiendo. Prueba con "Todo lo que se emite".
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

interface WeekProps {
  days: Date[];
  episodes: AiringEpisode[] | undefined;
  loading: boolean;
  byMedia: Map<number, LibraryEntry>;
  now: number;
}

function Week({ days, episodes, loading, byMedia, now }: WeekProps) {
  const today = new Date(now);
  return (
    <motion.div
      key={days[0]?.getTime()}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="grid grid-cols-1 gap-2.5 @5xl:grid-cols-7"
    >
      {days.map((day, i) => {
        const isToday = sameDay(day, today);
        const list = (episodes ?? []).filter((ep) => sameDay(new Date(ep.airingAt), day));
        const nowIndex = isToday ? list.findIndex((ep) => ep.airingAt > now) : -1;
        return (
          <section
            key={day.getTime()}
            aria-label={day.toLocaleDateString("es", { weekday: "long", day: "numeric" })}
            className={cn(
              "flex gap-3 rounded-2xl border p-2 @5xl:min-h-72 @5xl:flex-col @5xl:gap-0",
              isToday ? "border-sakura/60 bg-sakura/5" : "border-ink-line/60 bg-ink-raised/30",
              day.getTime() + 86_400_000 < now && "opacity-75",
            )}
          >
            <h3 className="flex w-12 shrink-0 flex-col items-center px-1.5 pt-1 @5xl:mb-2 @5xl:w-auto @5xl:flex-row @5xl:items-baseline @5xl:justify-between">
              <span
                className={cn(
                  "text-sm font-bold capitalize",
                  isToday ? "text-sakura" : "text-paper-muted",
                )}
              >
                {WEEKDAY[i]}
              </span>
              <span className={cn("font-display text-2xl", isToday && "text-sakura")}>
                {day.getDate()}
              </span>
            </h3>
            {loading && (
              <div className="flex-1 space-y-2 @5xl:flex-none">
                <div className="h-16 animate-pulse rounded-xl bg-ink-raised motion-reduce:animate-none" />
                <div className="h-16 animate-pulse rounded-xl bg-ink-raised/60 motion-reduce:animate-none" />
              </div>
            )}
            <ol className="grid flex-1 grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] content-start gap-1.5 @5xl:flex-none @5xl:grid-cols-1">
              {list.map((ep, index) => (
                <li key={ep.id}>
                  {index === nowIndex && <NowMarker />}
                  <EpisodeCard episode={ep} entry={byMedia.get(ep.media.id)} now={now} />
                </li>
              ))}
              {isToday && nowIndex === -1 && list.length > 0 && (
                <li className="col-span-full">
                  <NowMarker />
                </li>
              )}
            </ol>
            {!loading && list.length === 0 && (
              <p className="self-center text-xs text-paper-muted/60 @5xl:mt-6 @5xl:self-auto @5xl:text-center">
                Nada este día
              </p>
            )}
          </section>
        );
      })}
    </motion.div>
  );
}

function NowMarker() {
  return (
    <div className="my-2 flex items-center gap-2">
      <span className="sr-only">Ahora</span>
      <span className="size-2 animate-pulse rounded-full bg-hanko motion-reduce:animate-none" />
      <span className="h-px flex-1 bg-hanko/70" />
      <span className="text-[0.65rem] font-bold text-hanko">Ahora</span>
    </div>
  );
}

function EpisodeCard({
  episode,
  entry,
  now,
}: {
  episode: AiringEpisode;
  entry: LibraryEntry | undefined;
  now: number;
}) {
  const { media } = episode;
  const aired = episode.airingAt <= now;
  const watched = entry ? entry.progress >= episode.episode : false;
  const soon = !aired && episode.airingAt - now < 24 * 3_600_000;
  const time = new Date(episode.airingAt).toLocaleTimeString("es", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const style = { "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties;
  // +1 directo solo si es justo el siguiente que te toca ver y ya ha salido.
  const canMark = aired && entry !== undefined && entry.progress === episode.episode - 1;
  const unwatched = aired && !watched && entry !== undefined;

  return (
    <div className="group relative" style={style}>
      <Link
        to="/anime/$id"
        params={{ id: media.id }}
        className={cn(
          "flex gap-2 rounded-xl p-1.5 outline-none transition-colors hover:bg-ink-line/50 focus-visible:bg-ink-line/50",
          watched && "opacity-55",
          canMark && "pr-10",
        )}
      >
        <span
          className="relative block h-14 w-10 shrink-0 overflow-hidden rounded-md"
          style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
        >
          {media.cover.url && (
            <img src={media.cover.url} alt="" loading="lazy" className="size-full object-cover" />
          )}
          {watched && (
            <span className="absolute inset-0 grid place-items-center bg-ink/60">
              <Check className="size-5 text-status-completed" strokeWidth={3} />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[0.7rem] text-paper-muted tabular-nums">
            {time}
            {entry && entry.status !== "watching" && <StatusIcon status={entry.status} size="xs" />}
          </span>
          <Tooltip label={media.title.display} whenTruncated>
            <span className="line-clamp-2 text-xs leading-snug font-bold group-hover:text-[var(--accent)]">
              {media.title.display}
            </span>
          </Tooltip>
          <span
            className={cn(
              "mt-0.5 block text-[0.7rem] font-bold",
              unwatched ? "text-hanko" : soon ? "text-[var(--accent)]" : "text-paper-muted",
            )}
          >
            Ep {episode.episode}
            {unwatched && <span className="ml-1.5">sin ver</span>}
            {soon && (
              <span className="ml-1.5 font-normal">
                en {formatCountdown(episode.airingAt - now)}
              </span>
            )}
          </span>
        </span>
      </Link>
      {canMark && entry && (
        <Tooltip label={`Visto el episodio ${episode.episode}`}>
          <motion.button
            type="button"
            aria-label={`Marcar como visto el episodio ${episode.episode} de ${media.title.display}`}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.85 }}
            onClick={() => changeProgress(media, 1, entry)}
            className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-[var(--accent)] text-ink opacity-70 shadow-md shadow-black/40 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Plus className="size-3.5" strokeWidth={3} />
          </motion.button>
        </Tooltip>
      )}
    </div>
  );
}

/** Anime con episodios emitidos sin ver: +1 o ponerse al día de un clic. */
function FreshCard({ entry, now }: { entry: LibraryEntry; now: number }) {
  const { media } = entry;
  const pending = unwatchedCount(entry);
  const latest = media.nextAiring
    ? media.nextAiring.episode - 1
    : (media.episodes ?? entry.progress);
  const style = { "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties;
  // Cuándo salió el último episodio: una semana antes del próximo (emisión semanal).
  const lastAired = media.nextAiring ? media.nextAiring.airingAt - 7 * 24 * 3_600_000 : null;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      style={style}
      className="flex items-center gap-3 rounded-2xl border border-ink-line/70 bg-ink-raised/50 p-2.5 pr-3"
    >
      <Link
        to="/anime/$id"
        params={{ id: media.id }}
        className="relative block h-20 w-14 shrink-0 overflow-hidden rounded-lg shadow-md shadow-black/40"
        style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
      >
        {media.cover.url && <img src={media.cover.url} alt="" className="size-full object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-hanko">
          {pending === 1 ? "1 episodio nuevo" : `${pending} episodios nuevos`}
        </p>
        <Tooltip label={media.title.display} whenTruncated>
          <Link
            to="/anime/$id"
            params={{ id: media.id }}
            className="line-clamp-1 text-sm font-bold hover:text-[var(--accent)]"
          >
            {media.title.display}
          </Link>
        </Tooltip>
        <p className="text-xs text-paper-muted">
          <span className="font-bold text-paper tabular-nums">
            {entry.progress}/{latest}
          </span>{" "}
          vistos
          {lastAired && lastAired < now ? ` · el último, ${formatAgo(now - lastAired)}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <Tooltip label={`Visto el episodio ${entry.progress + 1}`}>
          <motion.button
            type="button"
            aria-label="Sumar un episodio"
            whileTap={{ scale: 0.85 }}
            onClick={() => changeProgress(media, 1, entry)}
            className="grid size-9 place-items-center rounded-full bg-[var(--accent)] text-ink hover:brightness-110"
          >
            <Plus className="size-4" strokeWidth={3} />
          </motion.button>
        </Tooltip>
        {pending > 1 && (
          <Tooltip label={`Ponerme al día: hasta el ${latest}`}>
            <motion.button
              type="button"
              aria-label={`Ponerme al día hasta el episodio ${latest}`}
              whileTap={{ scale: 0.85 }}
              onClick={() => changeProgress(media, latest - entry.progress, entry)}
              className="grid size-9 place-items-center rounded-full border border-ink-line hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <FastForward className="size-4" />
            </motion.button>
          </Tooltip>
        )}
      </div>
    </motion.li>
  );
}
