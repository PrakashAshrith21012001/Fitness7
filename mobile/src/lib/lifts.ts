import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { today } from "@/state/session";

export type Lift = { date: string; kg: number; reps: number; sets: number };
type Book = Record<string, Lift[]>;
const KEY = "f7-lifts";

/** What you lifted, exercise by exercise, kept on this phone: one line a day, the best one wins. */
export function useLifts() {
  const [book, setBook] = useState<Book>({});
  useEffect(() => { AsyncStorage.getItem(KEY).then((v) => { if (v) setBook(JSON.parse(v) as Book); }).catch(() => {}); }, []);
  const addSet = useCallback((id: string, kg: number, reps: number) => {
    setBook((b) => {
      const t = today();
      const old = b[id] ?? [];
      const now = old.find((x) => x.date === t);
      const line: Lift = now ? { date: t, sets: now.sets + 1, ...(kg > now.kg || (kg === now.kg && reps > now.reps) ? { kg, reps } : { kg: now.kg, reps: now.reps }) } : { date: t, kg, reps, sets: 1 };
      const next = { ...b, [id]: [...old.filter((x) => x.date !== t), line].slice(-40) };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  return { book, addSet };
}
