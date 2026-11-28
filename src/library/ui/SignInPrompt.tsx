import { LoaderCircle } from "lucide-react";
import { cancelSignIn, signInWithAniList, useSession } from "@/library/session";
import { isDesktop } from "@/platform/desktop";

/** Llamada a conectar la cuenta, con el estado del login en curso. */
export function SignInPrompt({ reason }: { reason: string }) {
  const session = useSession();
  const signingIn = session.status === "signing-in";
  const error = session.status === "signed-out" ? session.error : undefined;

  return (
    <div className="max-w-prose rounded-lg border border-dashed border-ink-line p-8">
      <p className="font-medium">{reason}</p>
      {!isDesktop ? (
        <p className="mt-1 text-sm text-paper-muted">
          El inicio de sesión funciona en la app de escritorio (`pnpm app`). Para probar la lista en
          el navegador, usa `pnpm demo`.
        </p>
      ) : signingIn ? (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <LoaderCircle className="size-4 animate-spin text-paper-muted" aria-hidden />
          Autoriza Animeguri en la pestaña de AniList que se ha abierto en tu navegador.
          <button
            type="button"
            onClick={cancelSignIn}
            className="text-paper-muted underline hover:text-paper"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm text-paper-muted">
            Se abrirá AniList en tu navegador para que autorices Animeguri. Tu lista se queda en tu
            cuenta de AniList.
          </p>
          <button
            type="button"
            onClick={() => void signInWithAniList()}
            className="mt-4 rounded-md bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-white"
          >
            Conectar con AniList
          </button>
        </>
      )}
      {error && <p className="mt-3 text-sm text-status-dropped">{error}</p>}
    </div>
  );
}
