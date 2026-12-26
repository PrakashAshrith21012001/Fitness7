"use client";

/** One page failing must not take the whole admin down. */
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <h1 className="font-display text-2xl font-bold">This page didn&apos;t load</h1>
      <p className="mt-2 text-muted">The database took too long to answer or refused. Nothing you saved is lost.</p>
      <button type="button" onClick={reset} className="btn-green mt-5 min-h-[44px] px-6">Try again</button>
    </div>
  );
}
