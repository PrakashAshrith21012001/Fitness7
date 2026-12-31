import { useId, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Defs, FeGaussianBlur, Filter, G, Line, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-worklets";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { Glass, PressScale } from "@/components/motion";
import { useColors, useTheme } from "@/theme/ThemeProvider";
import { useTr } from "@/lib/lang";

/**
 * The pieces that make the new look: colour in the air, square-round icon
 * buttons, pill rows, the day wheel and the ruler. Screens are built from
 * these plus the shared cards and buttons.
 */

type Icon = keyof typeof Ionicons.glyphMap;
export const softShadow = { shadowColor: "#3c4b5a", shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 7 }, elevation: 2 } as const;

/* ---------------- colour in the air ---------------- */

export type MistTone = "green" | "orange" | "blue" | "red" | "none";
const AIR: Record<Exclude<MistTone, "none">, { light: [string, string]; dark: [string, string] }> = {
  green: { light: ["#a7d8b4", "#cfe9d6"], dark: ["#23513a", "#1d3b33"] },
  orange: { light: ["#fff0b0", "#ffd2a4"], dark: ["#4a3b14", "#4d2c14"] },
  blue: { light: ["#cfeadb", "#b7d9eb"], dark: ["#1d3b33", "#1c3546"] },
  red: { light: ["#ffe3b8", "#ffbf9f"], dark: ["#4a3214", "#552513"] },
};
export function Mist({ tone = "green", height = 330 }: { tone?: MistTone; height?: number }) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const id = useId().replace(/:/g, "");
  if (tone === "none") return null;
  const [a, b] = AIR[tone][theme];
  return (
    <Svg pointerEvents="none" width={width} height={height} style={{ position: "absolute", top: 0, left: 0 }}>
      <Defs>
        <RadialGradient id={`${id}a`} cx={width * 0.2} cy={0} rx={width * 0.72} ry={height * 0.62} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={a} stopOpacity={1} /><Stop offset="1" stopColor={a} stopOpacity={0} /></RadialGradient>
        <RadialGradient id={`${id}b`} cx={width * 0.88} cy={height * 0.06} rx={width * 0.7} ry={height * 0.66} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={b} stopOpacity={1} /><Stop offset="1" stopColor={b} stopOpacity={0} /></RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id}a)`} />
      <Rect width={width} height={height} fill={`url(#${id}b)`} />
    </Svg>
  );
}

/* ---------------- buttons and rows ---------------- */

export function IconBtn({ icon, label, onPress, badge, glass, dark, style }: { icon: Icon; label: string; onPress: () => void; badge?: number; glass?: boolean; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  const box: ViewStyle = { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center" };
  return (
    <PressScale onPress={onPress} scale={0.92} haptic="selection" accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge}` : label} hitSlop={4} style={style}>
      {glass ? (
        <Glass onPhoto radius={15} style={box}><Ionicons name={icon} size={20} color="#fff" /></Glass>
      ) : (
        <View style={[box, { borderCurve: "continuous", backgroundColor: dark ? colors.white : colors.surface }, softShadow]}><Ionicons name={icon} size={20} color={dark ? colors.black : colors.white} /></View>
      )}
      {badge ? <View style={{ position: "absolute", top: -5, right: -4, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: "#ff8127", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#212121", fontSize: 11.5, fontWeight: "700" }}>{badge}</Text></View> : null}
    </PressScale>
  );
}

/** Big page title with round-square buttons on the right. */
export function PageHead({ title, sub, right, style }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  const tr = useTr();
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 }, style]}>
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={{ color: colors.white, fontSize: 30, lineHeight: 35, fontWeight: "600", letterSpacing: -0.4 }}>{tr(title)}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 3 }}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** A long pill: small oval photo, two lines, something on the right. */
export function PillRow({ photo, icon, title, sub, right, onPress, label }: { photo?: ImageSourcePropType; icon?: Icon; title: string; sub?: ReactNode; right?: ReactNode; onPress?: () => void; label?: string }) {
  const colors = useColors();
  return (
    <PressScale onPress={onPress} disabled={!onPress} scale={0.985} haptic="selection" accessibilityRole="button" accessibilityLabel={label ?? title} style={{ flexDirection: "row", alignItems: "center", gap: 13, padding: 7, paddingRight: 11, borderRadius: 35, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, opacity: 1 }}>
      <View style={{ width: 74, height: 54, borderRadius: 27, overflow: "hidden", backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}>
        {photo ? <Image source={photo} style={{ width: 74, height: 54 }} resizeMode="cover" /> : icon ? <Ionicons name={icon} size={21} color={colors.muted} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: colors.white, fontSize: 16, lineHeight: 21, fontWeight: "600" }}>{title}</Text>
        {sub ? <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 13.5, lineHeight: 18 }}>{sub}</Text> : null}
      </View>
      {right}
    </PressScale>
  );
}

/** The round end of a row: done, or still to do. */
export function Dot({ on, icon = "checkmark", orange }: { on?: boolean; icon?: Icon; orange?: boolean }) {
  const colors = useColors();
  return <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: orange ? "#ff8127" : on ? colors.white : "transparent", borderWidth: on || orange ? 0 : 1, borderColor: colors.line }}><Ionicons name={icon} size={19} color={orange ? "#212121" : on ? colors.black : colors.muted} /></View>;
}

/** Black pill with a round arrow: the way into something. */
export function GoButton({ label, onPress, icon = "chevron-forward", style }: { label: string; onPress: () => void; icon?: Icon; style?: StyleProp<ViewStyle> }) {
  return (
    <PressScale onPress={onPress} scale={0.97} accessibilityRole="button" accessibilityLabel={label} style={[{ height: 52, borderRadius: 26, backgroundColor: "#0c0c0d", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 20, paddingRight: 6 }, style]}>
      <Text style={{ color: "#fff", fontSize: 15.5, fontWeight: "600" }}>{label}</Text>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" }}><Ionicons name={icon} size={18} color="#fff" /></View>
    </PressScale>
  );
}

/* ---------------- the day wheel ---------------- */

export type Petal = { id: string; name: string; value: string; part: number; colors: [string, string]; onPress: () => void };
const at = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as const;
/** Six parts of a day. Each petal fills from the middle outwards as its goal is met. */
export function DayWheel({ petals, onAdd, size = 284 }: { petals: Petal[]; onAdd: () => void; size?: number }) {
  const { theme } = useTheme();
  const id = useId().replace(/:/g, "");
  const R = size / 2;
  const n = petals.length;
  const gap = 0.055;
  const shape = (r: number, k: number) => {
    const a = -Math.PI / 2 + ((k - 0.5) * 2 * Math.PI) / n + gap;
    const b = a + (2 * Math.PI) / n - 2 * gap;
    const c = Math.min(14, r * 0.2);
    const [ox, oy] = at(10, (a + b) / 2);
    const [x1, y1] = at(r - c, a), [x2, y2] = at(r, a + c / r), [x3, y3] = at(r, b - c / r), [x4, y4] = at(r - c, b), [p, q] = at(r, a), [s, t] = at(r, b);
    return `M${ox},${oy}L${x1},${y1}Q${p},${q} ${x2},${y2}A${r},${r} 0 0 1 ${x3},${y3}Q${s},${t} ${x4},${y4}Z`;
  };
  return (
    <View style={{ width: size, height: size, alignSelf: "center" }}>
      <Svg width={size} height={size} viewBox={`${-R} ${-R} ${size} ${size}`}>
        <Defs>
          <Filter id={`${id}f`} x="-20%" y="-20%" width="140%" height="140%"><FeGaussianBlur stdDeviation="2" /></Filter>
          {petals.map((p, k) => { const r = Math.max(R * 0.34, R * Math.min(1, p.part)); return <RadialGradient key={p.id} id={`${id}${k}`} gradientUnits="userSpaceOnUse" cx={0} cy={0} rx={r} ry={r}><Stop offset="0" stopColor={p.colors[0]} /><Stop offset="0.55" stopColor={p.colors[0]} /><Stop offset="1" stopColor={p.colors[1]} /></RadialGradient>; })}
        </Defs>
        {petals.map((p, k) => (
          <G key={p.id}>
            <Path d={shape(R - 1, k)} fill={theme === "dark" ? "rgba(255,255,255,0.07)" : "#e4e8ed"} />
            {p.part > 0 ? <Path d={shape(Math.max(R * 0.34, (R - 1) * Math.min(1, p.part)), k)} fill={`url(#${id}${k})`} filter={`url(#${id}f)`} /> : null}
          </G>
        ))}
      </Svg>
      {petals.map((p, k) => {
        const [x, y] = at(R * 0.7, -Math.PI / 2 + (k * 2 * Math.PI) / n);
        return (
          <Pressable key={p.id} onPress={() => { Haptics.selectionAsync().catch(() => {}); p.onPress(); }} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.value}, ${Math.round(Math.min(1, p.part) * 100)} percent of today's goal`} style={({ pressed }) => ({ position: "absolute", left: R + x - 46, top: R + y - 32, width: 92, height: 64, alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.94 : 1 }] })}>
            <View style={{ backgroundColor: theme === "dark" ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.72)", borderWidth: 1, borderColor: "rgba(255,255,255,0.8)", borderRadius: 15, paddingHorizontal: 10, paddingVertical: 4, alignItems: "center" }}>
              <Text style={{ color: "#212121", fontSize: 12, lineHeight: 15 }}>{p.name}</Text>
              <Text style={{ color: "#212121", fontSize: 14, lineHeight: 17, fontWeight: "700" }}>{p.value}</Text>
            </View>
          </Pressable>
        );
      })}
      <PressScale onPress={onAdd} accessibilityRole="button" accessibilityLabel="Log something" scale={0.9} style={[{ position: "absolute", left: R - 26, top: R - 26, width: 52, height: 52, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.94)", alignItems: "center", justifyContent: "center" }, softShadow]}>
        <Ionicons name="add" size={25} color="#212121" />
      </PressScale>
    </View>
  );
}
export const PETAL = { green: ["#19c78a", "#9ff0cf"], orange: ["#ff7a1f", "#ffd9a6"], blue: ["#3f94f5", "#c4e0ff"], violet: ["#7a63f0", "#dcd4ff"], red: ["#ef4e1c", "#ffc3a0"], cyan: ["#12c9d6", "#bdf6f5"] } satisfies Record<string, [string, string]>;

/* ---------------- the ruler ---------------- */

/** Slide the ruler under the pointer to answer. Also works one step at a time from a screen reader. */
export function ArcRuler({ value, onChange, min, max, step, onPhoto, label, format = String, major = 5, spread = 1 }: { value: number; onChange: (v: number) => void; min: number; max: number; step: number; onPhoto?: boolean; label: string; format?: (v: number) => string; major?: number; spread?: number }) {
  const colors = useColors();
  const { width: w } = useWindowDimensions();
  const from = useRef(value);
  const last = useRef(value);
  last.current = value;
  const ink = onPhoto ? "#ffffff" : colors.white;
  const R = 300;
  const per = 0.0265 * spread;
  const count = Math.round((max - min) / step);
  const here = (value - min) / step;
  const set = (v: number) => {
    const k = Math.max(0, Math.min(count, Math.round((v - min) / step)));
    const next = Number((min + k * step).toFixed(4));
    if (next !== last.current) { last.current = next; Haptics.selectionAsync().catch(() => {}); onChange(next); }
  };
  const begin = () => { from.current = last.current; };
  const move = (dx: number) => set(from.current - (dx / (R * per)) * step);
  const pan = Gesture.Pan().activeOffsetX([-4, 4]).failOffsetY([-16, 16]).onStart(() => { runOnJS(begin)(); }).onUpdate((e) => { runOnJS(move)(e.translationX); });
  const ticks: ReactNode[] = [];
  for (let k = Math.max(0, Math.ceil(here - 24 / spread)); k <= Math.min(count, here + 24 / spread); k++) {
    const d = k - here;
    const a = -Math.PI / 2 + d * per;
    const big = k % major === 0;
    const [x, y] = at(R, a), [x2, y2] = at(R - (big ? 26 : 15), a);
    const fade = 1 - (Math.abs(d) * spread) / 26;
    ticks.push(<Line key={k} x1={x} y1={y} x2={x2} y2={y2} stroke={d === 0 ? "#ffb02e" : ink} strokeOpacity={d === 0 ? 1 : Math.max(0.08, (big ? 0.85 : 0.45) * fade)} strokeWidth={d === 0 ? 2.6 : 1.4} strokeLinecap="round" />);
  }
  return (
    <GestureDetector gesture={pan}>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: format(value) }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === "increment" ? step : -step))} style={{ height: 122, alignItems: "center", overflow: "hidden" }}>
        <Svg width={Math.min(w, 440)} height={122} viewBox={`-195 ${-R - 24} 390 122`}>
          {ticks}
          <Circle cx={0} cy={-R - 13} r={4} fill="#ffb02e" />
          <Path d={`M-9,${-R + 56}L0,${-R + 39}L9,${-R + 56}Z`} fill="#ffb02e" stroke="#ffb02e" strokeWidth={4} strokeLinejoin="round" />
        </Svg>
      </View>
    </GestureDetector>
  );
}
