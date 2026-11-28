import { Link } from "@tanstack/react-router";
import { motion, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { useReduceMotion } from "@/app/motion";
import { CHARACTER_ROLE_LABEL, languageLabel } from "@/catalog/labels";
import type { CharacterInMedia, VoiceActor } from "@/catalog/types";
import { cn } from "@/lib/cn";
import { Tooltip } from "@/ui/Tooltip";
import { LanguagePicker } from "../LanguagePicker";
import { availableLanguages, voiceLanguage } from "../voice-language";

/**
 * Personajes como cartas: delante el personaje, detrás su actor de voz. La carta se gira al pasar
 * el ratón (o al llegar con el teclado al actor). Los principales van primero y más grandes.
 */
export function CharacterDeck({
  items,
  hideLanguagePicker = false,
}: {
  items: CharacterInMedia[];
  /** Para cuando la página muestra un solo selector para varios mazos. */
  hideLanguagePicker?: boolean;
}) {
  const preferred = voiceLanguage.use();
  const languages = availableLanguages(items);
  const language = languages.includes(preferred) ? preferred : (languages[0] ?? preferred);

  return (
    <div>
      {!hideLanguagePicker && languages.length > 1 && (
        <LanguagePicker languages={languages} value={language} onChange={voiceLanguage.set} />
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-4">
        {items.map((item, i) => (
          <motion.li
            key={item.character.id}
            initial={{ opacity: 0, y: 20, rotate: i % 2 ? 2 : -2 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{ type: "spring", stiffness: 220, damping: 22, delay: (i % 6) * 0.04 }}
            className={item.role === "MAIN" ? "col-span-1" : undefined}
          >
            <FlipCard item={item} actor={item.voiceActors.find((v) => v.language === language)} />
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Carta de personaje: toda la carta lleva a su ficha. El actor de voz está en el círculo de la
 * esquina y en la línea "Voz: …"; al pasar el ratón (o el foco) por el círculo la carta gira y
 * enseña al actor, y un clic en el círculo lleva a su ficha.
 *
 * Solo se pinta la cara visible (se cambia al pasar los 90°): no depende de
 * `backface-visibility`, que WebKit no respeta bien. El círculo vive fuera de la carta que gira
 * para no desaparecer al girar.
 */
function FlipCard({ item, actor }: { item: CharacterInMedia; actor: VoiceActor | undefined }) {
  const [peek, setPeek] = useState(false);
  const flipped = Boolean(actor) && peek;
  const rotate = useSpring(0, { stiffness: 300, damping: 26 });
  const [showBack, setShowBack] = useState(false);
  const transform = useTransform(rotate, (r) => `perspective(1000px) rotateY(${r}deg)`);
  const main = item.role === "MAIN";

  const reduce = useReduceMotion();
  useEffect(() => {
    // Con animaciones reducidas, el cambio de cara es inmediato.
    if (reduce) rotate.jump(flipped ? 180 : 0);
    else rotate.set(flipped ? 180 : 0);
  }, [flipped, rotate, reduce]);
  useMotionValueEvent(rotate, "change", (r) => setShowBack(r > 90));

  const face =
    "absolute inset-0 overflow-hidden rounded-2xl bg-ink-raised shadow-lg shadow-black/40";

  return (
    <div className="group relative aspect-[3/4.4]">
      <motion.div className="absolute inset-0" style={{ transform }}>
        {!showBack ? (
          <Link
            to="/character/$id"
            params={{ id: item.character.id }}
            className={cn(
              face,
              "outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
              main
                ? "ring-2 ring-[var(--accent)]"
                : "ring-1 ring-white/10 hover:ring-[var(--accent)]/60",
            )}
          >
            {item.character.imageUrl ? (
              <img
                src={item.character.imageUrl}
                alt=""
                loading="lazy"
                draggable={false}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <span className="font-display grid size-full place-items-center text-5xl text-paper-muted/40">
                {item.character.name.slice(0, 1)}
              </span>
            )}
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/85 to-transparent p-3 pt-12">
              <span
                className={cn(
                  "block text-[0.7rem] font-bold",
                  main ? "text-[var(--accent)]" : "text-paper-muted",
                )}
              >
                {CHARACTER_ROLE_LABEL[item.role]}
              </span>
              <span className="line-clamp-2 text-sm leading-tight font-bold">
                {item.character.name}
              </span>
              {actor && (
                <span className="mt-1 block truncate text-[0.7rem] text-paper/70">
                  Voz: {actor.name}
                </span>
              )}
            </span>
          </Link>
        ) : (
          actor && (
            // Dorso: se contra-gira para leerse al derecho. Es solo visual; el enlace es el círculo.
            <div className={cn(face, "ring-2 ring-[var(--accent)] [transform:rotateY(180deg)]")}>
              {actor.imageUrl ? (
                <img
                  src={actor.imageUrl}
                  alt=""
                  draggable={false}
                  className="size-full object-cover"
                />
              ) : (
                <span className="font-display grid size-full place-items-center text-5xl text-paper-muted/40">
                  {actor.name.slice(0, 1)}
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/85 to-transparent p-3 pt-12">
                <span className="block text-[0.7rem] font-bold text-[var(--accent)]">
                  Voz en {languageLabel(actor.language).toLowerCase()}
                </span>
                <span className="line-clamp-2 text-sm leading-tight font-bold">{actor.name}</span>
              </span>
            </div>
          )
        )}
      </motion.div>

      {actor && (
        <Tooltip label={`Ver a ${actor.name}`}>
          <Link
            to="/staff/$id"
            params={{ id: actor.id }}
            aria-label={`Actor de voz: ${actor.name}`}
            onMouseEnter={() => setPeek(true)}
            onMouseLeave={() => setPeek(false)}
            onFocus={() => setPeek(true)}
            onBlur={() => setPeek(false)}
            className="absolute top-2.5 right-2.5 z-10 block rounded-full outline-none ring-2 ring-ink transition-transform hover:scale-110 hover:ring-[var(--accent)] focus-visible:scale-110 focus-visible:ring-[var(--accent)]"
          >
            {actor.imageUrl ? (
              <img src={actor.imageUrl} alt="" className="size-10 rounded-full object-cover" />
            ) : (
              <span className="font-display grid size-10 place-items-center rounded-full bg-ink text-sm">
                {actor.name.slice(0, 1)}
              </span>
            )}
          </Link>
        </Tooltip>
      )}
    </div>
  );
}
