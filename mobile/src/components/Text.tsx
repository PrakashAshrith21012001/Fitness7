import { createContext, forwardRef, useContext, type ComponentRef } from "react";
import { Platform, StyleSheet, Text as RNText, TextInput as RNTextInput, type StyleProp, type TextInputProps, type TextProps, type TextStyle } from "react-native";

/** Urbanist, one file per weight: a phone needs the family that matches the weight, and must not thicken it a second time. */
export function family(w?: TextStyle["fontWeight"]) {
  const n = w === "bold" ? 700 : w === "normal" || w === undefined ? 400 : Number(w);
  return n >= 700 ? "Urbanist_700Bold" : n >= 600 ? "Urbanist_600SemiBold" : n >= 500 ? "Urbanist_500Medium" : n <= 300 ? "Urbanist_300Light" : "Urbanist_400Regular";
}
const dress = (style: StyleProp<TextStyle>, inherit: boolean) => {
  const f = StyleSheet.flatten(style) ?? {};
  // text inside text keeps its parent's weight unless it says otherwise
  if (inherit && f.fontWeight === undefined) return f;
  return { ...f, fontFamily: family(f.fontWeight), fontWeight: "normal" as const };
};

const Inside = createContext(false);
export const Text = forwardRef<RNText, TextProps>(function Text({ style, ...rest }, ref) {
  const inside = useContext(Inside);
  return <Inside.Provider value><RNText ref={ref} {...rest} style={dress(style, inside)} /></Inside.Provider>;
});
// the field's own box shows where you are; the browser's extra ring only doubles it
const BARE = (Platform.OS === "web" ? { outlineStyle: "none" } : null) as TextStyle | null;
export type TextInput = ComponentRef<typeof RNTextInput>;
export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput({ style, ...rest }, ref) {
  return <RNTextInput ref={ref} {...rest} style={[dress(style, false), BARE]} />;
});
export type { TextStyle };
