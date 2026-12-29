"use client";

import { useOptimistic, useState } from "react";

export type ActionResult = { ok: boolean; error?: string };

/**
 * Buttons that answer straight away. The screen changes on the tap, the save
 * runs behind it, and if the server says no the old state comes back with the
 * reason. Returns the ids changed so far and what each was changed to.
 */
export function useInstant<T>() {
  const [changed, mark] = useOptimistic<Record<string, T>, { id: string; to: T }>({}, (s, c) => ({ ...s, [c.id]: c.to }));
  const [error, setError] = useState<string | null>(null);
  /** call inside a form action or a transition */
  const run = async (id: string, to: T, save: () => Promise<ActionResult>) => {
    setError(null);
    mark({ id, to });
    const r = await save().catch((): ActionResult => ({ ok: false }));
    if (!r.ok) setError(r.error ?? "Couldn't save. Check the internet and try again.");
  };
  return { changed, error, run };
}
