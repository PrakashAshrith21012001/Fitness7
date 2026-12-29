import "server-only";

/**
 * Remembers answers that rarely change (treks, notices, the poster, which
 * accounts are staff), so most page views don't ask the database for them.
 * Saving in the admin forgets the old answer at once; the time limit only
 * matters for changes made straight in Supabase. Kept on globalThis because
 * pages and API routes are bundled apart but run in the same process.
 */
type Entry = { at: number; value: Promise<unknown> };
const store = ((globalThis as { __f7memo?: Map<string, Entry> }).__f7memo ??= new Map<string, Entry>());

export function memo<T>(key: string, seconds: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < seconds * 1000) return hit.value as Promise<T>;
  const value = load();
  const entry = { at: Date.now(), value };
  store.set(key, entry);
  // a failed load must not be remembered
  value.catch(() => { if (store.get(key) === entry) store.delete(key); });
  return value;
}

export function forget(...prefixes: string[]) {
  for (const k of store.keys()) if (prefixes.some((p) => k.startsWith(p))) store.delete(k);
}
