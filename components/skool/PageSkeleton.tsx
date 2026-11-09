/** Neutral skeleton used by route-level loading.tsx files. */
export default function PageSkeleton() {
  return (
    <div className="min-h-screen bg-ink">
      <div className="h-16 border-b border-white/[0.06] bg-ink" />
      <div className="mx-auto w-full max-w-[1085px] px-3 py-8">
        <div className="h-8 w-56 animate-pulse rounded-md bg-surface-3" />
        <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-surface" />

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-[12px] border border-white/[0.06] bg-surface">
              <div className="aspect-[16/9] animate-pulse bg-surface-3" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 animate-pulse rounded bg-surface-3" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-surface-3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
