import { LoaderCircle, LogOut } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { cancelSignIn, signInWithAniList, signOut, useSession } from "@/library/session";
import { MENU_CONTENT, MENU_ITEM } from "@/ui/menu";
import { Tooltip } from "@/ui/Tooltip";

/** Cuenta en la base del raíl: avatar con menú, o el botón para conectar AniList. */
export function AccountButton() {
  const session = useSession();

  if (session.status === "signed-in") {
    const { viewer } = session;
    return (
      <DropdownMenu.Root>
        <Tooltip label={session.demo ? "Modo demo" : `${viewer.name} en AniList`} side="right">
          <DropdownMenu.Trigger className="rounded-full p-0.5 ring-2 ring-ink-line transition hover:ring-sakura focus-visible:ring-sakura">
            {viewer.avatarUrl ? (
              <img
                src={viewer.avatarUrl}
                alt={viewer.name}
                className="size-10 rounded-full object-cover"
              />
            ) : (
              <span className="font-display grid size-10 place-items-center rounded-full bg-ink-raised text-sm">
                {viewer.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </DropdownMenu.Trigger>
        </Tooltip>
        <DropdownMenu.Portal>
          <DropdownMenu.Content side="right" align="end" sideOffset={12} className={MENU_CONTENT}>
            <p className="px-2.5 pt-1 pb-2 text-xs text-paper-muted">
              Conectado como <span className="font-bold text-paper">{viewer.name}</span>
            </p>
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => void signOut()}>
              <LogOut className="size-4" aria-hidden />
              Cerrar sesión
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  if (session.status === "signing-in") {
    return (
      <Tooltip label="Esperando a AniList. Pulsa para cancelar." side="right">
        <button
          type="button"
          onClick={cancelSignIn}
          className="grid size-11 place-items-center rounded-full border-2 border-dashed border-sakura text-sakura"
        >
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
        </button>
      </Tooltip>
    );
  }

  return (
    <Tooltip label="Conectar con AniList" side="right">
      <button
        type="button"
        disabled={session.status === "restoring"}
        onClick={() => void signInWithAniList()}
        className="font-display grid size-11 place-items-center rounded-full border-2 border-dashed border-paper-muted text-lg text-paper-muted transition hover:border-sakura hover:text-sakura disabled:opacity-40"
      >
        ＋
      </button>
    </Tooltip>
  );
}
