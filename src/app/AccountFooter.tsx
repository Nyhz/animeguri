import { ChevronUp, LoaderCircle, LogOut } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { cancelSignIn, signInWithAniList, signOut, useSession } from "@/library/session";
import { MENU_CONTENT, MENU_ITEM } from "@/ui/menu";

/** Pie de la barra lateral: conectar la cuenta o el usuario con sesión. */
export function AccountFooter() {
  const session = useSession();

  if (session.status === "signed-in") {
    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="flex w-full items-center gap-3 px-6 py-4 text-left text-sm hover:bg-ink-raised">
          {session.viewer.avatarUrl ? (
            <img
              src={session.viewer.avatarUrl}
              alt=""
              className="size-7 rounded-full bg-ink-line object-cover"
            />
          ) : (
            <span className="grid size-7 place-items-center rounded-full bg-ink-line text-xs font-bold">
              {session.viewer.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{session.viewer.name}</span>
            <span className="block text-xs text-paper-muted">
              {session.demo ? "Modo demo" : "AniList"}
            </span>
          </span>
          <ChevronUp className="size-4 text-paper-muted" aria-hidden />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content side="top" align="start" sideOffset={4} className={MENU_CONTENT}>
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
      <div className="flex items-center gap-2 px-6 py-4 text-xs text-paper-muted">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Esperando a AniList…
        <button type="button" onClick={cancelSignIn} className="ml-auto underline hover:text-paper">
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 py-4">
      <button
        type="button"
        disabled={session.status === "restoring"}
        onClick={() => void signInWithAniList()}
        className="w-full rounded-md bg-paper px-3 py-2 text-sm font-medium text-ink hover:bg-white disabled:opacity-50"
      >
        Conectar con AniList
      </button>
    </div>
  );
}
