const VERTICAL_TITLE_MAX = 10;

/**
 * Título nativo para mostrar en vertical (tategaki) como elemento gráfico, o `null` si no conviene:
 * con espacios queda partido y uno largo ocupa toda la altura de la cabecera.
 */
export function verticalTitle(title: string | null): string | null {
  if (!title || /\s/.test(title.trim())) return null;
  return [...title].length <= VERTICAL_TITLE_MAX ? title : null;
}
