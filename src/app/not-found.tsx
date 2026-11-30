import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          We could not find that page. Return to the planner to check GTA
          showing forecasts and team bookings.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Back to Showing Day Planner
        </Link>
      </section>
    </main>
  );
}
