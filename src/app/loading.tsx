export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      <div className="space-y-2">
        <div className="h-3 w-28 animate-pulse rounded bg-surface-2" />
        <div className="h-7 w-72 animate-pulse rounded bg-surface-2" />
        <div className="h-3 w-96 max-w-full animate-pulse rounded bg-surface-2" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card h-24 animate-pulse" />
        ))}
      </div>
      <div className="card h-80 animate-pulse" />
      <span className="sr-only">Loading MP Ground Intelligence…</span>
    </div>
  );
}
