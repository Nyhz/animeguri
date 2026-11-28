import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { usePageTitle } from "@/app/history";
import {
  type MotionPreference,
  settings,
  type TitleLanguage,
  updateSettings,
} from "@/app/settings";
import { languageLabel } from "@/catalog/labels";
import { formatScore, type ScoreFormat } from "@/domain/score";
import { IS_MAC } from "@/features/search/palette-store";
import { cn } from "@/lib/cn";
import { ExternalLink } from "@/lib/external-link";
import { flushPending } from "@/library/actions";
import { boardOrder, DEFAULT_BOARD_ORDER, isDefaultOrder } from "@/library/board-order";
import { usePendingCount } from "@/library/offline-queue";
import { signInWithAniList, signOut, useSession } from "@/library/session";
import { libraryViewMode, type ViewMode } from "@/library/view-mode";
import { playbackSettings } from "@/playback/client";
import { voiceLanguage } from "../media/voice-language";
import { DiscordSettingsRows } from "./DiscordSettings";
import { PlaybackDiagnostics } from "./PlaybackDiagnostics";
import { VersionRows } from "./VersionSettings";

const SCORE_FORMAT_LABEL: Record<ScoreFormat, string> = {
  POINT_100: "Sobre 100",
  POINT_10_DECIMAL: "Sobre 10 con decimales",
  POINT_10: "Sobre 10",
  POINT_5: "Estrellas (sobre 5)",
  POINT_3: "Caras (sobre 3)",
};

const VOICE_LANGUAGES = [
  "Japanese",
  "English",
  "Spanish",
  "Portuguese",
  "French",
  "German",
  "Italian",
  "Korean",
];

export function SettingsPage() {
  usePageTitle("Ajustes");
  const queryClient = useQueryClient();
  const session = useSession();
  const prefs = settings.use();
  const voice = voiceLanguage.use();
  const view = libraryViewMode.use();
  const order = boardOrder.use();
  const pending = usePendingCount();
  const playback = playbackSettings.use();

  function changeTitles(titleLanguage: TitleLanguage) {
    updateSettings({ titleLanguage });
    // Los títulos se calculan al traer los datos: se vuelven a pedir con el nuevo idioma.
    void queryClient.resetQueries({ queryKey: ["catalog"] });
    void queryClient.invalidateQueries({ queryKey: ["library"] });
  }

  return (
    <div className="pb-24">
      <header className="relative overflow-hidden px-10 pt-24 pb-10">
        <span
          aria-hidden
          className="screentone screentone-fade absolute inset-0 text-paper opacity-15"
        />
        <div className="relative flex items-end gap-6">
          <motion.span
            aria-hidden
            initial={{ scale: 1.5, rotate: -16, opacity: 0 }}
            animate={{ scale: 1, rotate: -6, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="font-display grid size-24 shrink-0 place-items-center rounded-3xl border-4 border-paper text-6xl"
          >
            設
          </motion.span>
          <div className="pb-1">
            <h1 className="font-display text-5xl">Ajustes</h1>
            <p className="mt-2 text-paper-muted">
              Cómo se ve y se comporta Animeguri en este equipo.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-6 px-10">
        <Card title="Cuenta">
          {session.status === "signed-in" ? (
            <>
              <Row
                label={session.demo ? "Modo demo" : session.viewer.name}
                description={
                  session.demo ? "Lista de prueba en memoria." : "Tu lista se guarda en AniList."
                }
                leading={
                  session.viewer.avatarUrl ? (
                    <img
                      src={session.viewer.avatarUrl}
                      alt=""
                      className="size-12 rounded-full object-cover"
                    />
                  ) : undefined
                }
              >
                <div className="flex items-center gap-2">
                  {!session.demo && (
                    <ExternalLink
                      href={`https://anilist.co/user/${session.viewer.name}`}
                      className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted"
                    >
                      Ver perfil
                    </ExternalLink>
                  )}
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold text-status-dropped hover:border-status-dropped"
                  >
                    Cerrar sesión
                  </button>
                </div>
              </Row>
              <Row
                label="Escala de notas"
                description="La eliges en tu cuenta de AniList y la app la respeta en todas partes."
              >
                <div className="text-right">
                  <p className="font-bold">{SCORE_FORMAT_LABEL[session.viewer.scoreFormat]}</p>
                  <p className="text-xs text-paper-muted">
                    Un 8 sobre 10 se ve como {formatScore(80, session.viewer.scoreFormat)}.{" "}
                    {!session.demo && (
                      <ExternalLink
                        href="https://anilist.co/settings/lists"
                        className="underline hover:text-paper"
                      >
                        Cambiar
                      </ExternalLink>
                    )}
                  </p>
                </div>
              </Row>
            </>
          ) : (
            <Row
              label="Sin sesión"
              description="Conecta tu cuenta de AniList para guardar tu lista."
            >
              <button
                type="button"
                onClick={() => void signInWithAniList()}
                className="rounded-full bg-paper px-4 py-2 text-sm font-bold text-ink hover:bg-white"
              >
                Conectar con AniList
              </button>
            </Row>
          )}
        </Card>

        <Card title="Títulos e idioma">
          <Row label="Títulos" description="En qué idioma se muestran los títulos de los anime.">
            <Segmented
              id="titles"
              value={prefs.titleLanguage}
              onChange={changeTitles}
              options={[
                ["account", "Como en AniList"],
                ["romaji", "Romaji"],
                ["english", "Inglés"],
                ["native", "Japonés"],
              ]}
            />
          </Row>
          <Row
            label="Doblaje"
            description="Qué actores de voz se muestran primero en personajes y cartas."
          >
            <div className="flex max-w-80 flex-wrap justify-end gap-1.5">
              {VOICE_LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={voice === lang}
                  onClick={() => voiceLanguage.set(lang)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-bold transition-colors",
                    voice === lang
                      ? "border-sakura bg-sakura text-ink"
                      : "border-ink-line text-paper-muted hover:text-paper",
                  )}
                >
                  {languageLabel(lang)}
                </button>
              ))}
            </div>
          </Row>
        </Card>

        <Card title="Biblioteca">
          <Row label="Vista de las listas" description="Cómo se muestran tus listas al abrirlas.">
            <Segmented<ViewMode>
              id="view"
              value={view}
              onChange={libraryViewMode.set}
              options={[
                ["grid", "Portadas"],
                ["list", "Tiras"],
              ]}
            />
          </Row>
          <Row
            label="Orden del tablero"
            description="Las columnas se ordenan arrastrando su cabecera en el tablero."
          >
            <button
              type="button"
              disabled={isDefaultOrder(order)}
              onClick={() => {
                boardOrder.set([...DEFAULT_BOARD_ORDER]);
                toast.success("Tablero en el orden por defecto");
              }}
              className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted disabled:opacity-40"
            >
              Restablecer
            </button>
          </Row>
        </Card>

        <Card title="Animaciones">
          <Row
            label="Movimiento"
            description="Reducir quita inclinaciones, giros y desplazamientos. Por defecto sigue al sistema."
          >
            <Segmented<MotionPreference>
              id="motion"
              value={prefs.motion}
              onChange={(motion) => updateSettings({ motion })}
              options={[
                ["system", "Como el sistema"],
                ["reduce", "Reducir"],
                ["full", "Todas"],
              ]}
            />
          </Row>
        </Card>

        <Card title="Reproducción">
          <Row
            label="Detectar lo que reproduzco"
            description="Reconoce el episodio que ves en Stremio, VLC u otros reproductores y lo muestra como «Viendo ahora»."
          >
            <Switch
              checked={playback.detect}
              onChange={(detect) => playbackSettings.set({ ...playback, detect })}
            />
          </Row>
          <Row
            label="Marcar al terminar"
            description="Cuando acabas un episodio (o pasas al siguiente) se marca como visto, con opción de deshacer."
          >
            <Switch
              checked={playback.autoMark}
              disabled={!playback.detect}
              onChange={(autoMark) => playbackSettings.set({ ...playback, autoMark })}
            />
          </Row>
          <PlaybackDiagnostics />
          <Row
            label="Contraseña de VLC"
            description="Si activas la interfaz web de VLC (Preferencias > Todo > Interfaz > Interfaces principales > Web) con contraseña, la app lee el título y la posición exactos."
          >
            <input
              type="password"
              value={playback.vlcPassword}
              onChange={(e) => playbackSettings.set({ ...playback, vlcPassword: e.target.value })}
              placeholder="Sin configurar"
              className="h-9 w-44 rounded-full border border-ink-line bg-ink-deep/70 px-4 text-sm outline-none placeholder:text-paper-muted focus:border-sakura focus-visible:outline-none"
            />
          </Row>
        </Card>

        <Card title="Discord">
          <DiscordSettingsRows />
        </Card>

        <Card title="Datos">
          <Row
            label="Cambios sin guardar"
            description="Cambios hechos sin conexión que se enviarán a AniList en cuanto se pueda."
          >
            <div className="flex items-center gap-3">
              <span className="font-display text-xl">{pending}</span>
              <button
                type="button"
                disabled={pending === 0}
                onClick={() => void flushPending()}
                className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted disabled:opacity-40"
              >
                Reintentar ahora
              </button>
            </div>
          </Row>
          <Row
            label="Caché local"
            description="Fichas, búsquedas y portadas guardadas para ir más rápido. Se vuelven a descargar al usarlas."
          >
            <button
              type="button"
              onClick={() => {
                queryClient.removeQueries({ queryKey: ["catalog"] });
                toast.success("Caché vaciada");
              }}
              className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold hover:border-paper-muted"
            >
              Vaciar caché
            </button>
          </Row>
        </Card>

        <Card title="Versión">
          <VersionRows />
        </Card>

        <Card title="Atajos de teclado">
          <Shortcuts />
        </Card>

        <p className="pt-4 text-center text-xs text-paper-muted">
          Animeguri {__APP_VERSION__}. Datos de{" "}
          <ExternalLink href="https://anilist.co" className="underline hover:text-paper">
            AniList
          </ExternalLink>
          .
        </p>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      className="rounded-3xl border border-ink-line bg-ink-raised/40 p-6"
    >
      <h2 className="font-display mb-2 text-lg">{title}</h2>
      <div className="divide-y divide-ink-line/70">{children}</div>
    </motion.section>
  );
}

function Row({
  label,
  description,
  leading,
  children,
}: {
  label: string;
  description: string;
  leading?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="flex min-w-0 items-center gap-4">
        {leading}
        <div className="min-w-0">
          <p className="font-bold">{label}</p>
          <p className="mt-0.5 text-sm text-paper-muted">{description}</p>
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly (readonly [T, string])[];
}) {
  return (
    <div className="flex rounded-full border border-ink-line bg-ink-deep/70 p-1">
      {options.map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "relative rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors",
            value === key ? "text-ink" : "text-paper-muted hover:text-paper",
          )}
        >
          {value === key && (
            <motion.span
              layoutId={`segmented-${id}`}
              className="absolute inset-0 rounded-full bg-sakura"
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
            />
          )}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

function Switch({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-12 rounded-full transition-colors disabled:opacity-40",
        checked ? "bg-sakura" : "bg-ink-line",
      )}
    >
      <motion.span
        className="absolute top-1 left-1 size-5 rounded-full bg-paper shadow"
        animate={{ x: checked ? 20 : 0 }}
        transition={{ type: "spring", stiffness: 600, damping: 30 }}
      />
    </button>
  );
}

function Shortcuts() {
  const mod = IS_MAC ? "⌘" : "Ctrl";
  const groups: [string, [string, string][]][] = [
    [
      "En cualquier sitio",
      [
        [`${mod} K  o  /`, "Buscar"],
        [IS_MAC ? "⌘ [" : "Alt ←", "Atrás"],
        [`${mod} ↵`, "En la búsqueda: añadir a Plan to Watch"],
      ],
    ],
    [
      "Sobre un anime (ficha o tarjeta enfocada)",
      [
        ["P W H C D", "Plan to Watch, Watching, On Hold, Completed, Dropped"],
        ["+  −", "Sumar o restar un episodio"],
        ["1 … 9, 0", "Nota sobre 10 (0 es un 10)"],
        ["Retroceso", "Borrar la nota"],
        ["N", "Notas"],
      ],
    ],
  ];
  return (
    <div className="space-y-5 py-3">
      {groups.map(([title, rows]) => (
        <div key={title}>
          <h3 className="mb-2 text-xs text-paper-muted">{title}</h3>
          <dl className="space-y-2">
            {rows.map(([keys, action]) => (
              <div key={keys} className="flex items-center justify-between gap-6 text-sm">
                <dd>{action}</dd>
                <dt>
                  {keys.split(/\s{2}|(?<=\S) (?=\S)/).map((k) => (
                    <kbd
                      key={k}
                      className="ml-1 inline-block min-w-7 rounded-md border border-ink-line bg-ink-deep px-2 py-0.5 text-center text-xs font-bold"
                    >
                      {k}
                    </kbd>
                  ))}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
