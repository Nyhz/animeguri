import { useEffect, useState } from "react";

/*
 * El raíl se puede desplegar para ver los nombres o contraer a solo los sellos (como en Numo).
 * Con la ventana estrecha se contrae solo, para dejar sitio al contenido. Se puede abrir igualmente
 * "de visita", pero eso no cambia la preferencia guardada: al volver a ensanchar la ventana, el
 * raíl queda como estaba.
 */

const MENU_KEY = "animeguri:menu";
const NARROW = "(max-width: 1239px)";

/** Curva de la animación del raíl (ancho y nombres). */
export const MENU_EASE = "cubic-bezier(.2,.8,.2,1)";

export function useMenu(): [open: boolean, toggle: () => void] {
  const [open, setOpen] = useState(() => localStorage.getItem(MENU_KEY) !== "closed");
  const [narrow, setNarrow] = useState(() => matchMedia(NARROW).matches);
  const [peek, setPeek] = useState(false);

  useEffect(() => {
    const mq = matchMedia(NARROW);
    const onChange = () => {
      setNarrow(mq.matches);
      setPeek(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const toggle = () => {
    if (narrow) {
      setPeek((p) => !p);
      return;
    }
    localStorage.setItem(MENU_KEY, open ? "closed" : "open");
    setOpen(!open);
  };

  return [narrow ? peek : open, toggle];
}
