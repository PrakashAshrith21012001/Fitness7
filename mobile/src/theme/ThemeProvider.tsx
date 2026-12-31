import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode, useRef } from "react";
import { Appearance } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ThemeId } from "@f7/content";
import { useWipe } from "./wipe";
import { setMode, twoTone } from "./mode";

/**
 * Design v5 — soft and light. An off-white page with a mist of colour at the
 * top, white cards with big round corners, near-black ink, Urbanist, and one
 * orange action per screen. Green means done. Dark is the same idea at night.
 * (The old names are kept: "black" is the page, "white" is the ink.)
 */

export type AppColors = {
  /** page canvas */
  black: string;
  /** deeper band the canvas fades into (hero tops, tab bar) */
  navyDeep: string;
  /** raised card — translucent white on navy */
  surface: string;
  /** second-level surface: chips, inputs, inactive controls */
  surface2: string;
  line: string;
  /** primary text */
  white: string;
  muted: string;
  /** accent text/icons — cult green */
  lime: string;
  /** primary filled button (white pill with pink text in cult; kept as "green" token name for old screens) */
  green: string;
  limeDeep: string;
  limeSoft: string;
  accentBorder: string;
  danger: string;
  onAccent: string;
  /** cult pink — the one loud action, prices on sale, EXPLORE PLANS */
  pink: string;
  pinkSoft: string;
  /** cult green — completed, confirmed, savings, muscle map */
  success: string;
  successSoft: string;
  /** streak / deal gold */
  gold: string;
  goldSoft: string;
};

const PALETTE: Record<ThemeId, AppColors> = {
  light: {
    black: "#f1f3f5",
    navyDeep: "#e3eeea",
    surface: "#ffffff",
    surface2: "#e9edf0",
    line: "#e4e8ec",
    white: "#212121",
    muted: "#626970",
    lime: "#0b7a53",
    green: "#ff8127",
    limeDeep: "#0a6646",
    limeSoft: "rgba(25,185,127,0.13)",
    accentBorder: "rgba(25,185,127,0.4)",
    danger: "#c62f39",
    onAccent: "#212121",
    pink: "#b84408",
    pinkSoft: "rgba(255,129,39,0.16)",
    success: "#0b7a53",
    successSoft: "rgba(25,185,127,0.15)",
    gold: "#8f5b00",
    goldSoft: "rgba(255,200,60,0.28)",
  },
  dark: {
    black: "#131516",
    navyDeep: "#16241e",
    surface: "#1e2122",
    surface2: "#2a2e30",
    line: "#2e3335",
    white: "#f6f7f7",
    muted: "#a7aeb2",
    lime: "#6ff0b0",
    green: "#ff8127",
    limeDeep: "#35d79d",
    limeSoft: "rgba(111,240,176,0.13)",
    accentBorder: "rgba(111,240,176,0.35)",
    danger: "#ff7a7f",
    onAccent: "#212121",
    pink: "#ff9a52",
    pinkSoft: "rgba(255,129,39,0.2)",
    success: "#4fe0a3",
    successSoft: "rgba(79,224,163,0.16)",
    gold: "#ffc04d",
    goldSoft: "rgba(255,192,77,0.18)",
  },
};

/** The Store's names for the same colours. */
export const store = twoTone(
  { bg: "#ffffff", bg2: "#f1f3f5", ink: "#212121", muted: "#626970", line: "#e4e8ec", pink: "#b84408", pinkSoft: "#ffeedd", green: "#0b7a53", greenSoft: "#e2f6ed", gold: "#ffc04d", goldSoft: "#fff3c4", whatsapp: "#25d366" },
  { bg: "#1e2122", bg2: "#131516", ink: "#f6f7f7", muted: "#a7aeb2", line: "#2e3335", pink: "#ff9a52", pinkSoft: "#3a271a", green: "#4fe0a3", greenSoft: "#1b3329", goldSoft: "#3a3118" },
);

function fromBand(t: ThemeId): AppColors {
  return PALETTE[t];
}

type Ctx = { theme: ThemeId; colors: AppColors; setTheme: (t: ThemeId | "system") => void; pref: ThemeId | "system" };
const ThemeCtx = createContext<Ctx | null>(null);
const KEY = "f7-look"; // a new name, so everyone meets the new look in light first

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPref] = useState<ThemeId | "system">("light");
  const [system, setSystem] = useState<ThemeId>(Appearance.getColorScheme() === "light" ? "light" : "dark");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSystem(Appearance.getColorScheme() === "light" ? "light" : "dark");
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v === "light" || v === "dark" || v === "system") setPref(v); })
      .catch(() => {})
      .finally(() => setLoaded(true));
    const sub = Appearance.addChangeListener(({ colorScheme }) => setSystem(colorScheme === "light" ? "light" : "dark"));
    return () => sub.remove();
  }, []);

  const theme: ThemeId = pref === "system" ? system : pref;
  setMode(theme);
  const wipe = useWipe();
  const run = useRef(wipe.run);
  run.current = wipe.run;
  const setTheme = useCallback((t: ThemeId | "system") => {
    AsyncStorage.setItem(KEY, t).catch(() => {});
    const next = t === "system" ? system : t;
    if (next === theme) setPref(t);
    else run.current(() => setPref(t), PALETTE[next].black);
  }, [system, theme]);

  const value = useMemo(() => ({ theme, colors: fromBand(theme), setTheme, pref }), [theme, setTheme, pref]);
  return <ThemeCtx.Provider value={value}>{loaded ? children : null}{wipe.overlay}</ThemeCtx.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error("useTheme outside ThemeProvider");
  return ctx;
}

export function useColors(): AppColors {
  return useTheme().colors;
}

/** Anything sitting on a photograph: white ink and glass fills, whatever the app's theme is. */
const PHOTO: AppColors = { ...PALETTE.dark, black: "#17191a", surface: "rgba(255,255,255,0.18)", surface2: "rgba(255,255,255,0.22)", line: "rgba(255,255,255,0.3)", white: "#ffffff", muted: "rgba(255,255,255,0.88)" };
export function OnPhoto({ children }: { children: ReactNode }) {
  const t = useTheme();
  const value = useMemo(() => ({ ...t, theme: "dark" as ThemeId, colors: PHOTO }), [t]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
