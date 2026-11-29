import { ExternalLink, LoaderCircle, LogOut, Plus } from "lucide-react";
import { motion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { requestSignOut } from "@/library/actions";
import { cancelSignIn, signInWithAniList, useSession } from "@/library/session";
import { openInBrowser } from "@/platform/desktop";
import { MENU_CONTENT, MENU_ITEM, useMenuFocusReturn } from "@/ui/menu";
import { Tooltip } from "@/ui/Tooltip";
import { Label } from "./SpineRail";

/** Cuenta en la base del raíl: avatar con menú, o el botón para conectar AniList. */
export function AccountButton({ open = false }: { open?: boolean }) {
  const session = useSession();
  const focus = useMenuFocusReturn();

  if (session.status === "signed-in") {
    const { viewer } = session;
    return (
      <DropdownMenu.Root>
        <Tooltip
          label={session.demo ? "Modo demo" : `${viewer.name} en AniList`}
          side="right"
          disabled={open}
        >
          <DropdownMenu.Trigger
            {...focus.trigger}
            className="group flex w-full items-center rounded-xl text-left outline-none transition-colors hover:bg-ink-raised focus-visible:ring-2 focus-visible:ring-sakura"
          >
            <span className="grid w-[4.5rem] shrink-0 place-items-center py-1.5">
              {viewer.avatarUrl ? (
                <img
                  src={viewer.avatarUrl}
                  alt={viewer.name}
                  className="size-10 rounded-full object-cover ring-2 ring-ink-line transition group-hover:ring-sakura"
                />
              ) : (
                <span className="font-display grid size-10 place-items-center rounded-full bg-ink-raised text-sm ring-2 ring-ink-line">
                  {viewer.name.slice(0, 1).toUpperCase()}
                </span>
              )}
            </span>
            <Label open={open}>
              <span className="block truncate text-sm font-bold">{viewer.name}</span>
              <span className="block text-xs text-paper-muted">
                {session.demo ? "Modo demo" : "AniList"}
              </span>
            </Label>
          </DropdownMenu.Trigger>
        </Tooltip>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            {...focus.content}
            side="right"
            align="end"
            sideOffset={12}
            className={MENU_CONTENT}
          >
            <p className="px-2.5 pt-1 pb-2 text-xs text-paper-muted">
              Conectado como <span className="font-bold text-paper">{viewer.name}</span>
            </p>
            {!session.demo && (
              <DropdownMenu.Item
                className={MENU_ITEM}
                onSelect={() =>
                  void openInBrowser(`https://anilist.co/user/${encodeURIComponent(viewer.name)}`)
                }
              >
                <ExternalLink className="size-4" aria-hidden />
                Ver perfil en AniList
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Item className={MENU_ITEM} onSelect={requestSignOut}>
              <LogOut className="size-4" aria-hidden />
              Cerrar sesión
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  // Sin sesión: la misma fila que el resto del raíl (avatar vacío + nombre al desplegar).
  const signingIn = session.status === "signing-in";
  const label = signingIn ? "Esperando a AniList. Pulsa para cancelar." : "Conectar con AniList";
  return (
    <Tooltip label={label} side="right" disabled={open}>
      <button
        type="button"
        disabled={session.status === "restoring"}
        onClick={signingIn ? cancelSignIn : () => void signInWithAniList()}
        aria-label={label}
        className="group flex w-full items-center rounded-xl text-left outline-none transition-colors hover:bg-ink-raised focus-visible:ring-2 focus-visible:ring-sakura disabled:opacity-40"
      >
        <span className="grid w-[4.5rem] shrink-0 place-items-center py-1.5">
          <motion.span
            whileHover={signingIn ? undefined : { rotate: 90 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className={
              signingIn
                ? "grid size-10 place-items-center rounded-full border-2 border-dashed border-sakura text-sakura"
                : "grid size-10 place-items-center rounded-full border-2 border-dashed border-paper-muted text-paper-muted transition-colors group-hover:border-sakura group-hover:text-sakura"
            }
          >
            {signingIn ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden />
            ) : (
              <Plus className="size-5" strokeWidth={2.5} aria-hidden />
            )}
          </motion.span>
        </span>
        <Label open={open}>
          <span className="block truncate text-sm font-bold">
            {signingIn ? "Esperando a AniList…" : "Conectar con AniList"}
          </span>
          <span className="block text-xs text-paper-muted">
            {signingIn ? "Pulsa para cancelar" : "Para guardar tu lista"}
          </span>
        </Label>
      </button>
    </Tooltip>
  );
}
