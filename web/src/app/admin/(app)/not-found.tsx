import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <h1 className="font-display text-2xl font-bold">Not found</h1>
      <p className="mt-2 text-muted">It may have been deleted, or the link is wrong.</p>
      <Link href="/admin" className="btn-green mt-5 min-h-[44px] px-6">Back to Today</Link>
    </div>
  );
}
