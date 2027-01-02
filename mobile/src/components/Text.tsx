import { createContext, forwardRef, useContext, type ComponentRef, type ReactNode } from "react";
import { Platform, StyleSheet, Text as RNText, TextInput as RNTextInput, type StyleProp, type TextInputProps, type TextProps, type TextStyle } from "react-native";

/** Urbanist, one file per weight: a phone needs the family that matches the weight, and must not thicken it a second time. */
export function family(w?: TextStyle["fontWeight"]) {
  const n = w === "bold" ? 700 : w === "normal" || w === undefined ? 400 : Number(w);
  return n >= 700 ? "Urbanist_700Bold" : n >= 600 ? "Urbanist_600SemiBold" : n >= 500 ? "Urbanist_500Medium" : n <= 200 ? "Urbanist_200ExtraLight" : n <= 300 ? "Urbanist_300Light" : "Urbanist_400Regular";
}
const dress = (style: StyleProp<TextStyle>, inherit: boolean) => {
  const f = StyleSheet.flatten(style) ?? {};
  // text inside text keeps its parent's weight unless it says otherwise
  if (inherit && f.fontWeight === undefined) return f;
  return { ...f, fontFamily: family(f.fontWeight), fontWeight: "normal" as const };
};

/**
 * The app's headline voice: thin words and one strong one at the end ("Your food **today**").
 * It happens here, to any bold line of 20 or more, so every page speaks the same way.
 * Numbers, prices and single words stay as they are; weight 800 opts out.
 */
function headline(children: ReactNode, style: StyleProp<TextStyle>) {
  const f = StyleSheet.flatten(style) ?? {};
  const size = f.fontSize ?? 14;
  if (size < 20 || !["600", "700", "bold"].includes(String(f.fontWeight))) return null;
  const bits = Array.isArray(children) ? children : [children];
  if (!bits.every((b) => typeof b === "string" || typeof b === "number")) return null;
  const words = bits.join("").trim();
  const at = words.lastIndexOf(" ");
  if (at < 1 || /^\W*\d/.test(words)) return null;
  return { weight: size >= 34 ? ("200" as const) : ("300" as const), light: words.slice(0, at + 1), strong: words.slice(at + 1) };
}

const Inside = createContext(false);
export const Text = forwardRef<RNText, TextProps>(function Text({ style, children, ...rest }, ref) {
  const inside = useContext(Inside);
  const two = inside ? null : headline(children, style);
  return <Inside.Provider value><RNText ref={ref} {...rest} style={dress(two ? [style, { fontWeight: two.weight }] : style, inside)}>{two ? <>{two.light}<RNText style={{ fontFamily: family("600") }}>{two.strong}</RNText></> : children}</RNText></Inside.Provider>;
});
// the field's own box shows where you are; the browser's extra ring only doubles it
const BARE = (Platform.OS === "web" ? { outlineStyle: "none" } : null) as TextStyle | null;
export type TextInput = ComponentRef<typeof RNTextInput>;
export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput({ style, ...rest }, ref) {
  return <RNTextInput ref={ref} {...rest} style={[dress(style, false), BARE]} />;
});
export type { TextStyle };
