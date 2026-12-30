/** Any way people write it (+91…, 0…, dashes, spaces) becomes "98765 43210", also while it is still being typed. */
export function tidyPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  const plus = raw.trim().startsWith("+");
  if (plus && d.length <= 2 && "91".startsWith(d)) return `+${d}`; // still typing the country code
  if (d.startsWith("91") && (plus || d.length > 11 || (d.length === 11 && /[6-9]/.test(d[2])))) d = d.slice(2);
  else if (d.startsWith("0")) d = d.replace(/^0+/, "");
  d = d.slice(0, 10);
  return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
}
export const phoneOk = (v: string) => /^[6-9]\d{4} \d{5}$/.test(tidyPhone(v));
/** What is wrong with a number, in words, or "" when nothing is (yet). */
export function phoneProblem(v: string, left = false) {
  const n = v.replace(/\D/g, "").length;
  if (!n || v.startsWith("+") || phoneOk(v)) return "";
  if (/^[0-5]/.test(v)) return "Indian mobile numbers start with 6, 7, 8 or 9.";
  return left ? `${10 - n} more digit${n === 9 ? "" : "s"} needed.` : "";
}
