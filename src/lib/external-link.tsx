import { isTauri } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import type { AnchorHTMLAttributes, MouseEvent } from "react";

/** Enlace externo: en la app de escritorio se abre en el navegador del sistema. */
export function ExternalLink({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (!href || event.defaultPrevented || !isTauri()) return;
    event.preventDefault();
    void openUrl(href);
  }
  return <a href={href} target="_blank" rel="noreferrer" onClick={handleClick} {...props} />;
}
