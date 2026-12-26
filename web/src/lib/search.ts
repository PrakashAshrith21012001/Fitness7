/** Turning what someone types in a search box into something safe to send to the database. */

/** Characters that mean something in a Supabase filter are dropped, so "D\'Souza (PT)" can't break the search. */
export const likeText = (q: string) => q.trim().replace(/[%_,()*\\"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);

/** "+91 98765 43210", "098765-43210" and "98765 43210" all find 919876543210. Fewer than 3 digits isn't a phone search. */
export function phoneDigits(q: string): string | null {
  let d = /[a-z]/i.test(q) ? "" : q.replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  else if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.length >= 3 ? d : null;
}
