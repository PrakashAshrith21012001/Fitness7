import { colors, radius as base, spacing } from "@f7/content";
import { Platform } from "react-native";

/** Rounder than the website: 24 on every card. */
export const radius = { ...base, lg: 24 } as const;
export { colors, spacing };

export const font = {
  /**
   * Anton is loaded as a web font on the site; on device we lean on the
   * platform's heaviest condensed face so the app ships with no font files
   * and no flash of unstyled text.
   */
  // Sentence-case, semibold, tight — the reference apps' headline voice.
  display: Platform.select({
    ios: "System",
    android: "sans-serif-medium",
    default: "system-ui",
  }),
  displayWeight: "600" as "400" | "600" | "900",
};

export const type = {
  hero: { fontSize: 38, lineHeight: 42, letterSpacing: -0.8 },
  h1: { fontSize: 30, lineHeight: 35, letterSpacing: -0.5 },
  h2: { fontSize: 23, lineHeight: 28, letterSpacing: -0.3 },
  title: { fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  body: { fontSize: 15.5, lineHeight: 22 },
  small: { fontSize: 14, lineHeight: 19 },
  micro: { fontSize: 13, lineHeight: 17, letterSpacing: 0 },
} as const;

export const shadow = {
  /** Primary button lift — neutral, not a coloured glow */
  lime: {
    shadowColor: "#ff6d10",
    shadowOpacity: 0.26,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
} as const;
