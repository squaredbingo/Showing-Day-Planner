"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <h1 className="text-lg font-bold text-rose-900">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-rose-800">
          We ran into an unexpected problem loading the Showing Day Planner.
          Please try again.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-4 min-h-[44px] rounded-xl bg-rose-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
