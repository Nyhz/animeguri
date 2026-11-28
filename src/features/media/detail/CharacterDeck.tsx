import { Link } from "@tanstack/react-router";
import { motion, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { CHARACTER_ROLE_LABEL, languageLabel } from "@/catalog/labels";
import type { CharacterInMedia, VoiceActor } from "@/catalog/types";
import { cn } from "@/lib/cn";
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
 * Carta que gira para enseñar al actor. Solo se pinta la cara visible (se cambia al pasar los
 * 90°): no depende de `backface-visibility`, que WebKit no respeta bien.
 */
function FlipCard({ item, actor }: { item: CharacterInMedia; actor: VoiceActor | undefined }) {
  const [hovered, setHovered] = useState(false);
  const [actorFocused, setActorFocused] = useState(false);
  const flipped = Boolean(actor) && (hovered || actorFocused);
  const rotate = useSpring(0, { stiffness: 260, damping: 24 });
  const [showBack, setShowBack] = useState(false);
  const transform = useTransform(rotate, (r) => `perspective(1000px) rotateY(${r}deg)`);
  const main = item.role === "MAIN";

  useEffect(() => {
    rotate.set(flipped ? 180 : 0);
  }, [flipped, rotate]);
  useMotionValueEvent(rotate, "change", (r) => setShowBack(r > 90));

  const face =
    "absolute inset-0 overflow-hidden rounded-2xl bg-ink-raised shadow-lg shadow-black/40 outline-none";

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: el giro con ratón es solo visual; con teclado gira al enfocar al actor
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative aspect-[3/4.4]"
    >
      <motion.div className="absolute inset-0" style={{ transform }}>
        {!showBack ? (
          <Link
            to="/character/$id"
            params={{ id: item.character.id }}
            className={cn(face, main ? "ring-2 ring-[var(--accent)]" : "ring-1 ring-white/10")}
          >
            {item.character.imageUrl ? (
              <img
                src={item.character.imageUrl}
                alt=""
                loading="lazy"
                draggable={false}
                className="size-full object-cover"
              />
            ) : (
              <span className="font-display grid size-full place-items-center text-5xl text-paper-muted/40">
                {item.character.name.slice(0, 1)}
              </span>
            )}
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-3 pt-10">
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
            </span>
            {actor?.imageUrl && (
              <img
                src={actor.imageUrl}
                alt=""
                className="absolute top-2.5 right-2.5 size-9 rounded-full object-cover ring-2 ring-ink"
              />
            )}
          </Link>
        ) : (
          actor && (
            // La cara trasera se contra-gira para leerse al derecho.
            <div className="absolute inset-0 [transform:rotateY(180deg)]">
              <Link
                to="/staff/$id"
                params={{ id: actor.id }}
                onFocus={() => setActorFocused(true)}
                onBlur={() => setActorFocused(false)}
                className={cn(face, "ring-2 ring-[var(--accent)]")}
              >
                {actor.imageUrl ? (
                  <img
                    src={actor.imageUrl}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="font-display grid size-full place-items-center text-5xl text-paper-muted/40">
                    {actor.name.slice(0, 1)}
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-3 pt-10">
                  <span className="block text-[0.7rem] font-bold text-[var(--accent)]">
                    Voz en {languageLabel(actor.language).toLowerCase()}
                  </span>
                  <span className="line-clamp-2 text-sm leading-tight font-bold">{actor.name}</span>
                </span>
              </Link>
            </div>
          )
        )}
      </motion.div>
      {/* Con teclado: el actor es accesible aunque la carta no esté girada. */}
      {actor && !showBack && (
        <Link
          to="/staff/$id"
          params={{ id: actor.id }}
          onFocus={() => setActorFocused(true)}
          onBlur={() => setActorFocused(false)}
          className="sr-only focus:not-sr-only"
        >
          {actor.name}
        </Link>
      )}
    </div>
  );
}
