import { Tooltip as RadixTooltip } from "radix-ui";
import type { ReactNode } from "react";

interface TooltipProps {
  /** Texto del bocadillo. */
  label: ReactNode;
  /** Atajo de teclado que se muestra como tecla dentro del bocadillo. */
  shortcut?: string | undefined;
  side?: "top" | "right" | "bottom" | "left";
  /** Sin tooltip (p. ej. cuando el nombre ya se ve al lado). */
  disabled?: boolean;
  children: ReactNode;
}

/**
 * Tooltip propio con forma de bocadillo de manga: borde de tinta, cola y el atajo dentro.
 * Usa Radix para la accesibilidad (se abre con foco y con hover, y se cierra con Escape).
 */
export function Tooltip({ label, shortcut, side = "top", disabled, children }: TooltipProps) {
  if (disabled) return children;
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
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
