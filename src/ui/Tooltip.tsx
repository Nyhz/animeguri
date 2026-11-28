import { Tooltip as RadixTooltip } from "radix-ui";
import { type ReactNode, useRef, useState } from "react";

interface TooltipProps {
  /** Texto del bocadillo. */
  label: ReactNode;
  /** Atajo de teclado que se muestra como tecla dentro del bocadillo. */
  shortcut?: string | undefined;
  side?: "top" | "right" | "bottom" | "left";
  /** Sin tooltip (p. ej. cuando el nombre ya se ve al lado). */
  disabled?: boolean;
  /** Solo si el texto del elemento no cabe (recortado con `truncate` o `line-clamp`). */
  whenTruncated?: boolean;
  children: ReactNode;
}

/**
 * Tooltip propio con forma de bocadillo de manga: borde de tinta, cola y el atajo dentro.
 * Usa Radix para la accesibilidad (se abre con foco y con hover, y se cierra con Escape).
 */
export function Tooltip({
  label,
  shortcut,
  side = "top",
  disabled,
  whenTruncated,
  children,
}: TooltipProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  if (disabled) return children;
  // Con `whenTruncated`, se mide al ir a abrirse: si el texto cabe, no se abre. (El tipo del ref
  // es el de Radix; en la práctica es el elemento hijo, sea cual sea.)
  const controlled = whenTruncated
    ? {
        open,
        onOpenChange: (next: boolean) => {
          const el = trigger.current;
          setOpen(
            next &&
              el !== null &&
              (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight),
          );
        },
      }
    : {};
  return (
    <RadixTooltip.Root {...controlled}>
      <RadixTooltip.Trigger asChild ref={trigger}>
        {children}
      </RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          sideOffset={10}
          collisionPadding={12}
          className="z-[60] flex items-center gap-2 rounded-2xl border-2 border-paper bg-paper px-3 py-1.5 text-[0.8rem] font-bold text-ink shadow-[3px_3px_0_0_var(--color-ink-deep)] select-none"
        >
          {label}
          {shortcut && (
            <kbd className="rounded-md bg-ink px-1.5 py-0.5 font-sans text-[0.7rem] text-paper uppercase">
              {shortcut}
            </kbd>
          )}
          <RadixTooltip.Arrow width={14} height={8} className="fill-paper" />
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}

export const TooltipProvider = RadixTooltip.Provider;
