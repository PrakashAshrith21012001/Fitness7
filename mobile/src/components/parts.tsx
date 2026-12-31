import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FlatList, Keyboard, Modal, Pressable, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { Text, TextInput } from "@/components/Text";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, ZoomIn } from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors, useTheme } from "@/theme/ThemeProvider";

/**
 * The twelve app parts, each used where it does a job:
 *
 *   WheelPicker    Progress → log today's weight
 *   Tooltip        Check in → what the scan button does, first time only
 *   Stars          Check in → rate the session
 *   Accordion      Help → answers
 *   SearchBar      Help → find an answer
 *   ActionSheet    My profile → options on a booked class
 *   AvatarStack    Check in → the coaches
 *   Toggle         Settings → every on/off choice
 *   Breadcrumbs    Help → where you are, one tap back up
 *   Slider         Check in → how hard it was, 1–10
 *   Dialog         Check in → "You're in"
 *   HoldMenu       My profile → press and hold a booked class
 */

type Icon = keyof typeof Ionicons.glyphMap;
const tick = () => void Haptics.selectionAsync().catch(() => {});

/* ---------------- 12 picker wheel ---------------- */

const ROW = 46;
export function WheelPicker<T extends string | number>({ items, value, onChange, label, width = 96 }: { items: readonly T[]; value: T; onChange: (v: T) => void; label: string; width?: number }) {
  const colors = useColors();
  const ref = useRef<FlatList<T>>(null);
  const start = Math.max(0, items.indexOf(value));
  const last = useRef(start);
  const pick = (y: number) => {
    const i = Math.min(items.length - 1, Math.max(0, Math.round(y / ROW)));
    if (i !== last.current) {
      last.current = i;
      tick();
      onChange(items[i]);
    }
  };
  const step = (d: number) => {
    const i = Math.min(items.length - 1, Math.max(0, last.current + d));
    ref.current?.scrollToOffset({ offset: i * ROW, animated: true });
    pick(i * ROW);
  };
  return (
    <View
      style={{ height: ROW * 5, width }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      aria-valuetext={String(value)}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
    >
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: ROW * 2, height: ROW, borderRadius: 20, backgroundColor: colors.surface2 }} />
      <FlatList
        ref={ref}
        data={items as T[]}
        keyExtractor={String}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        nestedScrollEnabled
        initialScrollIndex={start}
        initialNumToRender={12}
        getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
        contentContainerStyle={{ paddingVertical: ROW * 2 }}
        scrollEventThrottle={16}
        onScroll={(e) => pick(e.nativeEvent.contentOffset.y)}
        renderItem={({ item, index }) => {
          const far = Math.abs(index - items.indexOf(value));
          return (
            <Pressable onPress={() => { ref.current?.scrollToOffset({ offset: index * ROW, animated: true }); pick(index * ROW); }} style={{ height: ROW, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: far === 0 ? colors.white : colors.muted, fontSize: far === 0 ? 28 : 21, fontWeight: far === 0 ? "800" : "500", opacity: far > 1 ? 0.5 : 1, fontVariant: ["tabular-nums"] }}>{item}</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

/* ---------------- 11 tooltip ---------------- */

export function Tooltip({ text, show, onHide, children }: { text: string; show: boolean; onHide: () => void; children: ReactNode }) {
  const colors = useColors();
  const still = useReducedMotion();
  return (
    <View>
      {show ? (
        <Animated.View entering={still ? undefined : FadeInDown.duration(260)} exiting={FadeOut.duration(140)} style={{ alignItems: "center", marginBottom: 2 }}>
          <Pressable onPress={onHide} accessibilityRole="button" accessibilityLabel={`${text}. Hide this tip`} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 16 }}>
            <Text style={{ color: colors.black, fontSize: 14, fontWeight: "700" }}>{text}</Text>
            <Ionicons name="close" size={16} color={colors.black} />
          </Pressable>
          <View style={{ width: 14, height: 14, marginTop: -8, transform: [{ rotate: "45deg" }], backgroundColor: colors.white }} />
        </Animated.View>
      ) : null}
      {children}
    </View>
  );
}

/* ---------------- 10 rating stars ---------------- */

export function Stars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }} accessibilityRole="radiogroup" accessibilityLabel="Rating">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} n={n} on={n <= value} chosen={n === value} onPress={() => { tick(); onChange(n); }} />)}
    </View>
  );
}
function Star({ n, on, chosen, onPress }: { n: number; on: boolean; chosen: boolean; onPress: () => void }) {
  const colors = useColors();
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      onPress={() => { s.value = 0.7; s.value = withSpring(1, { damping: 7, stiffness: 260 }); onPress(); }}
      accessibilityRole="radio"
      accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`}
      aria-checked={chosen}
      style={{ width: 52, height: 52, alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View style={a}><Ionicons name={on ? "star" : "star-outline"} size={36} color={on ? "#ffa51f" : colors.muted} /></Animated.View>
    </Pressable>
  );
}

/* ---------------- 9 accordion ---------------- */

export function Accordion({ items, empty }: { items: { q: string; a: string }[]; empty?: string }) {
  const colors = useColors();
  const [open, setOpen] = useState<string | null>(null);
  if (!items.length) return <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22 }}>{empty}</Text>;
  return (
    <View style={{ borderRadius: 24, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, overflow: "hidden" }}>
      {items.map((it, i) => {
        const on = open === it.q;
        return (
          <Animated.View key={it.q} layout={LinearTransition.duration(200)} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
            <Pressable onPress={() => { tick(); setOpen(on ? null : it.q); }} accessibilityRole="button" aria-expanded={on} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingHorizontal: 16, paddingVertical: 14 }}>
              <Text style={{ flex: 1, color: colors.white, fontSize: 16, lineHeight: 22, fontWeight: "600" }}>{it.q}</Text>
              <Ionicons name={on ? "remove" : "add"} size={22} color={colors.muted} />
            </Pressable>
            {on ? <Animated.View entering={FadeIn.duration(180)}><Text style={{ color: colors.muted, fontSize: 15, lineHeight: 23, paddingHorizontal: 16, paddingBottom: 18 }}>{it.a}</Text></Animated.View> : null}
          </Animated.View>
        );
      })}
    </View>
  );
}

/* ---------------- 8 search bar ---------------- */

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 52, borderRadius: 26, paddingLeft: 18, paddingRight: 6, backgroundColor: colors.surface2 }}>
      <Ionicons name="search" size={19} color={colors.muted} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} accessibilityLabel={placeholder} returnKeyType="search" autoCorrect={false} onSubmitEditing={() => Keyboard.dismiss()} style={[{ flex: 1, height: 52, color: colors.white, fontSize: 16 }, { outlineStyle: "none" } as object]} />
      {value ? (
        <Pressable onPress={() => onChange("")} accessibilityRole="button" accessibilityLabel="Clear search" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="close-circle" size={20} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------------- 7 action sheet ---------------- */

export type Action = { label: string; icon: Icon; onPress: () => void; danger?: boolean };

export function ActionSheet({ open, title, actions, onClose }: { open: boolean; title: string; actions: Action[]; onClose: () => void }) {
  const colors = useColors();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const solid = theme === "dark" ? "#1d2340" : "#ffffff";
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.55)" }]} />
        <View style={{ padding: 12, paddingBottom: insets.bottom + 12, gap: 10 }} accessibilityViewIsModal>
          <View style={{ borderRadius: 18, overflow: "hidden", backgroundColor: solid }}>
            <Text style={{ color: colors.muted, fontSize: 14, textAlign: "center", paddingVertical: 14, paddingHorizontal: 16 }}>{title}</Text>
            {actions.map((a) => <MenuRow key={a.label} a={a} onDone={onClose} center />)}
          </View>
          <Pressable onPress={onClose} accessibilityRole="button" style={{ minHeight: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: solid }}>
            <Text style={{ color: colors.white, fontSize: 17, fontWeight: "700" }}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
function MenuRow({ a, onDone, center, first }: { a: Action; onDone: () => void; center?: boolean; first?: boolean }) {
  const colors = useColors();
  const c = a.danger ? colors.danger : colors.white;
  return (
    <Pressable
      onPress={() => { onDone(); a.onPress(); }}
      accessibilityRole="button"
      style={({ pressed }) => [{ minHeight: 54, flexDirection: "row", alignItems: "center", justifyContent: center ? "center" : "space-between", gap: 10, paddingHorizontal: 18, borderTopWidth: first ? 0 : 1, borderTopColor: colors.line }, pressed && { backgroundColor: colors.surface2 }]}
    >
      {center ? <Ionicons name={a.icon} size={19} color={c} /> : null}
      <Text style={{ color: c, fontSize: 17, fontWeight: "600" }}>{a.label}</Text>
      {center ? null : <Ionicons name={a.icon} size={19} color={c} />}
    </Pressable>
  );
}

/* ---------------- 6 avatar stack ---------------- */

export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
  const colors = useColors();
  const { theme } = useTheme();
  const ring = theme === "dark" ? "#1f243a" : "#ffffff";
  const tints = ["#3b6fd4", "#a8541f", "#7a3fb0", "#1d7f63"];
  const extra = names.length - max;
  const dot = { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: ring, alignItems: "center" as const, justifyContent: "center" as const };
  return (
    <View style={{ flexDirection: "row" }} accessible accessibilityLabel={names.join(", ")}>
      {names.slice(0, max).map((n, i) => (
        <View key={n} style={[dot, { marginLeft: i ? -9 : 0, backgroundColor: tints[i % tints.length] }]}><Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{n.slice(0, 2).toUpperCase()}</Text></View>
      ))}
      {extra > 0 ? <View style={[dot, { marginLeft: -9, backgroundColor: colors.surface2 }]}><Text style={{ color: colors.white, fontSize: 13, fontWeight: "600" }}>+{extra}</Text></View> : null}
    </View>
  );
}

/* ---------------- 5 switch ---------------- */

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const colors = useColors();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => { x.value = withTiming(value ? 1 : 0, { duration: 160 }); }, [value, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 22 }] }));
  return (
    <Pressable onPress={() => { tick(); onChange(!value); }} accessibilityRole="switch" accessibilityLabel={label} aria-checked={value} hitSlop={10} style={{ width: 54, height: 32, borderRadius: 24, padding: 3, backgroundColor: value ? colors.success : colors.surface2, borderWidth: 1, borderColor: value ? colors.success : colors.muted }}>
      <Animated.View style={[{ width: 24, height: 24, borderRadius: 20, backgroundColor: "#ffffff" }, knob]} />
    </Pressable>
  );
}

/* ---------------- 4 breadcrumbs ---------------- */

export function Breadcrumbs({ path }: { path: { label: string; onPress?: () => void }[] }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center" }} accessibilityLabel="You are here">
      {path.map((p, i) => (
        <View key={p.label} style={{ flexDirection: "row", alignItems: "center" }}>
          {i ? <Ionicons name="chevron-forward" size={14} color={colors.muted} style={{ marginHorizontal: 4 }} /> : null}
          <Pressable onPress={p.onPress} disabled={!p.onPress} accessibilityRole={p.onPress ? "link" : undefined} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 4 }}>
            <Text style={{ color: p.onPress ? colors.muted : colors.white, fontSize: 15, fontWeight: p.onPress ? "500" : "700", textDecorationLine: p.onPress ? "underline" : "none" }}>{p.label}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

/* ---------------- 3 slider ---------------- */

export function Slider({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  const colors = useColors();
  const [w, setW] = useState(0);
  const latest = useRef(value);
  latest.current = value;
  const set = (x: number) => {
    const v = Math.round(min + (Math.min(w, Math.max(0, x - 14)) / Math.max(1, w)) * (max - min));
    if (v !== latest.current) { latest.current = v; tick(); onChange(v); }
  };
  const setRef = useRef(set);
  setRef.current = set;
  const gesture = useMemo(() => {
    const call = (x: number) => setRef.current(x);
    return Gesture.Pan().minDistance(0).activeOffsetX([-4, 4]).onBegin((e) => { runOnJS(call)(e.x); }).onUpdate((e) => { runOnJS(call)(e.x); });
  }, []);
  const left = ((value - min) / (max - min)) * w;
  const fill = useSharedValue(left);
  useEffect(() => { fill.value = withTiming(left, { duration: 90 }); }, [left, fill]);
  const bar = useAnimatedStyle(() => ({ width: fill.value + 14 }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: fill.value }] }));
  return (
    <GestureHandlerRootView style={{ height: 48 }}>
      <GestureDetector gesture={gesture}>
        <View
          onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width - 28)}
          accessible accessibilityRole="adjustable" accessibilityLabel={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === "increment" ? 1 : -1))))}
          style={{ height: 48, justifyContent: "center" }}
        >
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface2, overflow: "hidden" }}><Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: colors.success }, bar]} /></View>
          <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 10, width: 28, height: 28, borderRadius: 22, backgroundColor: "#ffffff", borderWidth: 1, borderColor: colors.line, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 }, knob]} />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

/* ---------------- 2 modal ---------------- */

export function Dialog({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  const { theme } = useTheme();
  const still = useReducedMotion();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(4,6,16,0.72)" }]} />
        <Animated.View entering={still ? undefined : ZoomIn.springify().damping(16)} accessibilityViewIsModal accessibilityLabel={label} style={{ width: "100%", maxWidth: 380, borderRadius: 24, padding: 24, backgroundColor: theme === "dark" ? "#1d2340" : "#ffffff" }}>{children}</Animated.View>
      </View>
    </Modal>
  );
}

/* ---------------- 1 context menu ---------------- */

/** Press and hold: the card lifts over a blurred page with its actions under it. */
export function HoldMenu({ children, actions, style, label }: { children: (open: () => void) => ReactNode; actions: Action[]; style?: StyleProp<ViewStyle>; label: string }) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const still = useReducedMotion();
  const close = () => setOpen(false);
  return (
    <>
      <View style={style}>{children(() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); setOpen(true); })}</View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <BlurView intensity={50} tint={theme === "dark" ? "dark" : "light"} style={StyleSheet.absoluteFill} />
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close menu" style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(4,6,16,0.55)" }]} />
        <View pointerEvents="box-none" style={{ flex: 1, justifyContent: "center", padding: 20, gap: 12 }} accessibilityViewIsModal accessibilityLabel={label}>
          <Animated.View pointerEvents="none" entering={still ? undefined : ZoomIn.springify().damping(17)} style={{ borderRadius: 24, backgroundColor: theme === "dark" ? "#1d2340" : "#ffffff" }}>{children(() => {})}</Animated.View>
          <Animated.View entering={still ? undefined : FadeInDown.duration(220)} style={{ width: 250, borderRadius: 24, overflow: "hidden", backgroundColor: theme === "dark" ? "#262d4d" : "#ffffff" }}>
            {actions.map((a, i) => <MenuRow key={a.label} a={a} onDone={close} first={i === 0} />)}
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}
