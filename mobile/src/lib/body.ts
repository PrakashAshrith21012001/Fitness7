import { exerciseById, workoutFor, type Exercise, type MuscleGroup } from "@f7/content";
import type { LiftBook } from "@/lib/lifts";

/** The six parts of the body figure that light up. */
export type Area = "chest" | "back" | "shoulders" | "arms" | "core" | "legs";
export const AREAS: Area[] = ["chest", "back", "shoulders", "arms", "core", "legs"];
export const AREA_LABEL: Record<Area, string> = { chest: "Chest", back: "Back", shoulders: "Shoulders", arms: "Arms", core: "Core", legs: "Legs" };
export type Lit = Partial<Record<Area, number>>;

const OF: Record<MuscleGroup, Area> = {
  chest: "chest", shoulders: "shoulders", biceps: "arms", triceps: "arms", forearms: "arms", abs: "core", obliques: "core",
  "upper-back": "back", lats: "back", "lower-back": "back", glutes: "legs", quads: "legs", hamstrings: "legs", calves: "legs",
};
export const areaOf = (m: MuscleGroup): Area => OF[m];
const BEHIND: MuscleGroup[] = ["upper-back", "lats", "lower-back", "triceps", "glutes", "hamstrings", "calves"];
/** true when the muscles being worked are seen from behind, so the figure turns round */
export const fromBehind = (m: MuscleGroup[]) => !!m.length && BEHIND.includes(m[0]);
export const setsIn = (e: Exercise) => Number(/^(\d+)\s*×/.exec(e.volume)?.[1] ?? 1);

/** Four sets light an area fully; the first set already shows. */
const FULL = 4;
const glow = (sets: number) => (sets <= 0 ? 0 : Math.min(1, 0.45 + (0.55 * sets) / FULL));

/** Sets done per area on a day. The first muscle of an exercise counts whole, the helpers half. */
export function setsByArea(book: LiftBook, date: string): Record<Area, number> {
  const out = { chest: 0, back: 0, shoulders: 0, arms: 0, core: 0, legs: 0 };
  for (const [id, lines] of Object.entries(book)) {
    const line = lines.find((l) => l.date === date);
    const e = line && exerciseById(id)?.exercise;
    if (!line || !e) continue;
    const main = OF[e.muscles[0]];
    out[main] += line.sets;
    for (const a of new Set(e.muscles.slice(1).map(areaOf))) if (a !== main) out[a] += line.sets / 2;
  }
  return out;
}

/** What is lit on a day: the sets you ticked, plus every class you attended. */
export function litOn(book: LiftBook, date: string, classIds: string[]): Lit {
  const sets = setsByArea(book, date);
  const out: Lit = {};
  for (const a of AREAS) if (sets[a]) out[a] = glow(sets[a]);
  for (const id of classIds) for (const m of workoutFor(id, new Date(date + "T12:00:00").getDay()).muscles) out[OF[m]] = 1;
  return out;
}

export const litFrom = (muscles: MuscleGroup[], amount = 1): Lit => Object.fromEntries(muscles.map((m) => [OF[m], amount]));

/* ---------------- push, pull, legs ---------------- */

export type Split = { id: string; label: string; ids: string[]; back?: boolean; zoom: "top" | "bottom" | "all" };
export const SPLITS: Split[] = [
  { id: "push", label: "Push", ids: ["bench", "ohp", "pushup", "db-tricep-ext"], zoom: "top" },
  { id: "pull", label: "Pull", ids: ["bb-row", "lat-pulldown", "face-pull", "bb-curl"], back: true, zoom: "top" },
  { id: "legs", label: "Legs", ids: ["goblet-squat", "rdl", "leg-ext", "calf-raise"], zoom: "bottom" },
  { id: "core", label: "Core", ids: ["plank", "mountain", "russian-twist"], zoom: "top" },
  { id: "full", label: "Full body", ids: ["back-squat", "bench", "bb-row", "ohp", "plank", "hammer-curl"], zoom: "all" },
];
