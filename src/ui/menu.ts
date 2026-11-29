import { useRef } from "react";

/** Clases compartidas por los menús de Radix (desplegables y contextuales). */
export const MENU_CONTENT =
  "z-50 min-w-56 rounded-2xl border border-ink-line bg-ink-raised/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-md";
export const MENU_ITEM =
  "flex cursor-default items-center gap-3 rounded-xl px-2.5 py-2 text-sm outline-none select-none data-[disabled]:opacity-40 data-[highlighted]:bg-ink-line";
export const MENU_SEPARATOR = "my-1 h-px bg-ink-line";

/**
 * Al cerrar un desplegable, Radix devuelve el foco a su botón. Si se abrió con el ratón, WebKit
 * pinta ese foco como si fuera de teclado (`:focus-visible`) y la tarjeta se queda con el anillo
 * hasta el siguiente clic. Con el ratón no se devuelve el foco; con el teclado, sí.
 */
export function useMenuFocusReturn() {
  const byPointer = useRef(false);
  return {
    trigger: {
      onPointerDown: () => {
        byPointer.current = true;
      },
      onKeyDown: () => {
        byPointer.current = false;
      },
    },
    content: {
      onCloseAutoFocus: (event: Event) => {
        if (byPointer.current) event.preventDefault();
      },
    },
  };
}
