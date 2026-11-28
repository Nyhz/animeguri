interface ErrorStateProps {
  title: string;
  error: Error;
  onRetry?: () => void;
}

export function ErrorState({ title, error, onRetry }: ErrorStateProps) {
  return (
    <div className="max-w-prose rounded-lg border border-ink-line p-6">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-paper-muted">{error.message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-md bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-white"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}

interface LoadMoreProps {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
}

export function LoadMore({ hasMore, loading, onLoadMore }: LoadMoreProps) {
  if (!hasMore) return null;
  return (
    <div className="mt-8 flex justify-center">
      <button
        type="button"
        disabled={loading}
        onClick={onLoadMore}
        className="rounded-md border border-ink-line px-5 py-2 text-sm font-medium hover:border-paper-muted disabled:opacity-60"
      >
        {loading ? "Cargando…" : "Cargar más"}
      </button>
    </div>
  );
}
