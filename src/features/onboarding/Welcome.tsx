import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Link2,
  MonitorPlay,
  Play,
  Plus,
  Sparkles,
  UserRound,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog } from "radix-ui";
import { type CSSProperties, type ReactNode, type Ref, useEffect, useMemo, useState } from "react";
import { useReduceMotion } from "@/app/motion";
import { seasonQuery } from "@/catalog/season";
import type { LibraryEntry } from "@/domain/library";
import { type MediaSummary, seasonOf } from "@/domain/media";
import { LIST_STATUSES, STATUS_LABEL } from "@/domain/status";
import { PALETTE_SHORTCUT } from "@/features/search/palette-store";
import { cn } from "@/lib/cn";
import { readableAccent } from "@/lib/color";
import { useLibrary } from "@/library/hooks";
import { cancelSignIn, signInWithAniList, useSession } from "@/library/session";
import { isDesktop } from "@/platform/desktop";
import { canReadPlayback, playbackSettings } from "@/playback/client";
import { discordSettings } from "@/playback/discord";
import { STATUS_ICON } from "@/ui/StatusIcon";
import { Switch } from "@/ui/Switch";
import type { WelcomeStepId } from "./logic";
import { closeWelcome, useOnboardingRuntime } from "./store";

const STEP_META: Record<WelcomeStepId, { label: string; icon: typeof Sparkles }> = {
  cover: { label: "Bienvenida", icon: Sparkles },
  account: { label: "Tu lista", icon: UserRound },
  playback: { label: "Ver y recordar", icon: MonitorPlay },
  done: { label: "Listo", icon: Check },
};

/** Sombra de cartel: el texto grande lleva un calco rojo de sello desplazado. */
const POSTER_SHADOW: CSSProperties = { textShadow: "5px 5px 0 var(--color-hanko)" };

/**
 * Bienvenida del primer arranque (SPEC §9): cuatro pasos a pantalla completa sobre la app.
 * Cada paso tiene la misma composición: el muro de portadas ladeado de fondo, el texto a la
 * izquierda y un collage de pegatinas a la derecha (que desaparece si la ventana es estrecha).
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

/** Lo que necesitan los pasos de la lista del usuario y de la temporada. */
function useWelcomeData() {
  const session = useSession();
  const signedIn = session.status === "signed-in";
  const library = useLibrary();
  const { season, year } = seasonOf(new Date());
  // La misma consulta que Inicio (ya en caché): ninguna petición extra.
  const seasonMedia = useQuery(seasonQuery(season, year)).data;
  const entries = signedIn ? library.data : undefined;
  const recent = useMemo(
    () => [...(entries ?? [])].sort((a, b) => b.updatedAt - a.updatedAt),
    [entries],
  );
  const popular = useMemo(() => (seasonMedia ?? []).filter((m) => m.cover.url), [seasonMedia]);
  return { session, signedIn, library, entries, recent, popular };
}

function WelcomeScreen({ steps }: { steps: WelcomeStepId[] }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const step = steps[index] ?? "done";
  const last = index === steps.length - 1;
  const data = useWelcomeData();

  const go = (delta: number) => {
    setDirection(delta);
    setIndex((i) => Math.min(Math.max(i + delta, 0), steps.length - 1));
  };
  const navigate = useNavigate();
  // Al terminar se entra siempre por Temporada (también si se abrió desde Ajustes), y el paseo
  // empieza allí. Saltarla a medias deja la pantalla en la que estabas.
  const finish = (thenTour = false) => {
    void navigate({ to: "/" });
    closeWelcome("done", thenTour);
  };
  const next = () => (last ? finish() : go(1));
  const skip = () => (last ? finish() : closeWelcome("skipped"));
  const back = index > 0 ? () => go(-1) : undefined;

  // El muro es la temporada; en «Tu lista», en cuanto hay lista, pasa a ser la tuya.
  const ownWall = step === "account" && data.recent.length > 0;
  const wallCovers = (ownWall ? data.recent.map((e) => e.media) : data.popular).flatMap((m) =>
    m.cover.url ? [m.cover.url] : [],
  );
  const wallTone =
    step === "account" && !data.signedIn
      ? { opacity: 0.3, gray: true }
      : step === "playback"
        ? { opacity: 0.32, gray: false }
        : { opacity: 0.42, gray: false };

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
      // El foco va a la propia bienvenida, no a un botón: si no, cada paso abriría con el contorno
      // de foco pintado. Con Tab se llega a todo igual (y el foco no sale de aquí).
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement | null)?.focus();
      }}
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
        <CoverWall
          key={ownWall ? "own" : "season"}
          covers={wallCovers}
          opacity={wallTone.opacity}
          gray={wallTone.gray}
        />

        {/* Barra superior: pasos y «Saltar». También es la zona de arrastre de la ventana. */}
        <div
          data-tauri-drag-region
          className="relative z-10 flex h-20 shrink-0 items-center justify-between px-16 pt-4"
        >
          <ol className="flex items-center gap-2.5" aria-label="Pasos">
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
                    {state === "done" ? <Check /> : <Icon />}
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

        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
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
              className="flex min-h-0 flex-1 flex-col"
            >
              {step === "cover" && <CoverStep data={data} onNext={next} />}
              {step === "account" && <AccountStep data={data} onBack={back} onNext={next} />}
              {step === "playback" && <PlaybackStep data={data} onBack={back} onNext={next} />}
              {step === "done" && <DoneStep data={data} onBack={back} onFinish={finish} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </Dialog.Content>
  );
}

type Data = ReturnType<typeof useWelcomeData>;

// --- Composición -----------------------------------------------------------------------------

/**
 * Texto a la izquierda y collage a la derecha, con un hueco que crece con la ventana. El collage
 * se encoge con el ancho y con el alto disponibles, y por debajo de 1024 px desaparece: nunca
 * llega a pisar el texto.
 */
function StepLayout({
  children,
  collage,
  footer,
}: {
  children: ReactNode;
  collage?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <>
      <div className="flex min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto my-auto flex w-full max-w-[1120px] items-center justify-between gap-[clamp(2.5rem,7vw,7rem)] px-16 py-6">
          <div className="w-full max-w-[30rem] min-w-0">{children}</div>
          {collage && (
            <div
              aria-hidden
              className="relative hidden aspect-[32/43] shrink-0 lg:block"
              style={{ width: "min(340px, 30vw, calc((100vh - 15rem) * 0.74))" }}
            >
              {collage}
            </div>
          )}
        </div>
      </div>
      <div className="mx-auto flex h-24 w-full max-w-[1120px] shrink-0 items-center justify-between px-16 pb-4">
        {footer}
      </div>
    </>
  );
}

/**
 * Pared de portadas desfilando despacio, ladeada, que se funde con la tinta hacia la izquierda
 * para dejar sitio al texto.
 */
function CoverWall({
  covers,
  opacity,
  gray,
}: {
  covers: string[];
  opacity: number;
  gray: boolean;
}) {
  const rows = useMemo(() => {
    if (covers.length === 0) return [];
    return [0, 1, 2, 3, 4].map((r) =>
      Array.from({ length: 12 }, (_, k) => covers[(r * 7 + k * 5) % covers.length] ?? ""),
    );
  }, [covers]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <motion.div
        className="absolute -inset-x-40 -top-16 flex rotate-[-8deg] flex-col gap-3.5"
        initial={{ opacity: 0 }}
        animate={{ opacity, filter: gray ? "grayscale(0.6)" : "grayscale(0)" }}
        transition={{ duration: 0.8 }}
      >
        {rows.map((row, r) => (
          <motion.div
            // biome-ignore lint/suspicious/noArrayIndexKey: cinco filas fijas
            key={r}
            className="flex w-max gap-3.5"
            style={{ marginLeft: r % 2 ? -66 : 0 }}
            animate={{ x: r % 2 === 0 ? ["0%", "-50%"] : ["-50%", "0%"] }}
            transition={{
              duration: 110 + r * 15,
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
                className="h-[10.5rem] w-[7.4rem] shrink-0 rounded-xl object-cover"
              />
            ))}
          </motion.div>
        ))}
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-ink-deep)_0%,rgb(13_11_22/0.94)_34%,rgb(13_11_22/0.55)_64%,rgb(13_11_22/0.35)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(13_11_22/0.85)_0%,transparent_18%,transparent_78%,var(--color-ink-deep)_100%)]" />
      <span className="screentone absolute inset-0 text-paper opacity-[0.07]" />
    </div>
  );
}

// --- Pasos -----------------------------------------------------------------------------------

function CoverStep({ data, onNext }: { data: Data; onNext: () => void }) {
  return (
    <StepLayout
      collage={<CoverTrio covers={data.popular.slice(0, 3)} tag="Lo más visto esta temporada" />}
    >
      <div className="relative inline-block">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-[26px] border-4 border-sakura"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: [1, 1.7], opacity: [0.8, 0] }}
          transition={{ delay: 0.32, duration: 0.7, ease: "easeOut" }}
        />
        <motion.span
          aria-hidden
          className="font-display grid size-[clamp(4.5rem,13vh,6rem)] place-items-center rounded-[26px] border-[5px] border-sakura bg-ink-deep text-[clamp(2.6rem,7.5vh,3.6rem)] text-sakura shadow-[6px_6px_0_0_var(--color-hanko)]"
          initial={{ scale: 2.6, rotate: -28, opacity: 0 }}
          animate={{ scale: 1, rotate: -6, opacity: 1 }}
          transition={{ type: "spring", stiffness: 360, damping: 17, delay: 0.1 }}
        >
          巡
        </motion.span>
      </div>
      <h2
        className="font-display mt-[clamp(1.25rem,4vh,2.2rem)] flex text-[clamp(3rem,5.6vw,5.25rem)] leading-[0.95]"
        style={POSTER_SHADOW}
      >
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
      <Rise delay={0.8}>
        <p className="mt-6 text-lg font-bold">Tu estantería de anime.</p>
        <p className="mt-1.5 text-base leading-relaxed text-[#a9a2c6]">
          Lo que ves, lo que vas a ver y lo que se emite esta semana, en un solo sitio. Son cuatro
          pasos y menos de un minuto.
        </p>
      </Rise>
      <Rise delay={0.95} className="mt-[clamp(1.5rem,4.5vh,2.2rem)]">
        <PrimaryButton onClick={onNext} big>
          Empezar
        </PrimaryButton>
      </Rise>
    </StepLayout>
  );
}

function AccountStep({
  data,
  onBack,
  onNext,
}: {
  data: Data;
  onBack?: (() => void) | undefined;
  onNext: () => void;
}) {
  const { session, signedIn, library, recent } = data;
  const signingIn = session.status === "signing-in";
  const error = session.status === "signed-out" ? session.error : undefined;
  const loading = signedIn && library.isPending;
  const empty = signedIn && !loading && recent.length === 0;

  const collage = !signedIn ? (
    <EmptyTrio tag="Aquí llegará tu lista" mark="?" />
  ) : loading ? (
    <EmptyTrio tag="Trayendo tu lista…" />
  ) : empty ? (
    <EmptyTrio tag="Tu primer anime irá aquí" />
  ) : (
    <CoverTrio covers={recent.slice(0, 3).map((e) => e.media)} tag="Lo último que has visto" />
  );

  return (
    <StepLayout
      collage={collage}
      footer={
        <>
          <BackButton onClick={onBack} />
          {signedIn ? (
            <PrimaryButton onClick={onNext}>Seguir</PrimaryButton>
          ) : (
            <SecondaryButton onClick={onNext}>Ahora no</SecondaryButton>
          )}
        </>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {session.status === "signed-in" ? (
          <motion.div key="in" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Chip icon={<Check />}>Conectado con AniList</Chip>
            <div className="mt-[clamp(1rem,3vh,1.4rem)] flex items-center gap-4">
              <motion.span
                className="font-display grid size-16 shrink-0 -rotate-[8deg] place-items-center overflow-hidden rounded-full border-4 border-sakura bg-ink-raised text-2xl text-sakura shadow-[4px_4px_0_0_var(--color-hanko)]"
                initial={{ scale: 2, rotate: -30, opacity: 0 }}
                animate={{ scale: 1, rotate: -8, opacity: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 18 }}
              >
                {session.viewer.avatarUrl ? (
                  <img src={session.viewer.avatarUrl} alt="" className="size-full object-cover" />
                ) : (
                  session.viewer.name.slice(0, 1).toUpperCase()
                )}
              </motion.span>
              <p className="font-display min-w-0 truncate text-[clamp(1.75rem,3vw,2.15rem)] leading-none">
                Hola, {session.viewer.name}
              </p>
            </div>
            {loading ? (
              <p className="mt-8 text-lg font-bold text-paper-muted" aria-live="polite">
                Trayendo tu lista…
              </p>
            ) : library.isError ? (
              <p className="mt-8 max-w-sm text-paper-muted">
                No se ha podido traer tu lista. Lo reintentará al entrar en la app.
              </p>
            ) : empty ? (
              <EmptyLibrary />
            ) : (
              <LibraryCount entries={recent} />
            )}
          </motion.div>
        ) : (
          <motion.div key="out" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Chip icon={<UserRound />}>Tu lista</Chip>
            <h2
              className="font-display mt-[clamp(1rem,3vh,1.4rem)] text-[clamp(2.75rem,4.6vw,3.75rem)] leading-none"
              style={POSTER_SHADOW}
            >
              Conecta
              <br />
              tu lista
            </h2>
            <p className="mt-5 max-w-[27rem] leading-relaxed text-[#a9a2c6]">
              Animeguri guarda tu lista en tu cuenta de AniList: lo que cambies aquí se ve en
              anilist.co, y al revés.
            </p>
            <AnimatePresence mode="wait" initial={false}>
              {signingIn ? (
                <motion.div
                  key="waiting"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-[clamp(1.25rem,4vh,2rem)] flex items-center gap-4"
                >
                  <span className="relative grid size-14 shrink-0 place-items-center">
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 rounded-full border-[3px] border-dashed border-sakura"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 6, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                    />
                    <Link2 className="size-5 text-sakura" strokeWidth={2.75} aria-hidden />
                  </span>
                  <div>
                    <p className="font-bold">Termina en tu navegador</p>
                    <p className="text-sm text-[#a9a2c6]">
                      Autoriza Animeguri en la pestaña de AniList.{" "}
                      <button
                        type="button"
                        onClick={cancelSignIn}
                        className="font-bold text-paper-muted underline-offset-2 hover:text-paper hover:underline"
                      >
                        Cancelar
                      </button>
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="out"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                >
                  <motion.button
                    type="button"
                    disabled={!isDesktop || session.status === "restoring"}
                    onClick={() => void signInWithAniList()}
                    whileHover={{ y: -2, rotate: -2 }}
                    whileTap={{ y: 2, scale: 0.98 }}
                    className="mt-[clamp(1.25rem,4vh,2rem)] inline-flex -rotate-1 items-center gap-3 rounded-[18px] border-[3px] border-ink bg-paper px-6 py-4 text-lg font-black text-ink shadow-[6px_6px_0_0_var(--color-sakura)] disabled:opacity-40"
                  >
                    <Link2 className="size-5" strokeWidth={3} aria-hidden />
                    Conectar con AniList
                  </motion.button>
                  <p className="mt-4 max-w-[25rem] text-[0.82rem] leading-normal text-[#a9a2c6]">
                    {isDesktop
                      ? "Se abre AniList en tu navegador para que autorices la app. Sin cuenta también puedes buscar y ver fichas."
                      : "El inicio de sesión funciona en la app de escritorio."}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
            {error && <p className="mt-3 max-w-sm text-sm text-status-dropped">{error}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </StepLayout>
  );
}

/** El número grande de anime que ha traído, la barra por listas y su leyenda. */
function LibraryCount({ entries }: { entries: LibraryEntry[] }) {
  const count = useCountUp(entries.length);
  const counts = LIST_STATUSES.map((status) => ({
    status,
    count: entries.filter((e) => e.status === status).length,
  }));
  return (
    <>
      <div className="mt-[clamp(1.25rem,3.5vh,1.75rem)] flex items-end gap-4">
        <span
          className="font-display text-[clamp(5rem,10vw,9.4rem)] leading-[0.78] tabular-nums"
          style={{ textShadow: "6px 6px 0 var(--color-hanko)" }}
        >
          {count}
        </span>
        <span className="pb-1.5 text-lg leading-tight font-bold">
          {entries.length === 1 ? "anime ya" : "animes ya"}
          <br />
          registrados
        </span>
      </div>
      <div className="mt-[clamp(1.25rem,4vh,2.1rem)] flex h-3 w-full max-w-[27rem] gap-[3px]">
        {counts
          .filter((c) => c.count > 0)
          .map((c, i) => (
            <motion.span
              key={c.status}
              className="min-w-2 origin-left rounded-[3px]"
              style={{ flex: `${c.count} 1 0`, background: `var(--color-status-${c.status})` }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 26, delay: 0.3 + i * 0.08 }}
            />
          ))}
      </div>
      <div className="mt-3.5 grid w-full max-w-[28rem] grid-cols-5 gap-1.5">
        {counts.map(({ status, count: n }) => {
          const Icon = STATUS_ICON[status];
          return (
            <div key={status} className="flex min-w-0 flex-col gap-1.5">
              <span
                className="grid size-6 place-items-center rounded-[7px] border-2 [&>svg]:size-3 [&>svg]:stroke-[3]"
                style={{
                  borderColor: `var(--color-status-${status})`,
                  color: `var(--color-status-${status})`,
                }}
              >
                <Icon />
              </span>
              <span className="font-display text-xl leading-none">{n}</span>
              <span className="truncate text-[0.7rem] text-[#a9a2c6]">{STATUS_LABEL[status]}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Cuenta conectada sin nada en la lista: la invitación a empezar. */
function EmptyLibrary() {
  return (
    <>
      <h2
        className="font-display mt-[clamp(1.25rem,4vh,1.9rem)] text-[clamp(2.4rem,4vw,2.9rem)] leading-[1.05]"
        style={POSTER_SHADOW}
      >
        Tu estantería
        <br />
        empieza hoy
      </h2>
      <p className="mt-4 text-[1.05rem] font-bold">Aún no tienes animes registrados.</p>
      <p className="mt-1.5 max-w-[27rem] leading-relaxed text-[#a9a2c6]">
        Comienza ahora: busca cualquiera con <Kbd>{PALETTE_SHORTCUT}</Kbd> o añade los de esta
        temporada desde su portada, en Temporada.
      </p>
      <div className="mt-6 flex items-center gap-2.5">
        {LIST_STATUSES.map((status, i) => {
          const Icon = STATUS_ICON[status];
          return (
            <span
              key={status}
              className="grid size-[34px] place-items-center rounded-[10px] border-2 border-dashed [&>svg]:size-3.5 [&>svg]:stroke-[3]"
              style={{
                borderColor: `var(--color-status-${status})`,
                color: `var(--color-status-${status})`,
                rotate: `${[-6, 4, -3, -8, 6][i] ?? 0}deg`,
              }}
            >
              <Icon />
            </span>
          );
        })}
        <span className="ml-1.5 text-[0.82rem] text-[#a9a2c6]">Tus cinco listas, esperando</span>
      </div>
    </>
  );
}

function PlaybackStep({
  data,
  onBack,
  onNext,
}: {
  data: Data;
  onBack?: (() => void) | undefined;
  onNext: () => void;
}) {
  const playback = playbackSettings.use();
  const discord = discordSettings.use();
  const windows = typeof navigator !== "undefined" && /Windows/.test(navigator.userAgent);
  // Fuera de Windows no hay controles multimedia ni títulos de ventana: solo Stremio y VLC web.
  const sources = windows ? "Stremio, VLC, mpv y MPC-HC" : "Stremio y VLC";

  // El ejemplo del collage: lo que estás viendo de tu lista, o lo más visto de la temporada.
  const watching = data.recent.find((e) => e.status === "watching");
  const media = watching?.media ?? data.popular[0];
  const episode = watching ? Math.min(watching.progress + 1, watching.media.episodes ?? 999) : 1;

  return (
    <StepLayout
      collage={
        media && <PlaybackCollage media={media} episode={episode} tag={`Funciona con ${sources}`} />
      }
      footer={
        <>
          <BackButton onClick={onBack} />
          <PrimaryButton onClick={onNext}>Seguir</PrimaryButton>
        </>
      }
    >
      <Chip icon={<Play />}>Ver y recordar</Chip>
      <h2
        className="font-display mt-[clamp(1rem,3vh,1.4rem)] text-[clamp(2.6rem,4.2vw,3.25rem)] leading-[1.02]"
        style={POSTER_SHADOW}
      >
        Automatiza
        <br />
        tu progreso
      </h2>
      <p className="mt-4 max-w-[27rem] text-[0.95rem] leading-relaxed text-[#a9a2c6]">
        Animeguri reconoce el episodio que reproduces y lo marca como visto al terminarlo. Siempre
        con opción de deshacer.
      </p>
      <div className="mt-[clamp(0.75rem,2.5vh,1.4rem)] divide-y divide-ink-line/80">
        <ToggleRow
          label="Detectar lo que reproduzco"
          description="El anime y el episodio que suenan."
          checked={playback.detect}
          onChange={(detect) => playbackSettings.set({ ...playback, detect })}
        />
        <ToggleRow
          label="Marcar al terminar"
          description="Al acabar un episodio o pasar al siguiente."
          checked={playback.autoMark}
          disabled={!playback.detect}
          onChange={(autoMark) => playbackSettings.set({ ...playback, autoMark })}
        />
        <ToggleRow
          label="Mostrarlo en Discord"
          description="Visible en tu perfil. Necesita Discord abierto."
          checked={discord.enabled}
          onChange={(enabled) => discordSettings.set({ enabled })}
        />
      </div>
      {!canReadPlayback && (
        <p className="mt-2 text-xs text-paper-muted">
          La detección funciona en la app de escritorio.
        </p>
      )}
    </StepLayout>
  );
}

function DoneStep({
  data,
  onBack,
  onFinish,
}: {
  data: Data;
  onBack?: (() => void) | undefined;
  onFinish: (thenTour?: boolean) => void;
}) {
  return (
    <StepLayout collage={<TourCollage />} footer={<BackButton onClick={onBack} />}>
      <Chip icon={<Check />}>Todo listo</Chip>
      <div className="mt-[clamp(1.1rem,3.5vh,1.6rem)] flex items-center gap-5">
        <h2
          className="font-display text-[clamp(4rem,7.5vw,6.5rem)] leading-[0.9]"
          style={{ textShadow: "6px 6px 0 var(--color-hanko)" }}
        >
          ¡Listo!
        </h2>
        <motion.span
          aria-hidden
          className="font-display grid size-[clamp(3.75rem,9vh,4.9rem)] shrink-0 place-items-center rounded-full border-4 border-hanko text-[clamp(1.9rem,4.5vh,2.5rem)] text-hanko"
          initial={{ scale: 2.6, rotate: 24, opacity: 0 }}
          animate={{ scale: 1, rotate: -10, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.25 }}
        >
          完
        </motion.span>
      </div>
      <p className="mt-6 text-lg font-bold">
        {data.signedIn
          ? "Tu lista ya está en la estantería."
          : "Puedes conectar AniList cuando quieras."}
      </p>
      <p className="mt-1.5 max-w-[27rem] leading-relaxed text-[#a9a2c6]">
        {data.signedIn
          ? "¿Te enseño dónde está cada cosa? Son tres paradas sobre la app, y puedes saltarlo cuando quieras."
          : "Está abajo del todo en el menú, o en Ajustes. ¿Te enseño dónde está cada cosa? Son tres paradas."}
      </p>
      <div className="mt-[clamp(1.5rem,4.5vh,2.2rem)] flex flex-wrap items-center gap-3">
        <PrimaryButton onClick={() => onFinish(true)} big>
          Enséñame lo básico
        </PrimaryButton>
        <SecondaryButton onClick={() => onFinish()}>Ya me apaño</SecondaryButton>
      </div>
    </StepLayout>
  );
}

// --- Collages --------------------------------------------------------------------------------

/** Posiciones del trío (en % de la caja 320×430 del collage): detrás izquierda, detrás derecha, delante. */
const TRIO = [
  { left: "0%", top: "16.3%", width: "46.9%", height: "49.8%", rotate: -11, delay: 0.15 },
  { left: "46.9%", top: "27.9%", width: "46.9%", height: "49.8%", rotate: 9, delay: 0.22 },
  { left: "20.6%", top: "0%", width: "55%", height: "58.1%", rotate: -2, delay: 0.3 },
] as const;

function CoverTrio({ covers, tag }: { covers: MediaSummary[]; tag: string }) {
  if (covers.length === 0) return <EmptyTrio />;
  return (
    <>
      {TRIO.map((spot, i) => {
        const media = covers[i] ?? covers[0];
        if (!media?.cover.url) return null;
        const front = i === 2;
        return (
          <motion.img
            key={media.id}
            src={media.cover.url}
            alt=""
            className={cn(
              "absolute rounded-[12px] border-4 border-paper object-cover",
              front
                ? "shadow-[8px_8px_0_0_var(--color-sakura)]"
                : "shadow-[6px_6px_0_0_var(--color-ink-deep)]",
            )}
            style={{ left: spot.left, top: spot.top, width: spot.width, height: spot.height }}
            initial={{ opacity: 0, y: -40, rotate: spot.rotate * 2.5, scale: 1.1 }}
            animate={{ opacity: 1, y: 0, rotate: spot.rotate, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18, delay: spot.delay }}
          />
        );
      })}
      <Tape className="top-[74%] right-[-4%]" delay={0.45}>
        {tag}
      </Tape>
    </>
  );
}

/** El trío en hueco: la lista que aún no está (o que está llegando). */
function EmptyTrio({ tag, mark }: { tag?: string; mark?: string }) {
  return (
    <>
      {TRIO.map((spot, i) => {
        const front = i === 2;
        return (
          <motion.span
            // biome-ignore lint/suspicious/noArrayIndexKey: tres huecos fijos
            key={i}
            className={cn(
              "absolute grid place-items-center rounded-[12px] border-[3px] border-dashed",
              front
                ? "border-sakura bg-ink-raised/90 text-sakura"
                : "border-[#4a4470] bg-ink-raised/75",
            )}
            style={{ left: spot.left, top: spot.top, width: spot.width, height: spot.height }}
            initial={{ opacity: 0, rotate: 0 }}
            animate={{ opacity: 1, rotate: spot.rotate }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: spot.delay }}
          >
            {front && (
              <span className="flex flex-col items-center gap-3">
                <span className="grid size-14 place-items-center rounded-full border-[3px] border-dashed border-sakura">
                  <Plus className="size-6" strokeWidth={3} />
                </span>
                {mark && (
                  <span className="font-display text-3xl leading-none text-paper">{mark}</span>
                )}
              </span>
            )}
          </motion.span>
        );
      })}
      {tag && (
        <Tape className="top-[74%] right-[-4%]" delay={0.4}>
          {tag}
        </Tape>
      )}
    </>
  );
}

/** «Viendo ahora», la portada, de qué reproductores lee y cómo se ve en Discord. */
function PlaybackCollage({
  media,
  episode,
  tag,
}: {
  media: MediaSummary;
  episode: number;
  tag: string;
}) {
  const accent = readableAccent(media.cover.color) ?? "var(--color-sakura)";
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <>
      <motion.div
        className="absolute top-0 left-[2%] flex h-[46px] max-w-[96%] -rotate-3 items-center gap-2.5 rounded-full border-[1.5px] bg-ink-raised/95 py-1 pr-4 pl-1 shadow-[0_12px_30px_rgba(0,0,0,0.5)]"
        style={{ borderColor: `color-mix(in oklab, ${accent} 60%, transparent)` }}
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 24, delay: 0.35 }}
      >
        <span className="relative grid size-9 shrink-0 place-items-center">
          <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
            <circle
              cx="18"
              cy="18"
              r={r}
              fill="none"
              stroke="var(--color-ink-line)"
              strokeWidth="3"
            />
            <motion.circle
              cx="18"
              cy="18"
              r={r}
              fill="none"
              stroke={accent}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={c}
              initial={{ strokeDashoffset: c }}
              animate={{ strokeDashoffset: c * 0.32 }}
              transition={{ duration: 1.6, delay: 0.5, ease: "easeOut" }}
            />
          </svg>
          {media.cover.url && (
            <img src={media.cover.url} alt="" className="size-7 rounded-full object-cover" />
          )}
        </span>
        <span className="min-w-0">
          <span
            className="flex items-center gap-1.5 text-[0.62rem] font-bold"
            style={{ color: accent }}
          >
            <span className="size-1.5 animate-pulse rounded-full bg-hanko motion-reduce:animate-none" />
            Viendo ahora
          </span>
          <span className="block truncate text-[0.8rem] font-bold">
            {media.title.display} · Ep {episode}
          </span>
        </span>
      </motion.div>

      {media.cover.url && (
        <motion.img
          src={media.cover.url}
          alt=""
          className="absolute top-[15%] left-[26%] h-[55%] w-[52%] rounded-[14px] border-4 border-paper object-cover shadow-[8px_8px_0_0_var(--color-sakura)]"
          initial={{ opacity: 0, y: -40, rotate: 12 }}
          animate={{ opacity: 1, y: 0, rotate: 4 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}
        />
      )}

      <Tape className="top-[72%] left-[4%]" delay={0.5}>
        {tag}
      </Tape>

      <motion.div
        className="absolute top-[82%] left-[10%] w-[82%] -rotate-2 rounded-2xl border-[1.5px] border-ink-line bg-ink-raised px-3.5 py-3 shadow-[0_14px_30px_rgba(0,0,0,0.5)]"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 24, delay: 0.6 }}
      >
        <p className="text-[0.6rem] font-black tracking-[0.1em] text-[#a9a2c6]">
          EN TU PERFIL DE DISCORD
        </p>
        <div className="mt-2 flex items-center gap-2.5">
          {media.cover.url && (
            <img
              src={media.cover.url}
              alt=""
              className="h-14 w-10 shrink-0 rounded-md object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.8rem] font-bold">Viendo {media.title.display}</p>
            <p className="text-[0.72rem] text-[#a9a2c6]">
              Episodio {episode}
              {media.episodes ? ` de ${media.episodes}` : ""}
            </p>
            <div className="mt-1.5 h-1 rounded-full bg-ink-line">
              <div className="h-full w-[64%] rounded-full bg-paper" />
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}

/** Avance del paseo: sus tres paradas como los bocadillos que se verán. */
function TourCollage() {
  const cards = [
    {
      title: "Busca cualquier anime",
      left: "0%",
      top: "0%",
      rotate: -4,
      shadow: "var(--color-ink-deep)",
    },
    {
      title: "Tus cinco listas",
      left: "14%",
      top: "31%",
      rotate: 3,
      shadow: "var(--color-ink-deep)",
    },
    {
      title: "Lo demás, en Ajustes",
      left: "4%",
      top: "63%",
      rotate: -2,
      shadow: "var(--color-sakura)",
    },
  ];
  return (
    <>
      {cards.map((card, i) => (
        <motion.div
          key={card.title}
          className="absolute w-[84%] rounded-[18px] border-2 border-paper bg-paper px-4 py-3.5 text-ink"
          style={{ left: card.left, top: card.top, boxShadow: `5px 5px 0 0 ${card.shadow}` }}
          initial={{ opacity: 0, x: 40, rotate: card.rotate * 3 }}
          animate={{ opacity: 1, x: 0, rotate: card.rotate }}
          transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.2 + i * 0.1 }}
        >
          <p className="flex items-baseline gap-2">
            <span className="font-display text-sm text-hanko">{i + 1}/3</span>
            <span className="font-display text-[1.05rem] leading-tight">{card.title}</span>
          </p>
          {i === 0 && (
            <p className="mt-1.5 text-[0.8rem] font-medium text-ink/70">
              Pulsa{" "}
              <span className="rounded-[5px] bg-ink px-1.5 py-px text-[0.7rem] font-bold text-paper">
                {PALETTE_SHORTCUT}
              </span>{" "}
              desde cualquier pantalla.
            </p>
          )}
          {i === 1 && (
            <div className="mt-2 flex gap-1.5">
              {LIST_STATUSES.map((status) => {
                const Icon = STATUS_ICON[status];
                return (
                  <span
                    key={status}
                    className="grid size-[26px] place-items-center rounded-lg bg-ink [&>svg]:size-3 [&>svg]:stroke-[3]"
                    style={{ color: `var(--color-status-${status})` }}
                  >
                    <Icon />
                  </span>
                );
              })}
            </div>
          )}
          {i === 2 && (
            <p className="mt-1.5 text-[0.8rem] font-medium text-ink/70">
              Y esta guía, por si quieres repetirla.
            </p>
          )}
        </motion.div>
      ))}
      <Tape className="top-[91%] right-[2%]" delay={0.55}>
        El paseo, en 30 segundos
      </Tape>
    </>
  );
}

// --- Piezas ----------------------------------------------------------------------------------

/** Etiqueta de cinta de rotuladora pegada ladeada sobre el collage. */
function Tape({
  className,
  delay = 0,
  children,
}: {
  className?: string;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <motion.span
      className={cn(
        "absolute rounded-[10px] border-[2.5px] border-ink bg-tape px-3.5 py-1.5 text-[0.8rem] font-black whitespace-nowrap text-ink shadow-[3px_3px_0_0_var(--color-ink)]",
        className,
      )}
      initial={{ opacity: 0, scale: 0.6, rotate: 0 }}
      animate={{ opacity: 1, scale: 1, rotate: -4 }}
      transition={{ type: "spring", stiffness: 500, damping: 20, delay }}
    >
      {children}
    </motion.span>
  );
}

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-sakura/50 px-3 py-1.5 text-xs font-bold text-sakura [&>svg]:size-3.5 [&>svg]:stroke-[3]">
      {icon}
      {children}
    </span>
  );
}

function Rise({
  delay,
  className,
  children,
}: {
  delay: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-ink-line bg-ink-raised px-1.5 py-px font-sans text-[0.75rem] font-bold text-paper">
      {children}
    </kbd>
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
    <div className="flex items-center justify-between gap-5 py-[clamp(0.5rem,1.6vh,0.75rem)]">
      <div className="min-w-0">
        <p className="text-[0.95rem] font-bold">{label}</p>
        <p className="mt-0.5 text-[0.8rem] text-[#a9a2c6]">{description}</p>
      </div>
      <Switch checked={checked} disabled={disabled} label={label} onChange={onChange} />
    </div>
  );
}

function BackButton({ onClick }: { onClick?: (() => void) | undefined }) {
  if (!onClick) return <span />;
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-3 inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-paper-muted transition-colors hover:text-paper"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Atrás
    </button>
  );
}

function SecondaryButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-ink-line bg-ink/60 px-5 py-3 text-sm font-bold text-[#a9a2c6] backdrop-blur-sm transition-colors hover:border-paper-muted hover:text-paper"
    >
      {children}
    </button>
  );
}

function PrimaryButton({
  children,
  ref,
  big,
  ...props
}: {
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
  big?: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      ref={ref}
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ y: 1, scale: 0.97 }}
      className={cn(
        "group inline-flex items-center gap-2 rounded-full bg-sakura font-bold text-ink shadow-[0_8px_24px_-6px_color-mix(in_oklab,var(--color-sakura)_60%,transparent)]",
        big ? "px-7 py-3.5 text-base" : "px-6 py-3 text-[0.95rem]",
      )}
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

/** Cuenta de 0 a `target` al aparecer (de golpe con las animaciones reducidas). */
function useCountUp(target: number): number {
  const reduce = useReduceMotion();
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduce]);
  return value;
}
