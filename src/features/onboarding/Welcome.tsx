import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Link2,
  MonitorPlay,
  Sparkles,
  UserRound,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog } from "radix-ui";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { seasonQuery } from "@/catalog/season";
import type { LibraryEntry } from "@/domain/library";
import { seasonOf } from "@/domain/media";
import { cn } from "@/lib/cn";
import { useLibrary } from "@/library/hooks";
import { cancelSignIn, signInWithAniList, useSession } from "@/library/session";
import { isDesktop } from "@/platform/desktop";
import { canReadPlayback, playbackSettings } from "@/playback/client";
import { discordSettings } from "@/playback/discord";
import { Odometer } from "@/ui/Odometer";
import { Switch } from "@/ui/Switch";
import type { WelcomeStepId } from "./logic";
import { closeWelcome, useOnboardingRuntime } from "./store";

const STEP_META: Record<WelcomeStepId, { label: string; icon: typeof Sparkles }> = {
  cover: { label: "Bienvenida", icon: Sparkles },
  account: { label: "Tu lista", icon: UserRound },
  playback: { label: "Ver y recordar", icon: MonitorPlay },
  done: { label: "Listo", icon: Check },
};

/**
 * Bienvenida del primer arranque (SPEC §9): cuatro pasos a pantalla completa sobre la app.
 * Se puede saltar en cualquier momento («Saltar» o Esc) y repetir desde Ajustes.
 */
export function Welcome() {
  const { welcome } = useOnboardingRuntime();
  return (
    <Dialog.Root open={welcome !== null}>
      <AnimatePresence>
        {welcome && (
          <Dialog.Portal forceMount>
            <WelcomeScreen steps={welcome} />
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function WelcomeScreen({ steps }: { steps: WelcomeStepId[] }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const step = steps[index] ?? "done";
  const last = index === steps.length - 1;

  const go = (delta: number) => {
    setDirection(delta);
    setIndex((i) => Math.min(Math.max(i + delta, 0), steps.length - 1));
  };
  const next = () => (last ? closeWelcome("done") : go(1));
  const skip = () => closeWelcome(last ? "done" : "skipped");

  return (
    <Dialog.Content
      forceMount
      asChild
      aria-describedby={undefined}
      onEscapeKeyDown={(e) => {
        e.preventDefault();
        skip();
      }}
      onInteractOutside={(e) => e.preventDefault()}
    >
      <motion.div
        className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-ink-deep outline-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] } }}
      >
        <Dialog.Title className="sr-only">Bienvenida a Animeguri</Dialog.Title>
        <p className="sr-only" aria-live="polite">
          Paso {index + 1} de {steps.length}: {STEP_META[step].label}
        </p>
        <CoverWall dim={step !== "cover"} />

        {/* Barra superior: pasos y «Saltar». También es la zona de arrastre de la ventana. */}
        <div
          data-tauri-drag-region
          className="relative z-10 flex h-20 shrink-0 items-center justify-between px-10 pt-4"
        >
          <ol className="flex items-center gap-2.5 pl-16" aria-label="Pasos">
            {steps.map((id, i) => {
              const Icon = STEP_META[id].icon;
              const state = i < index ? "done" : i === index ? "current" : "next";
              return (
                <li key={id} className="flex items-center gap-2.5">
                  {i > 0 && (
                    <span
                      aria-hidden
                      className={cn(
                        "h-0.5 w-6 rounded-full transition-colors duration-500",
                        i <= index ? "bg-sakura" : "bg-ink-line",
                      )}
                    />
                  )}
                  <motion.span
                    aria-label={`${STEP_META[id].label}${state === "current" ? " (ahora)" : ""}`}
                    role="img"
                    animate={
                      state === "current"
                        ? { rotate: -6, scale: [1.3, 1] }
                        : { rotate: 0, scale: 1 }
                    }
                    transition={{ type: "spring", stiffness: 520, damping: 18 }}
                    className={cn(
                      "grid size-8 place-items-center rounded-[0.6rem] border-2 transition-colors duration-300 [&>svg]:size-4 [&>svg]:stroke-[2.5]",
                      state === "current" && "border-sakura bg-sakura text-ink",
                      state === "done" && "border-sakura text-sakura",
                      state === "next" && "border-ink-line text-paper-muted",
                    )}
                  >
                    <Icon />
                  </motion.span>
                </li>
              );
            })}
          </ol>
          {!last && (
            <button
              type="button"
              onClick={skip}
              className="flex items-center gap-2 rounded-full border border-ink-line bg-ink/60 px-4 py-2 text-sm font-bold text-paper-muted backdrop-blur-md transition-colors hover:border-paper-muted hover:text-paper"
            >
              Saltar
              <kbd className="rounded bg-ink-raised px-1.5 py-0.5 font-sans text-[0.65rem]">
                esc
              </kbd>
            </button>
          )}
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-10 pb-16">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: 48 * d }),
                center: { opacity: 1, x: 0 },
                exit: (d: number) => ({ opacity: 0, x: -48 * d }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="w-full max-w-xl"
            >
              {step === "cover" && <CoverStep onNext={next} />}
              {step === "account" && (
                <AccountStep onBack={index > 0 ? () => go(-1) : undefined} onNext={next} />
              )}
              {step === "playback" && (
                <PlaybackStep onBack={index > 0 ? () => go(-1) : undefined} onNext={next} />
              )}
              {step === "done" && <DoneStep />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </Dialog.Content>
  );
}

// --- Fondo -----------------------------------------------------------------------------------

/**
 * Pared de portadas de la temporada desfilando despacio, ladeada y en penumbra. Usa la misma
 * consulta que Inicio (ya en caché): ninguna petición extra.
 */
function CoverWall({ dim }: { dim: boolean }) {
  const { season, year } = seasonOf(new Date());
  const { data } = useQuery(seasonQuery(season, year));
  const covers = useMemo(
    () => (data ?? []).flatMap((m) => (m.cover.url ? [m.cover.url] : [])).slice(0, 30),
    [data],
  );
  const rows = [0, 1, 2].map((r) => covers.filter((_, i) => i % 3 === r));

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <motion.div
        className="absolute -inset-x-40 top-1/2 flex -translate-y-1/2 rotate-[-8deg] flex-col gap-5"
        animate={{ opacity: dim ? 0.1 : 0.22 }}
        transition={{ duration: 0.8 }}
      >
        {rows.map((row, r) =>
          row.length === 0 ? null : (
            <motion.div
              // biome-ignore lint/suspicious/noArrayIndexKey: tres filas fijas
              key={r}
              className="flex w-max gap-5"
              animate={{ x: r % 2 === 0 ? ["0%", "-50%"] : ["-50%", "0%"] }}
              transition={{
                duration: 90 + r * 20,
                repeat: Number.POSITIVE_INFINITY,
                ease: "linear",
              }}
            >
              {[...row, ...row].map((url, i) => (
                <img
                  // biome-ignore lint/suspicious/noArrayIndexKey: la fila se repite para el bucle
                  key={i}
                  src={url}
                  alt=""
                  className="h-56 w-40 rounded-xl object-cover"
                />
              ))}
            </motion.div>
          ),
        )}
      </motion.div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,var(--color-ink-deep)_75%)]" />
      <span className="screentone absolute inset-0 text-paper opacity-[0.06]" />
    </div>
  );
}

// --- Pasos -----------------------------------------------------------------------------------

function CoverStep({ onNext }: { onNext: () => void }) {
  const start = useRef<HTMLButtonElement>(null);
  useEffect(() => start.current?.focus(), []);
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative">
        {/* Onda del golpe del sello. */}
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-[2rem] border-4 border-sakura"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: [1, 1.7], opacity: [0.8, 0] }}
          transition={{ delay: 0.32, duration: 0.7, ease: "easeOut" }}
        />
        <motion.span
          aria-hidden
          className="font-display grid size-32 place-items-center rounded-[2rem] border-[5px] border-sakura bg-ink-deep text-[5rem] text-sakura shadow-[6px_6px_0_0_color-mix(in_oklab,var(--color-sakura)_30%,transparent)]"
          initial={{ scale: 2.6, rotate: -28, opacity: 0 }}
          animate={{ scale: 1, rotate: -6, opacity: 1 }}
          transition={{ type: "spring", stiffness: 360, damping: 17, delay: 0.1 }}
        >
          巡
        </motion.span>
      </div>
      <h2 className="font-display mt-10 flex text-6xl">
        {"Animeguri".split("").map((letter, i) => (
          <motion.span
            // biome-ignore lint/suspicious/noArrayIndexKey: letras fijas
            key={i}
            initial={{ opacity: 0, y: 24, rotate: 8 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 22, delay: 0.45 + i * 0.035 }}
          >
            {letter}
          </motion.span>
        ))}
      </h2>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85 }}
        className="mt-4 max-w-md text-lg text-paper-muted"
      >
        Tu estantería de anime: lo que ves, lo que vas a ver y lo que se emite esta semana, en un
        solo sitio.
      </motion.p>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
        className="mt-10"
      >
        <PrimaryButton ref={start} onClick={onNext}>
          Empezar
        </PrimaryButton>
      </motion.div>
    </div>
  );
}

function AccountStep({
  onBack,
  onNext,
}: {
  onBack?: (() => void) | undefined;
  onNext: () => void;
}) {
  const session = useSession();
  const signedIn = session.status === "signed-in";
  const signingIn = session.status === "signing-in";
  const error = session.status === "signed-out" ? session.error : undefined;

  return (
    <StepFrame
      title="Conecta tu lista"
      lead="Animeguri guarda tu lista en tu cuenta de AniList: lo que cambies aquí se ve en anilist.co, y al revés."
      onBack={onBack}
      actions={
        signedIn ? (
          <PrimaryButton onClick={onNext} autoFocus>
            Seguir
          </PrimaryButton>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="rounded-full px-4 py-2.5 text-sm font-bold text-paper-muted transition-colors hover:text-paper"
          >
            Ahora no
          </button>
        )
      }
    >
      <div className="relative min-h-[15rem] overflow-hidden rounded-3xl border border-ink-line bg-ink-raised/70 p-7 backdrop-blur-md">
        <AnimatePresence mode="wait" initial={false}>
          {signedIn ? (
            <motion.div key="in" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <SignedIn
                name={session.viewer.name}
                avatar={session.viewer.avatarUrl}
                demo={session.demo}
              />
            </motion.div>
          ) : signingIn ? (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col items-center py-4 text-center"
            >
              <span className="relative grid size-20 place-items-center">
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-full border-[3px] border-dashed border-sakura"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 6, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                />
                <Link2 className="size-7 text-sakura" strokeWidth={2.5} aria-hidden />
              </span>
              <p className="mt-5 font-bold">Termina en tu navegador</p>
              <p className="mt-1 max-w-sm text-sm text-paper-muted">
                Autoriza Animeguri en la pestaña de AniList que se ha abierto. Después vuelve aquí.
              </p>
              <button
                type="button"
                onClick={cancelSignIn}
                className="mt-4 text-sm font-bold text-paper-muted underline-offset-2 hover:text-paper hover:underline"
              >
                Cancelar
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="out"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col items-center py-4 text-center"
            >
              <motion.button
                type="button"
                disabled={!isDesktop || session.status === "restoring"}
                onClick={() => void signInWithAniList()}
                whileHover={{ y: -2, rotate: -1 }}
                whileTap={{ y: 2, scale: 0.98 }}
                autoFocus
                className="inline-flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-paper px-7 py-4 text-lg font-black text-ink shadow-[5px_5px_0_0_var(--color-sakura)] disabled:opacity-40"
              >
                <Link2 className="size-5" strokeWidth={3} aria-hidden />
                Conectar con AniList
              </motion.button>
              <p className="mt-5 max-w-sm text-sm text-paper-muted">
                {isDesktop
                  ? "Se abre AniList en tu navegador para que autorices la app. No hace falta contraseña aquí."
                  : "El inicio de sesión funciona en la app de escritorio."}
              </p>
              {error && <p className="mt-3 max-w-sm text-sm text-status-dropped">{error}</p>}
              <p className="mt-5 text-xs text-paper-muted/80">
                Sin cuenta también puedes buscar y ver fichas; la lista necesita AniList.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </StepFrame>
  );
}

/** Llegada de la lista: el avatar se estampa, el recuento sube y las portadas caen al estante. */
function SignedIn({ name, avatar, demo }: { name: string; avatar: string | null; demo: boolean }) {
  const library = useLibrary();
  const count = library.data?.length ?? 0;
  const covers = useMemo(
    () =>
      [...(library.data ?? [])]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .filter((e): e is LibraryEntry & { media: { cover: { url: string } } } =>
          Boolean(e.media.cover.url),
        )
        .slice(0, 7),
    [library.data],
  );

  return (
    <div>
      <div className="flex items-center gap-4">
        <motion.span
          className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-sakura bg-ink"
          initial={{ scale: 2, rotate: -20, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 18 }}
        >
          {avatar ? (
            <img src={avatar} alt="" className="size-full object-cover" />
          ) : (
            <UserRound className="size-7 text-sakura" aria-hidden />
          )}
        </motion.span>
        <div className="min-w-0">
          <p className="font-display truncate text-2xl">Hola, {name}</p>
          <p className="text-sm text-paper-muted" aria-live="polite">
            {demo ? (
              "Modo demo: una lista de prueba en memoria."
            ) : library.isPending ? (
              "Trayendo tu lista…"
            ) : library.isError ? (
              "No se ha podido traer tu lista. Lo reintentará al entrar."
            ) : (
              <>
                Hemos traído <Odometer value={count} className="font-bold text-paper" />{" "}
                {count === 1 ? "anime" : "animes"} de tu lista.
              </>
            )}
          </p>
        </div>
      </div>

      {/* Estante: las portadas más recientes caen una detrás de otra. */}
      <div className="relative mt-7 h-28">
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-2 px-2">
          {covers.map((entry, i) => (
            <motion.img
              key={entry.mediaId}
              src={entry.media.cover.url}
              alt=""
              className="h-[5.5rem] w-[3.7rem] rounded-md object-cover shadow-lg shadow-black/50"
              style={{ transformOrigin: "bottom center" }}
              initial={{ y: -220, rotate: (i % 2 ? 1 : -1) * (12 + i * 2), opacity: 0 }}
              animate={{ y: 0, rotate: ((i * 7) % 5) - 2, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.25 + i * 0.07 }}
            />
          ))}
        </div>
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-2 h-2 rounded-full bg-ink-line shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
        />
      </div>
    </div>
  );
}

function PlaybackStep({
  onBack,
  onNext,
}: {
  onBack?: (() => void) | undefined;
  onNext: () => void;
}) {
  const playback = playbackSettings.use();
  const discord = discordSettings.use();
  const windows = typeof navigator !== "undefined" && /Windows/.test(navigator.userAgent);
  // Fuera de Windows no hay controles multimedia ni títulos de ventana: solo Stremio y VLC web.
  const sources = windows
    ? ["Stremio", "VLC", "mpv", "MPC-HC", "Reproductor de Windows"]
    : ["Stremio", "VLC (interfaz web)"];

  return (
    <StepFrame
      title="Lo que ves, apuntado solo"
      lead="Cuando reproduces un episodio, Animeguri lo reconoce, lo enseña como «Viendo ahora» y lo marca como visto al terminarlo. Siempre con opción de deshacer."
      onBack={onBack}
      actions={
        <PrimaryButton onClick={onNext} autoFocus>
          Seguir
        </PrimaryButton>
      }
    >
      <ul className="mb-5 flex flex-wrap gap-2.5" aria-label="Reproductores que reconoce">
        {sources.map((name, i) => (
          <motion.li
            key={name}
            initial={{ opacity: 0, scale: 0.6, rotate: 0 }}
            animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 2 : -2 }}
            transition={{ type: "spring", stiffness: 500, damping: 20, delay: 0.1 + i * 0.05 }}
            className="rounded-xl border-[2.5px] border-ink bg-tape px-3 py-1 text-sm font-black text-ink shadow-[3px_3px_0_0_var(--color-ink)]"
          >
            {name}
          </motion.li>
        ))}
      </ul>
      <div className="divide-y divide-ink-line/70 rounded-3xl border border-ink-line bg-ink-raised/70 px-6 backdrop-blur-md">
        <ToggleRow
          label="Detectar lo que reproduzco"
          description="Reconoce el anime y el episodio que suenan."
          checked={playback.detect}
          onChange={(detect) => playbackSettings.set({ ...playback, detect })}
        />
        <ToggleRow
          label="Marcar al terminar"
          description="Al acabar un episodio (o pasar al siguiente) se marca como visto."
          checked={playback.autoMark}
          disabled={!playback.detect}
          onChange={(autoMark) => playbackSettings.set({ ...playback, autoMark })}
        />
        <ToggleRow
          label="Mostrarlo en Discord"
          description="«Viendo Frieren, episodio 7» en tu perfil. Necesita Discord abierto."
          checked={discord.enabled}
          onChange={(enabled) => discordSettings.set({ enabled })}
        />
      </div>
      {!canReadPlayback && (
        <p className="mt-3 text-xs text-paper-muted">
          La detección funciona en la app de escritorio.
        </p>
      )}
    </StepFrame>
  );
}

function DoneStep() {
  const session = useSession();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full border-4 border-hanko"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: [1, 1.8], opacity: [0.8, 0] }}
          transition={{ delay: 0.3, duration: 0.7, ease: "easeOut" }}
        />
        <motion.span
          aria-hidden
          className="font-display grid size-32 place-items-center rounded-full border-[5px] border-hanko text-[4.5rem] text-hanko"
          initial={{ scale: 2.6, rotate: 24, opacity: 0 }}
          animate={{ scale: 1, rotate: -8, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.1 }}
        >
          完
        </motion.span>
      </div>
      <h2 className="font-display mt-9 text-5xl">Todo listo</h2>
      <p className="mt-3 max-w-md text-paper-muted">
        {session.status === "signed-in"
          ? "Tu lista ya está en la estantería. ¿Te enseño dónde está cada cosa? Son tres paradas."
          : "Puedes conectar AniList cuando quieras desde el menú o los Ajustes. ¿Te enseño dónde está cada cosa? Son tres paradas."}
      </p>
      <div className="mt-9 flex items-center gap-3">
        <PrimaryButton ref={first} onClick={() => closeWelcome("done", true)}>
          Enséñame lo básico
        </PrimaryButton>
        <button
          type="button"
          onClick={() => closeWelcome("done")}
          className="rounded-full border border-ink-line px-5 py-3 text-sm font-bold text-paper-muted transition-colors hover:border-paper-muted hover:text-paper"
        >
          Ya me apaño
        </button>
      </div>
    </div>
  );
}

// --- Piezas ----------------------------------------------------------------------------------

function StepFrame({
  title,
  lead,
  onBack,
  actions,
  children,
}: {
  title: string;
  lead: string;
  onBack?: (() => void) | undefined;
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <h2 className="font-display text-4xl">{title}</h2>
      <p className="mt-2.5 mb-7 text-paper-muted">{lead}</p>
      {children}
      <div className="mt-7 flex items-center justify-between">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-paper-muted transition-colors hover:text-paper"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Atrás
          </button>
        ) : (
          <span />
        )}
        {actions}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <p className="font-bold">{label}</p>
        <p className="mt-0.5 text-sm text-paper-muted">{description}</p>
      </div>
      <Switch checked={checked} disabled={disabled} label={label} onChange={onChange} />
    </div>
  );
}

function PrimaryButton({
  children,
  ref,
  ...props
}: {
  children: ReactNode;
  ref?: React.Ref<HTMLButtonElement>;
  onClick: () => void;
  autoFocus?: boolean;
}) {
  return (
    <motion.button
      ref={ref}
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ y: 1, scale: 0.97 }}
      className="group inline-flex items-center gap-2 rounded-full bg-sakura px-6 py-3 font-bold text-ink shadow-[0_8px_24px_-6px_color-mix(in_oklab,var(--color-sakura)_60%,transparent)]"
      {...props}
    >
      {children}
      <ArrowRight
        className="size-4 transition-transform group-hover:translate-x-0.5"
        strokeWidth={3}
        aria-hidden
      />
    </motion.button>
  );
}
