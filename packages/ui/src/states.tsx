export function EmptyState({
  title,
  description
}: {
  title: string;
  description: string;
}) {
  return (
    <div
      role="status"
      className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center"
    >
      <p className="text-sm font-medium text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message
}: {
  title?: string;
  message: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-rose-200 bg-rose-50 px-5 py-4 text-rose-900"
    >
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-sm">{message}</p>
    </div>
  );
}

export function LoadingSkeleton({ label = "Loading..." }: { label?: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="space-y-3">
      <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
      <div className="h-24 w-full animate-pulse rounded-lg bg-slate-200" />
      <div className="h-24 w-full animate-pulse rounded-lg bg-slate-200" />
    </div>
  );
}
