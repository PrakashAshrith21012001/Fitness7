/** Every food must come up when you type its name or any of its other names.   node shared/scripts/run-ts.js shared/scripts/findable.test.ts */
import { FOODS } from "../foods";
import { searchFood } from "../food-search";
let n = 0; const miss: string[] = [];
for (const f of FOODS) for (const q of new Set([f.name, ...f.aliases])) {
  n++;
  const hits = searchFood(q, { limit: 12 } as never).hits as { food?: { id: string } }[];
  if (!hits.some((h) => h.food?.id === f.id)) miss.push(`${q} → ${f.id} (got ${hits.slice(0, 3).map((h) => h.food?.id ?? "plate").join(", ")})`);
}
console.log(`findable: ${n - miss.length}/${n}`);
miss.slice(0, 60).forEach((m) => console.log("  ✗ " + m));
if (miss.length) process.exitCode = 1;
