const GENDER_LABEL: Record<string, string> = {
  Female: "Mujer",
  Male: "Hombre",
  "Non-binary": "No binario",
};

export function genderLabel(gender: string | null): string | null {
  if (!gender) return null;
  return GENDER_LABEL[gender] ?? gender;
}

const OCCUPATION_LABEL: Record<string, string> = {
  "Voice Actor": "Actor de voz",
  "Voice Actress": "Actriz de voz",
  Director: "Director",
  "Animation Director": "Director de animación",
  Animator: "Animador",
  "Character Designer": "Diseñador de personajes",
  Composer: "Compositor",
  Musician: "Músico",
  Singer: "Cantante",
  Mangaka: "Mangaka",
  Writer: "Guionista",
  Screenwriter: "Guionista",
  "Light Novel Author": "Autor de novelas ligeras",
  Illustrator: "Ilustrador",
  Producer: "Productor",
  Actor: "Actor",
  Actress: "Actriz",
  "Sound Director": "Director de sonido",
  "Storyboard Artist": "Storyboard",
};

export function occupationLabel(occupation: string): string {
  return OCCUPATION_LABEL[occupation] ?? occupation;
}
