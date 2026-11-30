export default function Loading() {
  return (
    <div className="min-h-screen">
      <div className="bg-slate-900 py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="h-7 w-56 animate-pulse rounded-lg bg-slate-700" />
          <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded-lg bg-slate-800" />
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-11 animate-pulse rounded-xl bg-slate-200"
                />
              ))}
            </div>
            <div className="h-44 animate-pulse rounded-2xl bg-slate-300" />
            <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
          </div>
        </div>
      </main>
    </div>
  );
}
