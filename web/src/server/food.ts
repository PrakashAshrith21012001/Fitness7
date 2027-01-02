import "server-only";
import { matchFood, macrosFor, warmFoodSearch, type MealSlot, type FoodSource } from "@f7/content";

/**
 * Shared plumbing for /api/food/parse and /api/food/photo:
 * one tool-use call to Claude, then a sanitiser that refuses to pass on
 * numbers that don't add up.
 */

export type FoodItem = {
  name: string;
  foodId?: string;
  grams: number;
  portionLabel: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  confidence: number;
  source: FoodSource;
  needsConfirm: boolean;
  estimate?: boolean;
  /** where it sits in the photo, 0–1 from the left and the top */
  at?: { x: number; y: number };
};

export type ModelItem = {
  name: string;
  grams: number;
  portionLabel: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  confidence: number;
  needsConfirm: boolean;
  x?: number;
  y?: number;
};

export type ToolResult<T> = { input: T; inputTokens: number; outputTokens: number };

type ContentBlock = { type: "text"; text: string } | { type: "image"; source: { type: "base64"; media_type: "image/jpeg"; data: string } };

/** Whether the gym's Claude key is set on the server. The key itself never leaves it. */
export const claudeReady = () => !!process.env.ANTHROPIC_API_KEY?.trim();

/** A Claude key made for the whole organisation must say which workspace pays. The ID (wrkspc_…) is not a secret. */
function workspace(): Record<string, string> {
  const id = process.env.ANTHROPIC_WORKSPACE_ID?.trim();
  return id && /^wrkspc_\w+$/.test(id) ? { "anthropic-workspace-id": id } : {};
}

/** Strict tools take the shape but not the limits; `sanitise()` enforces those. */
function shapeOnly(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(shapeOnly);
  if (!v || typeof v !== "object") return v;
  return Object.fromEntries(Object.entries(v).filter(([k]) => !["minimum", "maximum", "minLength", "maxLength", "maxItems"].includes(k)).map(([k, x]) => [k, shapeOnly(x)]));
}

const OFF = "The food reader isn't switched on yet. Type the meal and it still counts.";
const TROUBLE = "The food reader had a problem. Try again, or type the meal.";

/**
 * One call to Claude that must come back through `tool`. Current models don't
 * accept a forced tool or a temperature, so the tool is strict and the prompt
 * asks for it. Since 5.6 a strict answer can still come back unusable
 * (schema_enforcement_failed, or no call at all); then we ask once more without
 * strict. sanitise() checks every value either way.
 */
export async function callTool<T>(opts: {
  model: string;
  system: string;
  content: ContentBlock[];
  tool: { name: string; description: string; input_schema: unknown };
  maxTokens: number;
  timeoutMs?: number;
}): Promise<ToolResult<T> | { error: string; status: number }> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return { error: OFF, status: 503 };
  const until = Date.now() + (opts.timeoutMs ?? 30_000);
  let inputTokens = 0;
  let outputTokens = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    const left = until - Date.now();
    if (left < 4_000) break;
    let res: Response;
    try {
      res = await fetch(`${process.env.ANTHROPIC_BASE_URL ?? "https://api.anthropic.com"}/v1/messages`, {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json", ...workspace() },
        body: JSON.stringify({
          model: opts.model,
          max_tokens: opts.maxTokens + 3_000, // thinking counts towards the limit
          system: `${opts.system}\n\nAlways answer by calling the ${opts.tool.name} tool exactly once.`,
          tools: [{ ...opts.tool, input_schema: shapeOnly(opts.tool.input_schema), ...(attempt ? {} : { strict: true }) }],
          tool_choice: { type: "auto" },
          // the 4.x models don't know effort; reading a plate needs little of it
          ...(/-4(-|$)/.test(opts.model) ? {} : { output_config: { effort: "low" } }),
          messages: [{ role: "user", content: opts.content }],
        }),
        signal: AbortSignal.timeout(left),
      });
    } catch (e) {
      console.error("food: upstream fetch failed", e);
      return { error: "Couldn't reach the food reader. Check your connection and try again.", status: 502 };
    }
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("food: upstream", res.status, text.slice(0, 300));
      if (res.status === 401 || res.status === 403) return { error: OFF, status: 503 }; // key wrong or switched off
      if (/credit balance/i.test(text)) return { error: OFF, status: 503 };
      if (/workspace/i.test(text)) {
        console.error("food: this key covers the whole organisation. Set ANTHROPIC_WORKSPACE_ID (wrkspc_…), or use a key made inside one workspace.");
        return { error: OFF, status: 503 };
      }
      if ((res.status === 529 || res.status >= 500) && attempt === 0) continue;
      return { error: res.status === 429 || res.status === 529 ? "The food reader is busy. Try again in a minute." : TROUBLE, status: 502 };
    }
    const json = (await res.json()) as {
      stop_reason?: string;
      content?: { type: string; name?: string; input?: unknown }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    inputTokens += json.usage?.input_tokens ?? 0;
    outputTokens += json.usage?.output_tokens ?? 0;
    const block = json.content?.find((c) => c.type === "tool_use" && c.name === opts.tool.name);
    if (block?.input && json.stop_reason === "tool_use") return { input: block.input as T, inputTokens, outputTokens };
    console.error("food: no usable answer", json.stop_reason);
    if (json.stop_reason === "refusal") break;
  }
  return { error: "Couldn't read that one. Try a clearer photo, or type the meal.", status: 502 };
}

const num = (v: unknown, min: number, max: number, dflt = 0) => {
  const n = typeof v === "number" && Number.isFinite(v) ? v : Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.min(max, Math.max(min, n));
};

/**
 * Never trust the model blindly:
 *  - drop empty / impossible items
 *  - if kcal disagrees with the macros by >35 %, recompute from the macros and lower confidence
 *  - if the name matches our table well (≥0.9), swap in the table's numbers for those grams
 *  - photo confidence is capped at 0.85; anything <0.75 needs confirmation
 */
export function sanitise(items: unknown, source: "model" | "photo"): FoodItem[] {
  if (!Array.isArray(items)) return [];
  const out: FoodItem[] = [];
  for (const raw of items.slice(0, 12)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Partial<ModelItem>;
    const name = String(r.name ?? "").trim().slice(0, 60);
    const grams = Math.round(num(r.grams, 1, 2000));
    if (!name || grams <= 0) continue;
    let kcal = Math.round(num(r.kcal, 0, 3000));
    let proteinG = Math.round(num(r.proteinG, 0, 300) * 10) / 10;
    let carbsG = Math.round(num(r.carbsG, 0, 500) * 10) / 10;
    let fatG = Math.round(num(r.fatG, 0, 300) * 10) / 10;
    let confidence = num(r.confidence, 0, 1, 0.5);
    let foodId: string | undefined;
    let estimate: boolean | undefined;
    let src: FoodSource = source;

    warmFoodSearch(); // typing slips are matched by the search index
    const m = matchFood(name);
    if (m && m.kind === "food" && m.food && m.score >= 0.9) {
      const mac = macrosFor(m.food, grams);
      kcal = mac.kcal;
      proteinG = mac.proteinG;
      carbsG = mac.carbsG;
      fatG = mac.fatG;
      foodId = m.food.id;
      estimate = !!m.food.estimate;
      src = source === "photo" ? "photo" : "table"; // photo keeps its origin (the portion is still a guess)
    } else {
      const fromMacros = proteinG * 4 + carbsG * 4 + fatG * 9;
      if (kcal > 0 && Math.abs(fromMacros - kcal) > 0.35 * kcal) {
        kcal = Math.round(fromMacros);
        confidence = Math.max(0, confidence - 0.1);
      } else if (kcal === 0 && fromMacros > 0) {
        kcal = Math.round(fromMacros);
      }
    }
    if (source === "photo") confidence = Math.min(confidence, 0.85);
    confidence = Math.round(confidence * 100) / 100;
    out.push({
      name,
      foodId,
      grams,
      portionLabel: String(r.portionLabel ?? `${grams} g`).slice(0, 40),
      kcal,
      proteinG,
      carbsG,
      fatG,
      confidence,
      source: src,
      needsConfirm: !!r.needsConfirm || confidence < 0.75,
      estimate,
      ...(typeof r.x === "number" && typeof r.y === "number" ? { at: { x: num(r.x, 0.04, 0.96), y: num(r.y, 0.04, 0.96) } } : {}),
    });
  }
  return out;
}

export function slotFrom(v: unknown, fallback: MealSlot): MealSlot {
  return v === "breakfast" || v === "lunch" || v === "snacks" || v === "dinner" ? v : fallback;
}

export const HANDOFF_NOTE = "That's one for a coach, not an app — message us on WhatsApp and a Fitness 7 coach will talk it through with you.";
