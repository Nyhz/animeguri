import { graphql } from "@/graphql/generated";
import type {
  CharacterRefFieldsFragment,
  StaffRefFieldsFragment,
} from "@/graphql/generated/graphql";
import type { CharacterRoleType, PersonRef, VoiceActor } from "./types";

export const CharacterRefFields = graphql(`
  fragment CharacterRefFields on Character {
    id
    name {
      userPreferred
      native
    }
    image {
      large
    }
  }
`);

export const StaffRefFields = graphql(`
  fragment StaffRefFields on Staff {
    id
    name {
      userPreferred
      native
    }
    image {
      large
    }
    languageV2
  }
`);

/** AniList usa una imagen genérica ("NO IMAGE") cuando no tiene foto: la tratamos como ausente. */
export function realImage(url: string | null | undefined): string | null {
  if (!url || /\/default\.(jpg|png)$/i.test(url)) return null;
  return url;
}

export function toCharacterRef(c: CharacterRefFieldsFragment): PersonRef {
  return {
    id: c.id,
    name: c.name?.userPreferred ?? `#${c.id}`,
    nativeName: c.name?.native ?? null,
    imageUrl: realImage(c.image?.large),
  };
}

export function toStaffRef(s: StaffRefFieldsFragment): PersonRef {
  return {
    id: s.id,
    name: s.name?.userPreferred ?? `#${s.id}`,
    nativeName: s.name?.native ?? null,
    imageUrl: realImage(s.image?.large),
  };
}

export function toVoiceActor(s: StaffRefFieldsFragment): VoiceActor {
  return { ...toStaffRef(s), language: s.languageV2 ?? "Unknown" };
}

export function toCharacterRole(role: string | null | undefined): CharacterRoleType {
  return role === "MAIN" || role === "BACKGROUND" ? role : "SUPPORTING";
}

/** Quita nulos de las listas de AniList (`[T | null] | null`). */
export function compact<T>(list: ReadonlyArray<T | null | undefined> | null | undefined): T[] {
  return (list ?? []).filter((x): x is T => x != null);
}
