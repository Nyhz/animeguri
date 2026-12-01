import { Check, Copy, Radar } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { isDesktop } from "@/platform/desktop";
import { readPlayback } from "@/playback/client";
import { detect } from "@/playback/detect";
import { getStremioTrace, libraryEntries, useNowPlaying } from "@/playback/detector";
import { discordSettings, useDiscordStatus } from "@/playback/discord";
import {
  type PlaybackSignal,
  type PlaybackSnapshot,
  SOURCE_LABEL,
  type SourceKey,
  type SourceReport,
} from "@/playback/types";

const POLL_MS = 2000;

/**
 * Diagnóstico de reproducción: muestra en directo lo que la app consigue leer de cada fuente
 * mientras reproduces algo, y permite copiar un informe para saber qué vía funciona en tu equipo.
 */
export function PlaybackDiagnostics() {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<PlaybackSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !isDesktop) return;
    let alive = true;
    async function tick() {
      try {
        const next = await readPlayback();
        if (alive) {
          setSnapshot(next);
          setError(null);
        }
      } catch (e) {
        if (alive) setError(String(e));
      }
    }
    void tick();
    const timer = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [open]);

  async function copyReport() {
    const report = { at: new Date().toISOString(), userAgent: navigator.userAgent, snapshot };
    await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    toast.success("Informe copiado", {
      description: "Pégalo en el chat para saber qué vía funciona en tu equipo.",
    });
  }

  if (!isDesktop) {
    return (
      <p className="py-4 text-sm text-paper-muted">
        El diagnóstico solo funciona en la app de escritorio.
      </p>
    );
  }

  return (
    <div className="py-4">
      <div className="flex items-center justify-between gap-6">
        <div>
          <p className="font-bold">Diagnóstico de reproducción</p>
          <p className="mt-0.5 text-sm text-paper-muted">
            Pon un episodio en Stremio o VLC y abre el diagnóstico para ver qué consigue leer la
            app.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors",
            open ? "bg-sakura text-ink" : "border border-ink-line hover:border-paper-muted",
          )}
        >
          <Radar className={cn("size-4", open && "animate-pulse motion-reduce:animate-none")} />
          {open ? "Escuchando…" : "Abrir diagnóstico"}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-5 space-y-3">
              {error && <p className="text-sm text-status-dropped">{error}</p>}
              <Recognized snapshot={snapshot} />
              {(Object.keys(SOURCE_LABEL) as SourceKey[]).map((key) => (
                <SourceCard key={key} source={key} report={snapshot?.[key]} />
              ))}
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-paper-muted">
                  Se actualiza cada 2 segundos
                  {snapshot ? ` (plataforma: ${snapshot.platform})` : ""}.
                </p>
                <button
                  type="button"
                  disabled={!snapshot}
                  onClick={() => void copyReport()}
                  className="inline-flex items-center gap-2 rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted disabled:opacity-40"
                >
                  <Copy className="size-4" />
                  Copiar informe
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SourceCard({ source, report }: { source: SourceKey; report: SourceReport | undefined }) {
  const [raw, setRaw] = useState(false);
  const label = SOURCE_LABEL[source];
  const state = !report
    ? "loading"
    : !report.available
      ? "off"
      : report.items.length > 0
        ? "data"
        : "empty";
  const dot = {
    loading: "bg-ink-line",
    off: "bg-ink-line",
    empty: "bg-status-on_hold",
    data: "bg-status-watching",
  }[state];

  return (
    <section className="rounded-2xl border border-ink-line/70 bg-ink-deep/60 p-4">
      <div className="flex items-start gap-3">
        <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", dot)} />
        <div className="min-w-0 flex-1">
          <h4 className="font-bold">{label.title}</h4>
          <p className="text-xs text-paper-muted">{label.description}</p>
          {report?.note && <p className="mt-2 text-sm text-paper/80">{report.note}</p>}
          {report?.available && report.items.length === 0 && !report.note && (
            <p className="mt-2 text-sm text-paper/80">Disponible, pero ahora mismo no ve nada.</p>
          )}
          {report && report.items.length > 0 && (
            <ul className="mt-3 space-y-2">
              {report.items.map((item, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: lista efímera que se rehace cada 2 s
                <SignalRow key={i} signal={item} />
              ))}
            </ul>
          )}
          {report?.raw && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setRaw((v) => !v)}
                className="text-xs text-paper-muted underline-offset-4 hover:text-paper hover:underline"
              >
                {raw ? "Ocultar respuesta en bruto" : "Ver respuesta en bruto"}
              </button>
              {raw && (
                <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-ink p-3 text-[0.7rem] leading-relaxed whitespace-pre-wrap text-paper/80 select-text">
                  {report.raw}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function SignalRow({ signal }: { signal: PlaybackSignal }) {
  const ratio =
    signal.positionMs && signal.durationMs
      ? Math.min(1, signal.positionMs / signal.durationMs)
      : null;
  const time = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  return (
    <li className="rounded-xl bg-ink-raised/60 p-3 select-text">
      <div className="flex items-center gap-2 text-xs text-paper-muted">
        {signal.playing === true && <Check className="size-3.5 text-status-watching" />}
        <span className="truncate">{signal.app || "app desconocida"}</span>
        {signal.playing !== null && <span>{signal.playing ? "reproduciendo" : "en pausa"}</span>}
      </div>
      <p className="mt-1 font-bold break-words">{signal.title || "(sin título)"}</p>
      {signal.subtitle && <p className="text-sm text-paper/70 break-words">{signal.subtitle}</p>}
      {ratio !== null && signal.positionMs !== null && signal.durationMs !== null && (
        <div className="mt-2 flex items-center gap-3 text-xs text-paper-muted tabular-nums">
          <span>{time(signal.positionMs)}</span>
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-ink-line">
            <span className="block h-full bg-sakura" style={{ width: `${ratio * 100}%` }} />
          </span>
          <span>{time(signal.durationMs)}</span>
        </div>
      )}
    </li>
  );
}

const SOURCE_NAME = {
  smtc: "los controles multimedia",
  vlc: "VLC",
  window: "el título de la ventana",
  stremio: "el servidor de Stremio",
} as const;

/** Lo que la app ha entendido de todo lo anterior, y qué se está enviando a Discord. */
function Recognized({ snapshot }: { snapshot: PlaybackSnapshot | null }) {
  const discord = useDiscordStatus();
  const discordOn = discordSettings.use().enabled;
  // Lo que de verdad está siguiendo la app (tarda un par de lecturas en confirmarlo).
  const { now, unknown } = useNowPlaying();
  if (!snapshot) return null;
  const entries = libraryEntries();
  // Y lo que diría solo con el título del vídeo, para comparar.
  const byTitle = detect(snapshot, entries).best;
  const stremio = getStremioTrace();

  const discordText = !discordOn
    ? "Desactivado: actívalo en Ajustes → Discord."
    : discord.kind === "showing"
      ? `Mostrando «${discord.title}».`
      : discord.kind === "error"
        ? discord.message
        : discord.kind === "idle"
          ? "Conectado, sin nada que mostrar."
          : "Esperando…";

  const stremioText = !stremio
    ? null
    : stremio.lookup.status === "found"
      ? `${stremio.lookup.media.title.display}, episodio ${stremio.lookup.episode}.`
      : stremio.lookup.status === "pending"
        ? "preguntando a los catálogos…"
        : stremio.lookup.status === "wait"
          ? "ha cambiado el vídeo; esperando a que Stremio diga cuál es."
          : stremio.lookup.status === "not-anime"
            ? "no es anime."
            : `no se ha podido traducir a AniList (${stremio.lookup.reason}); se usa el título.`;

  return (
    <section className="rounded-2xl border-2 border-sakura/40 bg-ink-deep/60 p-4">
      <h4 className="font-bold">Qué ha reconocido</h4>
      <p className="mt-1 text-sm select-text">
        {now ? (
          <>
            <span className="font-bold text-sakura">{now.entry.media.title.display}</span>
            {now.episode !== null && <>, episodio {now.episode}</>}. Lo sigue por{" "}
            {SOURCE_NAME[now.source]} («{now.rawTitle}»).
          </>
        ) : unknown ? (
          <>
            <span className="font-bold">{unknown.title}</span>
            {unknown.episode !== null && <>, episodio {unknown.episode}</>}: no está en tu lista
            {entries.length === 0 ? " (o tu lista aún no se ha cargado)" : ""}. Se muestra igual en
            Discord.
          </>
        ) : (
          <span className="text-paper-muted">Nada que parezca un episodio de anime.</span>
        )}
      </p>
      {stremio && (
        <p className="mt-2 text-xs text-paper-muted select-text">
          Stremio dice <span className="text-paper/80">{stremio.video.id}</span>: {stremioText}
        </p>
      )}
      <p className="mt-2 text-xs text-paper-muted select-text">
        Solo por el título:{" "}
        {byTitle ? (
          <>
            {byTitle.match.entry.media.title.display}
            {byTitle.match.episode !== null && <>, episodio {byTitle.match.episode}</>} (parecido
            del {Math.round(byTitle.match.score * 100)} %).
          </>
        ) : (
          "nada."
        )}
      </p>
      <p className="mt-2 text-xs text-paper-muted">Discord: {discordText}</p>
    </section>
  );
}
