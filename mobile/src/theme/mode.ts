import type { ThemeId } from "@f7/content";

/** Which theme is showing, for the palettes that are read outside React (tracker and store). Set by ThemeProvider before anything below it renders. */
let mode: ThemeId = "light";
export const setMode = (t: ThemeId) => { mode = t; };
export const isDark = () => mode === "dark";

/** One set of names, two sets of colours: every read answers for the theme on screen. */
export function twoTone<T extends Record<string, string>>(light: T, dark: Partial<Record<keyof T, string>>): { readonly [K in keyof T]: string } {
  const out = {} as { [K in keyof T]: string };
  for (const k of Object.keys(light) as (keyof T)[]) Object.defineProperty(out, k, { enumerable: true, get: () => (mode === "dark" ? dark[k] ?? light[k] : light[k]) });
  return out;
}
