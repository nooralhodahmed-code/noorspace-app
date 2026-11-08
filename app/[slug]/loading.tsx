export default function CommunityLoading() {
  return (
    <div className="mx-auto w-full max-w-[1085px] px-4 py-6 md:px-0">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[770px_273px] lg:gap-[42px]">
        <div className="min-w-0">
          {/* composer */}
          <div className="flex items-center gap-3 rounded-[10px] bg-surface-2 px-4 py-4">
            <div className="h-[25px] w-[25px] animate-pulse rounded-full bg-white/10" />
            <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
          </div>

          {/* category pills */}
          <div className="mt-3 flex gap-2">
            {[46, 140, 160, 80].map((width) => (
              <div key={width} className="h-[34px] animate-pulse rounded-full bg-white/[0.07]" style={{ width }} />
            ))}
          </div>

          {/* posts */}
          <div className="mt-4 space-y-4">
            {[0, 1, 2].map((index) => (
              <div key={index} className="rounded-lg border border-white/[0.07] bg-surface p-5">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 animate-pulse rounded-full bg-white/10" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
                    <div className="h-3 w-24 animate-pulse rounded bg-white/[0.07]" />
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-white/10" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-white/[0.07]" />
                  <div className="h-3.5 w-4/5 animate-pulse rounded bg-white/[0.07]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="rounded-lg border border-white/[0.07] bg-surface p-5">
            <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
            <div className="mt-4 space-y-2">
              <div className="h-3.5 w-full animate-pulse rounded bg-white/[0.07]" />
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/[0.07]" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
