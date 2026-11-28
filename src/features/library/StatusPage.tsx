import { useParams } from "@tanstack/react-router";
import { isListStatus, STATUS_LABEL } from "@/domain/status";

export function StatusPage() {
  const { status } = useParams({ from: "/list/$status" });
  if (!isListStatus(status)) {
    return <p className="p-10 text-paper-muted">Esta lista no existe.</p>;
  }

  return (
    <div className="px-10 pt-12">
      <h1 className="text-4xl font-bold tracking-tight">{STATUS_LABEL[status]}</h1>
      <div className="mt-10 max-w-prose rounded-lg border border-dashed border-ink-line p-8">
        <p className="font-medium">Conecta tu cuenta de AniList para ver esta lista.</p>
        <p className="mt-1 text-sm text-paper-muted">
          El inicio de sesión llega en la fase 2. Mientras, puedes explorar la temporada actual.
        </p>
      </div>
    </div>
  );
}
