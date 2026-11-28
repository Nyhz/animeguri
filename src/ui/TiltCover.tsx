import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { useReduceMotion } from "@/app/motion";
import { cn } from "@/lib/cn";

interface TiltCoverProps {
  children: ReactNode;
  className?: string;
  layoutId?: string | undefined;
  style?: React.CSSProperties;
  /** Grados máximos de inclinación. */
  max?: number;
}

/**
 * Portada que se inclina en 3D siguiendo el puntero, con un reflejo de luz encima.
 * Con `prefers-reduced-motion` Motion desactiva la animación (MotionConfig en main.tsx).
 */
export function TiltCover({
  children,
  className,
  layoutId,
  style,
  max: maxProp = 9,
}: TiltCoverProps) {
  const max = useReduceMotion() ? 0 : maxProp;
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 300, damping: 24 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const glareX = useTransform(px, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(py, [0, 1], ["0%", "100%"]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.28), transparent 55%)`;

  function onMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - rect.left) / rect.width);
    py.set((event.clientY - rect.top) / rect.height);
  }

  function onLeave() {
    px.set(0.5);
    py.set(0.5);
  }

  return (
    <div className="[perspective:900px]" onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div
        layoutId={layoutId}
        className={cn("relative transform-gpu overflow-hidden", className)}
        style={{ ...style, rotateX, rotateY }}
      >
        {children}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: glare }}
        />
      </motion.div>
    </div>
  );
}
