import type { Member } from "@/state/session";
import type { FoodEntry } from "@/state/food";
import { saveTextFile } from "./saveFile";

const cell = (v: string | number | undefined) => {
  let s = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@]/.test(s)) s = `'${s}`; // a spreadsheet must read it as words, never as a formula
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Everything this phone knows about the member, in one sheet Excel or Google Sheets opens. */
export function memberCsv(m: Member, food: FoodEntry[]) {
  const rows: (string | number | undefined)[][] = [["Type", "Date", "What", "Amount", "Calories", "Protein g", "Carbs g", "Fat g"]];
  for (const d of [...m.checkins].sort()) rows.push(["Visit", d, "Checked in"]);
  for (const w of m.weights) rows.push(["Weight", w.date, "Body weight", `${w.kg} kg`]);
  for (const f of [...food].sort((a, b) => a.date.localeCompare(b.date))) rows.push(["Food", f.date, f.name, f.portionLabel ?? `${f.grams} g`, f.kcal, f.proteinG, f.carbsG, f.fatG]);
  return "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
export const exportMember = (m: Member, food: FoodEntry[], day: string) => saveTextFile(`fitness7-my-data-${day}.csv`, memberCsv(m, food));
