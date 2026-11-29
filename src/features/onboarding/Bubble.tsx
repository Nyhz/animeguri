import { motion } from "motion/react";
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { placeBubble, type Rect, type Side } from "./logic";

/**
 * Sigue la posición en pantalla del primer elemento que casa con `selector`. Se mide en cada
 * fotograma (es una sola lectura) porque el objetivo se mueve sin cambiar de tamaño: el raíl se
 * pliega, la página hace scroll, la ventana cambia… y `ResizeObserver` no ve los desplazamientos.
 */
export function useTrackedRect(selector: string | null): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    if (!selector) {
      setRect(null);
      return;
    }
    let frame = 0;
    let last = "";
    const tick = () => {
      const el = document.querySelector(selector);
      const r = el?.getBoundingClientRect();
      const next = r && r.width > 0 && r.height > 0 ? r : null;
      const key = next
        ? `${Math.round(next.x)},${Math.round(next.y)},${Math.round(next.width)},${Math.round(next.height)}`
        : "";
      if (key !== last) {
        last = key;
        setRect(next ? { x: next.x, y: next.y, width: next.width, height: next.height } : null);
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [selector]);
  return rect;
}

function useViewport() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useLayoutEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return size;
}

const ARROW: Record<Side, string> = {
  top: "top-full -translate-y-1/2 -translate-x-1/2",
  bottom: "bottom-full translate-y-1/2 -translate-x-1/2",
  left: "left-full -translate-x-1/2 -translate-y-1/2",
  right: "right-full translate-x-1/2 -translate-y-1/2",
};

/**
 * Bocadillo de manga (como los tooltips, pero más grande) colocado junto a `target`, con la cola
 * apuntándole. Cambia de lado si no cabe y se mantiene dentro de la ventana.
 */
export function Bubble({
  target,
  side,
  className,
  children,
  ...rest
}: {
  target: Rect;
  side: Side;
  className?: string;
  children: ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "className">) {
  const ref = useRef<HTMLDivElement>(null);
  const viewport = useViewport();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ width: el.offsetWidth, height: el.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const place = size ? placeBubble(target, size, side, viewport) : null;
  // Solo se desliza al cambiar de sitio, no desde la esquina la primera vez que se coloca.
  const placed = useRef(false);
  const glide = placed.current;
  placed.current = place !== null;
  const vertical = place?.side === "top" || place?.side === "bottom";
  const arrowStyle: CSSProperties = place
    ? vertical
      ? { left: place.arrow }
      : { top: place.arrow }
    : {};

  return (
    <div
      ref={ref}
      className="fixed top-0 left-0"
      style={{
        transform: place ? `translate(${place.x}px, ${place.y}px)` : undefined,
        visibility: place ? "visible" : "hidden",
        transition: glide ? "transform 260ms cubic-bezier(0.2, 0.9, 0.3, 1)" : undefined,
      }}
      {...rest}
    >
      <motion.div
        key={place?.side}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 520, damping: 26 }}
        className={cn(
          "relative w-max max-w-[min(20rem,calc(100vw-2rem))] rounded-2xl border-2 border-paper bg-paper text-ink shadow-[4px_4px_0_0_var(--color-ink-deep)]",
          className,
        )}
        style={{
          transformOrigin: place ? `${OPPOSITE_ORIGIN[place.side]}` : "center",
        }}
      >
        {place && (
          <span
            aria-hidden
            className={cn("absolute size-3.5 rotate-45 rounded-[3px] bg-paper", ARROW[place.side])}
            style={arrowStyle}
          />
        )}
        <div className="relative">{children}</div>
      </motion.div>
    </div>
  );
}

const OPPOSITE_ORIGIN: Record<Side, string> = {
  top: "bottom center",
  bottom: "top center",
  left: "center right",
  right: "center left",
};
