import { useCallback, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { today } from "@/state/session";

export type Lift = { date: string; kg: number; reps: number; sets: number };
export type LiftBook = Record<string, Lift[]>;
const KEY = "f7-lifts";

/** One book for every screen, so a set ticked in the workout also lights the body at home. */
let book: LiftBook = {};
let read = false;
const watchers = new Set<() => void>();
const tell = () => watchers.forEach((f) => f());
function watch(f: () => void) {
  watchers.add(f);
  if (!read) {
    read = true;
    AsyncStorage.getItem(KEY).then((v) => { if (v) { book = { ...(JSON.parse(v) as LiftBook), ...book }; tell(); } }).catch(() => {});
  }
  return () => { watchers.delete(f); };
}
function save(next: LiftBook) {
  book = next;
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  tell();
}

/** What you lifted, exercise by exercise, kept on this phone: one line a day, the best one wins. */
export function useLifts() {
  const now = useSyncExternalStore(watch, () => book, () => book);
  const addSet = useCallback((id: string, kg: number, reps: number) => {
    const t = today();
    const old = book[id] ?? [];
    const line = old.find((x) => x.date === t);
    const next: Lift = line ? { date: t, sets: line.sets + 1, ...(kg > line.kg || (kg === line.kg && reps > line.reps) ? { kg, reps } : { kg: line.kg, reps: line.reps }) } : { date: t, kg, reps, sets: 1 };
    save({ ...book, [id]: [...old.filter((x) => x.date !== t), next].slice(-40) });
  }, []);
  /** Today's number of sets, set directly (tapping the circles). Starts from last time's weight. */
  const setSets = useCallback((id: string, sets: number, reps: number) => {
    const t = today();
    const old = book[id] ?? [];
    const line = old.find((x) => x.date === t);
    const rest = old.filter((x) => x.date !== t);
    const last = rest.at(-1);
    save({ ...book, [id]: sets > 0 ? [...rest, { date: t, kg: line?.kg ?? last?.kg ?? 0, reps: line?.reps ?? last?.reps ?? reps, sets }].slice(-40) : rest });
  }, []);
  return { book: now, addSet, setSets };
}
