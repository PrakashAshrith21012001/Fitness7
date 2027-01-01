/** Recipe checks: every line reads well, every dish is in the food table, servings are sensible, search finds them. */
import { FOOD_BY_ID } from "../foods";
import { fibrePer100 } from "../tracker";
import { RECIPES, RECIPE_CATEGORIES, RECIPE_FILTERS, recipeDiet, recipeNutrition, recipesIn, searchRecipes } from "../recipes";

const bad: string[] = [];
const ids = new Set<string>();
const names = new Set<string>();
for (const r of RECIPES) {
  const no = (m: string) => bad.push(`${r.id}: ${m}`);
  const f = FOOD_BY_ID[r.foodId];
  if (ids.has(r.id)) no("id used twice");
  if (names.has(r.name.toLowerCase())) no(`name used twice (${r.name})`);
  ids.add(r.id);
  names.add(r.name.toLowerCase());
  if (!f) { no(`no food ${r.foodId}`); continue; }
  if (!(r.minutes >= 3 && r.minutes <= 150)) no(`minutes ${r.minutes}`);
  if (!(r.serves >= 1 && r.serves <= 20)) no(`serves ${r.serves}`);
  if (!(r.servingG >= 5 && r.servingG <= 450)) no(`serving ${r.servingG} g`);
  if (r.ingredients.length < 2) no("too few ingredients");
  if (!r.steps.length || r.steps.join(" ").length < 18) no("method too short");
  if (/[|]/.test([...r.ingredients, ...r.steps].join(""))) no("stray separator");
  const k = recipeNutrition(r, fibrePer100)!.perServing.kcal;
  if (k < 2 || k > 750) no(`${k} Cal a serving`);
  if (f.veg !== (recipeDiet(r) === "veg") && !(recipeDiet(r) === "egg" && !f.veg)) no(`recipe is ${recipeDiet(r)}, food veg=${f.veg}`);
  const text = r.steps.join(" ");
  if (/rajma|kidney/i.test(r.name) && !/boil/i.test(text + r.ingredients.join(" "))) no("rajma must be boiled");
  if (!searchRecipes(r.name).slice(0, 5).includes(r)) no(`not found by its name "${r.name}"`);
}
const find: [string, string][] = [["vatha kulambu", "vatha-kuzhambu"], ["biriyani", "chicken-biryani"], ["chiken curry", "chicken-curry"], ["meen kulambu", "meen-kuzhambu"], ["murungai", "moringa-soup"], ["paneer", "paneer-tikka"], ["whey", "protein-oats"], ["horse gram", "kollu-rasam"]];
for (const [q, id] of find) if (!searchRecipes(q).some((r) => r.id === id)) bad.push(`search "${q}" misses ${id}`);
for (const c of RECIPE_CATEGORIES) console.log(`${c.label}: ${recipesIn(c.id).length}`);
for (const f of RECIPE_FILTERS) console.log(`  filter ${f.label}: ${RECIPES.filter(f.test).length}`);
console.log(`recipes ${RECIPES.length} · problems ${bad.length}`);
for (const b of bad) console.log("  ✗ " + b);
if (bad.length) process.exit(1);
