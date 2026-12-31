import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import NetInfo from "@react-native-community/netinfo";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, FadeInUp, FadeOutUp, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/theme/ThemeProvider";
import { useTr } from "@/lib/lang";
import { Body } from "@/components/ui";
import { today } from "@/state/session";

/* ---------------- no internet ---------------- */

/** Says so the moment the connection drops, and briefly when it is back. Nothing logged is lost: the outbox sends it later. */
export function OfflineBar() {
  const insets = useSafeAreaInsets();
  const tr = useTr();
  const [state, setState] = useState<"on" | "off" | "back">("on");
  useEffect(() => {
    const set = (on: boolean) => setState((was) => (!on ? "off" : was === "off" ? "back" : was));
    if (Platform.OS !== "web") return NetInfo.addEventListener((s) => set(s.isConnected !== false));
    // browsers tell us directly, and sooner
    const read = () => set(navigator.onLine);
    read();
    window.addEventListener("online", read);
    window.addEventListener("offline", read);
    return () => { window.removeEventListener("online", read); window.removeEventListener("offline", read); };
  }, []);
  useEffect(() => {
    if (state !== "back") return;
    const t = setTimeout(() => setState("on"), 1800);
    return () => clearTimeout(t);
  }, [state]);
  if (state === "on") return null;
  const off = state === "off";
  return (
    <Animated.View key={state} entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(180)} pointerEvents="none" style={{ position: "absolute", left: 12, right: 12, top: insets.top + 6, alignItems: "center" }}>
      <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: off ? "#ffffff" : "#1f9d55", borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12 }}>
        <Ionicons name={off ? "cloud-offline-outline" : "checkmark-circle"} size={18} color={off ? "#121316" : "#ffffff"} />
        <Text style={{ flexShrink: 1, color: off ? "#121316" : "#ffffff", fontSize: 14, fontWeight: "700" }}>{tr(off ? "You're offline. What you log is kept on this phone." : "Back online")}</Text>
      </View>
    </Animated.View>
  );
}

/* ---------------- a tick that draws itself ---------------- */

const APath = Animated.createAnimatedComponent(Path);
export function DrawCheck({ size = 44, color, delay = 120 }: { size?: number; color: string; delay?: number }) {
  const still = useReducedMotion();
  const left = useSharedValue(still ? 0 : 20);
  useEffect(() => { left.value = withDelay(delay, withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })); }, [left, delay]);
  const p = useAnimatedProps(() => ({ strokeDashoffset: left.value }));
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <APath d="M4.5 10.5l3.6 3.6 7.4-8" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} animatedProps={p} />
    </Svg>
  );
}

/* ---------------- swipe to delete ---------------- */

const OPEN = 88;
// dragging with a mouse must not start selecting the words in the row
const noSelect = (Platform.OS === "web" ? { userSelect: "none" } : {}) as object;
/** Drag left: a little opens the Delete button, all the way deletes. The row folds away and the ones below close the gap. */
export function SwipeRow({ children, onDelete, label, bg }: { children: ReactNode; onDelete: () => void; label: string; bg: string }) {
  const still = useReducedMotion();
  const x = useSharedValue(0);
  const from = useSharedValue(0);
  const w = useSharedValue(360);
  const h = useSharedValue(-1); // -1: natural height, until it folds
  const armed = useSharedValue(false);
  const done = useRef(false);
  const dragged = useRef(false);
  const [open, setOpen] = useState(false);
  const moving = (on: boolean) => { if (on) dragged.current = true; else setTimeout(() => { dragged.current = false; }, 60); };
  const close = () => { x.value = withSpring(0, { damping: 22, stiffness: 260 }); setOpen(false); };
  const bump = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  const gone = () => { if (!done.current) { done.current = true; onDelete(); } };
  const leave = () => {
    "worklet";
    if (still) return runOnJS(gone)();
    x.value = withTiming(-w.value, { duration: 180 });
    h.value = withDelay(120, withTiming(0, { duration: 200 }, () => runOnJS(gone)()));
  };
  const natural = useSharedValue(0);
  const start = () => { "worklet"; h.value = natural.value; leave(); };
  const pan = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-10, 10])
    .onStart(() => { from.value = x.value; runOnJS(moving)(true); })
    .onUpdate((e) => {
      x.value = Math.min(0, from.value + e.translationX);
      const past = x.value < -w.value * 0.55;
      if (past !== armed.value) { armed.value = past; runOnJS(bump)(); }
    })
    .onEnd((e) => {
      if (armed.value) return start();
      const stay = x.value < -OPEN / 2 || e.velocityX < -600;
      x.value = withSpring(stay ? -OPEN : 0, { damping: 22, stiffness: 260 });
      runOnJS(setOpen)(stay);
    })
    .onFinalize(() => { runOnJS(moving)(false); });
  // in a browser the end of a drag also counts as a click; it must not open the row
  const row0 = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const el = row0.current as unknown as { addEventListener: (t: string, f: (e: Event) => void, c: boolean) => void; removeEventListener: (t: string, f: (e: Event) => void, c: boolean) => void } | null;
    const stop = (e: Event) => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); } };
    el?.addEventListener("click", stop, true);
    return () => el?.removeEventListener("click", stop, true);
  }, []);
  const box = useAnimatedStyle(() => (h.value < 0 ? {} : { height: h.value }));
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const back = useAnimatedStyle(() => ({ width: Math.max(OPEN, -x.value), opacity: x.value < -2 ? 1 : 0 }));
  return (
    <Animated.View style={[{ overflow: "hidden" }, box]} onLayout={(e) => { if (h.value < 0) natural.value = e.nativeEvent.layout.height; w.value = e.nativeEvent.layout.width; }}>
      <Animated.View style={[{ position: "absolute", right: 0, top: 0, bottom: 0, backgroundColor: "#c62f39" }, back]}>
        <Pressable onPress={() => start()} accessibilityRole="button" accessibilityLabel={`Delete ${label}`} style={{ flex: 1, alignItems: "center", justifyContent: "center", minWidth: OPEN }}>
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "700" }}>Delete</Text>
        </Pressable>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor: bg }, noSelect, row]} accessibilityActions={[{ name: "delete", label: `Delete ${label}` }]} onAccessibilityAction={() => gone()}>
          <View ref={row0} collapsable={false}>{children}</View>
          {open ? <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close" style={StyleSheet.absoluteFill} /> : null}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

/* ---------------- a wait with an end in sight ---------------- */

const STEPS: [number, string][] = [[0, "Looking at the plate"], [3500, "Working out the portions"], [9000, "Still going. Full plates take a little longer"]];
/** For jobs whose length we can't know: it moves fast at first, slows down, and never claims to be finished before it is. */
export function WorkingBar() {
  const colors = useColors();
  const [i, setI] = useState(0);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(0.92, { duration: 14000, easing: Easing.out(Easing.poly(3)) });
    const ts = STEPS.slice(1).map(([ms], k) => setTimeout(() => setI(k + 1), ms));
    return () => ts.forEach(clearTimeout);
  }, [p]);
  const bar = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={{ marginTop: 14 }} accessibilityRole="progressbar" accessibilityLiveRegion="polite">
      <Body muted={false} style={{ fontWeight: "600" }}>{STEPS[i][1]}</Body>
      <View style={{ height: 6, borderRadius: 3, marginTop: 10, backgroundColor: colors.surface2, overflow: "hidden" }}>
        <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: colors.lime }, bar]} />
      </View>
    </View>
  );
}

/* ---------------- the month in one look ---------------- */

const two = (n: number) => String(n).padStart(2, "0");
/** "You trained 12 days in December": the sentence first, then the days themselves. Arrows go back month by month. */
export function MonthDays({ checkins }: { checkins: string[] }) {
  const colors = useColors();
  const t = today();
  const [back, setBack] = useState(0);
  const first = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 1 - back, 1, 12);
  const y = first.getFullYear();
  const m = first.getMonth();
  const key = `${y}-${two(m + 1)}`;
  const month = first.toLocaleDateString("en-IN", { month: "long" });
  const n = new Date(y, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const came = new Set(checkins.filter((d) => d.startsWith(key)));
  const months = new Map<string, number>();
  for (const d of new Set(checkins)) months.set(d.slice(0, 7), (months.get(d.slice(0, 7)) ?? 0) + 1);
  const best = came.size > 1 && [...months].every(([k, v]) => k === key || v < came.size) && months.size > 1;
  const oldest = [...months.keys()].sort()[0] ?? key;
  const arrow = (icon: "chevron-back" | "chevron-forward", label: string, on: boolean, go: () => void) => (
    <Pressable onPress={go} disabled={!on} accessibilityRole="button" accessibilityLabel={label} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: on ? 1 : 0.25 }}>
      <Ionicons name={icon} size={20} color={colors.white} />
    </Pressable>
  );
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={{ flex: 1, color: colors.white, fontSize: 20, lineHeight: 26, fontWeight: "700" }}>
          {came.size ? <>You trained <Text style={{ color: colors.lime }}>{came.size} day{came.size === 1 ? "" : "s"}</Text> in {month}{best ? ", your best month yet." : "."}</> : `No visits in ${month}${back ? "." : " yet."}`}
        </Text>
        {arrow("chevron-back", "Month before", key > oldest, () => setBack((b) => b + 1))}
        {arrow("chevron-forward", "Month after", back > 0, () => setBack((b) => b - 1))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }} accessible accessibilityLabel={`${came.size} visits in ${month}`}>
        {Array.from({ length: lead + n }, (_, i) => {
          const d = i - lead + 1;
          const iso = `${key}-${two(d)}`;
          const on = came.has(iso);
          return (
            <View key={i} style={{ width: `${100 / 7}%`, padding: 3 }}>
              {d > 0 ? (
                <View style={{ height: 34, borderRadius: 9, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: on ? colors.success : iso > t ? "transparent" : colors.surface2, borderWidth: iso === t && !on ? 1.5 : 0, borderColor: colors.success }}>
                  <Text style={{ fontSize: 12, fontWeight: on ? "800" : "500", color: on ? (colors.lime === "#0b7a53" ? "#ffffff" : "#07130c") : colors.muted, opacity: iso > t ? 0.5 : 1 }}>{d}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ---------------- recent searches ---------------- */

export function RecentList({ list, onPick, onClear, ink, sub }: { list: string[]; onPick: (q: string) => void; onClear: () => void; ink: string; sub: string }) {
  if (!list.length) return null;
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: sub, fontSize: 13, fontWeight: "600" }}>Recent searches</Text>
        <Pressable onPress={onClear} accessibilityRole="button" accessibilityLabel="Clear recent searches" style={{ minHeight: 44, justifyContent: "center", paddingLeft: 16 }}><Text style={{ color: sub, fontSize: 13 }}>Clear</Text></Pressable>
      </View>
      {list.map((q) => (
        <Pressable key={q} onPress={() => onPick(q)} accessibilityRole="button" accessibilityLabel={`Search ${q} again`} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46 }, pressed && { opacity: 0.6 }]}>
          <Ionicons name="time-outline" size={18} color={sub} />
          <Text style={{ color: ink, fontSize: 15 }}>{q}</Text>
        </Pressable>
      ))}
    </View>
  );
}
