import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TA } from "./ta";

export type Lang = "en" | "ta";
const KEY = "f7-lang";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });

/**
 * English or Tamil. The shared text pieces (headings, rows, buttons, tabs) look
 * their words up here, so a screen is translated by adding a line to ta.ts.
 * Anything not in the list yet stays in English.
 */
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>("en");
  useEffect(() => { AsyncStorage.getItem(KEY).then((v) => { if (v === "ta") set("ta"); }).catch(() => {}); }, []);
  const value = useMemo(() => ({ lang, setLang: (l: Lang) => { set(l); AsyncStorage.setItem(KEY, l).catch(() => {}); } }), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);

/** Returns a lookup: known words in the chosen language, everything else untouched. */
export function useTr() {
  const { lang } = useContext(Ctx);
  return <T,>(v: T): T => (lang === "ta" && typeof v === "string" ? ((TA[v.replace(/\n/g, " ")] ?? v) as T) : v);
}
