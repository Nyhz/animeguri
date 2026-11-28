import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";
import { CHARACTER_ROLE_LABEL, languageLabel } from "@/catalog/labels";
import type { CharacterInMedia, VoiceActor } from "@/catalog/types";
import { cn } from "@/lib/cn";
import { LanguagePicker } from "../CharacterGrid";
import { availableLanguages, voiceLanguage } from "../voice-language";

/**
 * Personajes como cartas: delante el personaje, detrás su actor de voz. La carta se gira al pasar
 * el ratón (o al llegar con el teclado al actor). Los principales van primero y más grandes.
 */
export function CharacterDeck({ items }: { items: CharacterInMedia[] }) {
  const preferred = voiceLanguage.use();
  const languages = availableLanguages(items);
  const language = languages.includes(preferred) ? preferred : (languages[0] ?? preferred);

  return (
    <div>
      {languages.length > 1 && (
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

function FlipCard({ item, actor }: { item: CharacterInMedia; actor: VoiceActor | undefined }) {
  const [hovered, setHovered] = useState(false);
  const [actorFocused, setActorFocused] = useState(false);
  const flipped = Boolean(actor) && (hovered || actorFocused);
  const main = item.role === "MAIN";

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: el giro con ratón es solo visual; con teclado gira al enfocar al actor
    <div
      className="[perspective:1000px]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <motion.div
        className="relative aspect-[3/4.4] [transform-style:preserve-3d]"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
      >
        {/* Cara: personaje. */}
        <Link
          to="/character/$id"
          params={{ id: item.character.id }}
          className={cn(
            "absolute inset-0 overflow-hidden rounded-2xl bg-ink-raised shadow-lg shadow-black/40 [backface-visibility:hidden]",
            main ? "ring-2 ring-[var(--accent)]" : "ring-1 ring-white/10",
            flipped && "pointer-events-none",
          )}
          tabIndex={0}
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

        {/* Dorso: actor de voz. */}
        {actor && (
          <Link
            to="/staff/$id"
            params={{ id: actor.id }}
            onFocus={() => setActorFocused(true)}
            onBlur={() => setActorFocused(false)}
            className={cn(
              "absolute inset-0 overflow-hidden rounded-2xl bg-ink-raised shadow-lg shadow-black/40 ring-2 ring-[var(--accent)] [backface-visibility:hidden] [transform:rotateY(180deg)]",
              !flipped && "pointer-events-none",
            )}
          >
            <img
              src={actor.imageUrl ?? undefined}
              alt=""
              loading="lazy"
              draggable={false}
              className="size-full object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-3 pt-10">
              <span className="block text-[0.7rem] font-bold text-[var(--accent)]">
                Voz en {languageLabel(actor.language).toLowerCase()}
              </span>
              <span className="line-clamp-2 text-sm leading-tight font-bold">{actor.name}</span>
            </span>
          </Link>
        )}
      </motion.div>
    </div>
  );
}
