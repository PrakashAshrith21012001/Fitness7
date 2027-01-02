import { useId, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, FeGaussianBlur, Filter, G, Line, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-worklets";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { Glass, PressScale } from "@/components/motion";
import { useColors } from "@/theme/ThemeProvider";
import { useTr } from "@/lib/lang";

/**
 * The pieces that make the new look: colour in the air, square-round icon
 * buttons, pill rows, the day wheel and the ruler. Screens are built from
 * these plus the shared cards and buttons.
 */

type Icon = keyof typeof Ionicons.glyphMap;
/** Kept as a name: glass needs no shadow, and Android would draw one through it. */
export const softShadow = {} as const;

/* ---------------- glass ---------------- */

const PANE = {
  clear: ["rgba(255,255,255,0.23)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0.12)"],
  blue: ["rgba(48,128,158,0.94)", "rgba(38,108,137,0.9)", "rgba(32,92,118,0.88)"],
  green: ["rgba(102,130,62,0.82)", "rgba(80,112,54,0.74)", "rgba(66,98,46,0.7)"],
  dark: ["rgba(8,22,27,0.64)", "rgba(8,22,27,0.52)", "rgba(8,22,27,0.58)"],
} as const;
export type PaneTone = keyof typeof PANE;
/** The pane behind a card: light from the top left, a fine edge. Lay it first inside a box and give it the box's radius. */
export function PaneFill({ tone = "clear", radius = 28 }: { tone?: PaneTone; radius?: number }) {
  return <LinearGradient pointerEvents="none" colors={PANE[tone]} locations={[0, 0.58, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius, borderCurve: "continuous", borderWidth: 1, borderColor: "rgba(255,255,255,0.17)" }]} />;
}
/** A glass box. `tone` colours it: blue for the one thing that matters on a page, green for plans and budgets. */
export function Pane({ tone, radius = 28, style, children, onPress, label }: { tone?: PaneTone; radius?: number; style?: StyleProp<ViewStyle>; children?: ReactNode; onPress?: () => void; label?: string }) {
  const box: StyleProp<ViewStyle> = [{ borderRadius: radius, borderCurve: "continuous", padding: 18 }, style];
  const inner = <><PaneFill tone={tone} radius={radius} />{children}</>;
  return onPress ? <PressScale onPress={onPress} scale={0.98} haptic="selection" accessibilityRole="button" accessibilityLabel={label} style={box}>{inner}</PressScale> : <View style={box}>{inner}</View>;
}

/** The top of a page: round buttons in a row, then a big thin headline. Long titles step down in size. */
export function TopBar({ title, sub, onBack, right, top = 0, children }: { title?: string; sub?: string; onBack?: () => void; right?: ReactNode; top?: number; children?: ReactNode }) {
  const tr = useTr();
  const words = title ? String(tr(title)) : "";
  const size = words.length <= 16 ? 40 : words.length <= 30 ? 33 : 26;
  return (
    <View style={{ paddingTop: top + 8, paddingHorizontal: 18, paddingBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }}>
        {onBack ? <IconBtn icon="chevron-back" label="Back" onPress={onBack} /> : null}
        <View style={{ flex: 1 }}>{children}</View>
        {right}
      </View>
      {words ? <Text accessibilityRole="header" style={{ color: "#fff", fontSize: size, lineHeight: size * 1.1, fontWeight: words.includes(" ") ? "600" : "300", letterSpacing: -0.6, marginTop: 14 }}>{words}</Text> : null}
      {sub ? <Text style={{ color: "rgba(255,255,255,0.84)", fontSize: 15, lineHeight: 21, marginTop: 5 }}>{sub}</Text> : null}
    </View>
  );
}

/* ---------------- buttons and rows ---------------- */

export function IconBtn({ icon, label, onPress, badge, glass, dark, style }: { icon: Icon; label: string; onPress: () => void; badge?: number; glass?: boolean; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  const box: ViewStyle = { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" };
  return (
    <PressScale onPress={onPress} scale={0.92} haptic="selection" accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge}` : label} hitSlop={4} style={style}>
      {glass ? (
        <Glass onPhoto radius={22} style={box}><Ionicons name={icon} size={20} color="#fff" /></Glass>
      ) : (
        <View style={[box, { borderCurve: "continuous", backgroundColor: dark ? colors.white : colors.surface, borderWidth: 1, borderColor: colors.line }]}><Ionicons name={icon} size={20} color={dark ? colors.black : colors.white} /></View>
      )}
      {badge ? <View style={{ position: "absolute", top: -5, right: -4, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: "#f4b26a", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#2b1c08", fontSize: 11.5, fontWeight: "700" }}>{badge}</Text></View> : null}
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
        <Text accessibilityRole="header" style={{ color: colors.white, fontSize: 40, lineHeight: 44, fontWeight: "600", letterSpacing: -0.6 }}>{tr(title)}</Text>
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
  return <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: orange ? "#ffffff" : on ? colors.white : "transparent", borderWidth: on || orange ? 0 : 1, borderColor: colors.line }}><Ionicons name={icon} size={19} color={orange ? "#15414e" : on ? colors.black : colors.muted} /></View>;
}

/** Black pill with a round arrow: the way into something. */
export function GoButton({ label, onPress, icon = "chevron-forward", style }: { label: string; onPress: () => void; icon?: Icon; style?: StyleProp<ViewStyle> }) {
  return (
    <PressScale onPress={onPress} scale={0.97} accessibilityRole="button" accessibilityLabel={label} style={[{ height: 52, borderRadius: 26, backgroundColor: "rgba(8,24,29,0.72)", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 20, paddingRight: 6 }, style]}>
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
            <Path d={shape(R - 1, k)} fill={"rgba(255,255,255,0.07)"} />
            {p.part > 0 ? <Path d={shape(Math.max(R * 0.34, (R - 1) * Math.min(1, p.part)), k)} fill={`url(#${id}${k})`} filter={`url(#${id}f)`} /> : null}
          </G>
        ))}
      </Svg>
      {petals.map((p, k) => {
        const [x, y] = at(R * 0.7, -Math.PI / 2 + (k * 2 * Math.PI) / n);
        return (
          <Pressable key={p.id} onPress={() => { Haptics.selectionAsync().catch(() => {}); p.onPress(); }} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.value}, ${Math.round(Math.min(1, p.part) * 100)} percent of today's goal`} style={({ pressed }) => ({ position: "absolute", left: R + x - 46, top: R + y - 32, width: 92, height: 64, alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.94 : 1 }] })}>
            <View style={{ backgroundColor: "rgba(255,255,255,0.8)", borderWidth: 1, borderColor: "rgba(255,255,255,0.8)", borderRadius: 15, paddingHorizontal: 10, paddingVertical: 4, alignItems: "center" }}>
              <Text style={{ color: "#15414e", fontSize: 12, lineHeight: 15 }}>{p.name}</Text>
              <Text style={{ color: "#15414e", fontSize: 14, lineHeight: 17, fontWeight: "700" }}>{p.value}</Text>
            </View>
          </Pressable>
        );
      })}
      <View style={{ position: "absolute", left: R - 26, top: R - 26 }}>
      <PressScale onPress={onAdd} accessibilityRole="button" accessibilityLabel="Log something" scale={0.9} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="add" size={25} color="#15414e" />
      </PressScale>
      </View>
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
    ticks.push(<Line key={k} x1={x} y1={y} x2={x2} y2={y2} stroke={d === 0 ? "#f4b26a" : ink} strokeOpacity={d === 0 ? 1 : Math.max(0.08, (big ? 0.85 : 0.45) * fade)} strokeWidth={d === 0 ? 2.6 : 1.4} strokeLinecap="round" />);
  }
  return (
    <GestureDetector gesture={pan}>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: format(value) }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === "increment" ? step : -step))} style={{ height: 122, alignItems: "center", overflow: "hidden" }}>
        <Svg width={Math.min(w, 440)} height={122} viewBox={`-195 ${-R - 24} 390 122`}>
          {ticks}
          <Circle cx={0} cy={-R - 13} r={4} fill="#f4b26a" />
          <Path d={`M-9,${-R + 56}L0,${-R + 39}L9,${-R + 56}Z`} fill="#f4b26a" stroke="#f4b26a" strokeWidth={4} strokeLinejoin="round" />
        </Svg>
      </View>
    </GestureDetector>
  );
}

/* ---------------- photos and the white bar ---------------- */

/** A photo with its name at the bottom and a round glass button in the corner. */
export function PhotoTile({ photo, title, sub, icon = "arrow-forward", onPress, style, label }: { photo: ImageSourcePropType; title: string; sub?: string; icon?: Icon; onPress: () => void; style?: StyleProp<ViewStyle>; label?: string }) {
  return (
    <PressScale onPress={onPress} scale={0.98} haptic="selection" accessibilityRole="button" accessibilityLabel={label ?? (sub ? `${title}, ${sub}` : title)} style={[{ borderRadius: 28, borderCurve: "continuous", overflow: "hidden", backgroundColor: "rgba(255,255,255,0.13)" }, style]}>
      <Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
      <LinearGradient pointerEvents="none" colors={["rgba(6,18,22,0)", "rgba(6,18,22,0.78)"]} locations={[0.4, 1]} style={[StyleSheet.absoluteFill, { borderRadius: 28, borderWidth: 1, borderColor: "rgba(255,255,255,0.17)" }]} />
      <Glass onPhoto radius={19} style={{ position: "absolute", top: 10, right: 10, width: 38, height: 38, alignItems: "center", justifyContent: "center" }}><Ionicons name={icon} size={17} color="#fff" /></Glass>
      <View style={{ position: "absolute", left: 15, right: 12, bottom: 13 }}>
        <Text numberOfLines={2} style={{ color: "#fff", fontSize: 17, lineHeight: 21, fontWeight: "600" }}>{title}</Text>
        {sub ? <Text numberOfLines={2} style={{ color: "rgba(255,255,255,0.9)", fontSize: 13, lineHeight: 17, marginTop: 1 }}>{sub}</Text> : null}
      </View>
    </PressScale>
  );
}

/** Three photos dropped on top of each other. */
export function PhotoStack({ photos, size = 70 }: { photos: ImageSourcePropType[]; size?: number }) {
  const lay = [[0, 8, -12], [0.42, 0, 3], [0.84, 9, 12]] as const;
  return (
    <View style={{ height: size + 14, width: size * 1.9 }}>
      {photos.slice(0, 3).map((p, k) => (
        <View key={k} style={{ position: "absolute", left: lay[k][0] * size, top: lay[k][1], width: size, height: size, borderRadius: size * 0.27, borderCurve: "continuous", overflow: "hidden", borderWidth: 2, borderColor: "rgba(255,255,255,0.88)", transform: [{ rotate: `${lay[k][2]}deg` }] }}>
          <Image source={p} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
        </View>
      ))}
    </View>
  );
}

/** The white bar: the one place to start typing or go on. */
export function WhiteBar({ text, icon = "send", onPress, label, style, center }: { text: string; icon?: Icon; onPress: () => void; label?: string; style?: StyleProp<ViewStyle>; center?: boolean }) {
  return (
    <PressScale onPress={onPress} scale={0.98} accessibilityRole="button" accessibilityLabel={label ?? text} style={[{ height: 58, borderRadius: 29, backgroundColor: "#ffffff", flexDirection: "row", alignItems: "center", justifyContent: center ? "center" : "space-between", paddingLeft: center ? 0 : 23, paddingRight: center ? 0 : 7 }, style]}>
      <Text style={center ? { color: "#15414e", fontSize: 16.5, fontWeight: "600" } : { color: "#4e6166", fontSize: 16.5 }}>{text}</Text>
      {center ? null : <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#e7f0f2", alignItems: "center", justifyContent: "center" }}><Ionicons name={icon} size={18} color="#17687f" /></View>}
    </PressScale>
  );
}

/** One thing to do today, with its round tick. */
export function TodoPill({ text, done, onPress }: { text: string; done?: boolean; onPress: () => void }) {
  return (
    <PressScale onPress={onPress} scale={0.97} haptic="selection" accessibilityRole="button" accessibilityLabel={done ? `${text}, done` : text} style={{ minHeight: 44, borderRadius: 22, paddingLeft: 13, paddingRight: 10, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "rgba(255,255,255,0.14)", borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" }}>
      <View style={{ width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: done ? "#fff" : "transparent", borderWidth: 1.5, borderColor: done ? "#fff" : "rgba(255,255,255,0.75)" }}>{done ? <Ionicons name="checkmark" size={12} color="#17687f" /> : null}</View>
      <Text numberOfLines={2} style={{ flex: 1, color: "#fff", fontSize: 14, lineHeight: 17 }}>{text}</Text>
    </PressScale>
  );
}
