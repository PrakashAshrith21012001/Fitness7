/** The shape of the page while its numbers are on the way, so nothing jumps when they land. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="f7-skel">
      <i className="h-3 w-20" />
      <i className="mt-3 h-8 w-52" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((k) => <i key={k} className="h-[104px] rounded-xl" />)}
      </div>
      <div className="mt-5 rounded-2xl border border-line bg-surface p-5">
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <div key={k} className="flex items-center gap-4 py-3">
            <i className="size-11 shrink-0 rounded-full" />
            <div className="flex-1"><i className="h-3.5 w-2/5" /><i className="mt-2 h-3 w-3/5" /></div>
            <i className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
