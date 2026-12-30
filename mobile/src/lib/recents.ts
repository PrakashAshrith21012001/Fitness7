import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** The last few searches that led somewhere, newest first, kept on this phone. */
export function useRecents(name: "food" | "store") {
  const key = `f7-recent-${name}`;
  const [list, setList] = useState<string[]>([]);
  useEffect(() => { AsyncStorage.getItem(key).then((v) => { if (v) setList(JSON.parse(v) as string[]); }).catch(() => {}); }, [key]);
  const keep = useCallback((q: string) => {
    const now = q.trim();
    if (now.length < 2) return;
    setList((l) => {
      const next = [now, ...l.filter((x) => x.toLowerCase() !== now.toLowerCase())].slice(0, 6);
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, [key]);
  const clear = useCallback(() => { setList([]); AsyncStorage.removeItem(key).catch(() => {}); }, [key]);
  return { list, keep, clear };
}
