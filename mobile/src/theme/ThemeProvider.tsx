import { createContext, useContext, type ReactNode } from "react";

/**
 * Design v6 — glass over a landscape. Every page sits on a soft, blurred
 * picture of the hills (components/Backdrop); cards are frosted glass, headlines
 * are thin with one strong word, and the main action is a white pill. Amber
 * means over the goal, orange only ever means a trained muscle. There is one
 * look, so nothing has to be drawn twice.
 * (The old names are kept: "black" is the ink on white, "white" is the ink on glass.)
 */

export type AppColors = {
  /** ink on a white pill */
  black: string;
  /** a page: clear, so the backdrop shows */
  page: string;
  /** sheets and bars that content slides under */
  solid: string;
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

const LOOK: AppColors = {
  black: "#12343e",
  navyDeep: "rgba(12,34,41,0.94)",
  page: "transparent",
  solid: "#173a44",
  surface: "rgba(255,255,255,0.13)",
  surface2: "rgba(255,255,255,0.15)",
  line: "rgba(255,255,255,0.17)",
  white: "#ffffff",
  muted: "rgba(255,255,255,0.82)",
  lime: "#c4ec9a",
  green: "#ffffff",
  limeDeep: "#a5d977",
  limeSoft: "rgba(150,190,96,0.3)",
  accentBorder: "rgba(196,236,154,0.45)",
  danger: "#ffb0a8",
  onAccent: "#15414e",
  pink: "#ffcf9a",
  pinkSoft: "rgba(244,178,106,0.24)",
  success: "#b5f0c0",
  successSoft: "rgba(120,214,140,0.24)",
  gold: "#ffd98a",
  goldSoft: "rgba(255,200,90,0.22)",
};

/** The Store's names for the same colours. */
export const store = { bg: "rgba(255,255,255,0.13)", bg2: "rgba(255,255,255,0.12)", solid: LOOK.solid, on: LOOK.onAccent, ink: "#ffffff", muted: LOOK.muted, line: LOOK.line, pink: "#ffcf9a", pinkSoft: "rgba(244,178,106,0.24)", green: "#b5f0c0", greenSoft: "rgba(120,214,140,0.22)", gold: "#ffd98a", goldSoft: "rgba(255,200,90,0.2)", whatsapp: "#25d366" } as const;

type Ctx = { colors: AppColors };
const ThemeCtx = createContext<Ctx>({ colors: LOOK });

export function useTheme() {
  return useContext(ThemeCtx);
}

export function useColors(): AppColors {
  return useTheme().colors;
}

/** Anything sitting straight on a photograph: slightly stronger glass, so words stay readable on any picture. */
const PHOTO: Ctx = { colors: { ...LOOK, surface: "rgba(255,255,255,0.18)", surface2: "rgba(255,255,255,0.22)", line: "rgba(255,255,255,0.3)", muted: "rgba(255,255,255,0.88)" } };
export function OnPhoto({ children }: { children: ReactNode }) {
  return <ThemeCtx.Provider value={PHOTO}>{children}</ThemeCtx.Provider>;
}
