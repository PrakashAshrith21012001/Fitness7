import { useEffect, useState } from "react";
import { Image, Platform, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { Easing, FadeIn, ZoomIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { Text } from "@/components/Text";
import type { DraftItem } from "@/state/food";

const SAY = ["Looking at your plate", "Finding each dish", "Judging the portions", "Adding up the calories"];
const ORANGE = "#ff8127";

/**
 * The photo while it is being read: a light passes over the plate, and when the
 * answer is back each dish gets its name where it was seen.
 */
export function SnapScan({ uri, busy, items, hideCalories }: { uri: string; busy: boolean; items: DraftItem[] | null; hideCalories?: boolean }) {
  const still = useReducedMotion();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [natural, setNatural] = useState<number | null>(null);
  const [say, setSay] = useState(0);
  const y = useSharedValue(0);
  useEffect(() => { Image.getSize(uri, (w, h) => setNatural(w / h), () => setNatural(null)); }, [uri]);
  useEffect(() => {
    if (!busy) return;
    setSay(0);
    y.value = 0;
    if (!still) y.value = withRepeat(withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.cubic) }), -1, true);
    const t = setInterval(() => setSay((i) => Math.min(SAY.length - 1, i + 1)), 2200);
    return () => clearInterval(t);
  }, [busy, still, y]);
  const beam = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * Math.max(0, box.h - 90) }] }));
  // the photo is cropped to 4:3, so a place in the photo has to be moved to match
  const place = (at: { x: number; y: number }) => {
    const shape = box.w / (box.h || 1);
    const n = natural ?? shape;
    const fx = n > shape ? (at.x - 0.5) * (n / shape) + 0.5 : at.x;
    const fy = n < shape ? (at.y - 0.5) * (shape / n) + 0.5 : at.y;
    return { x: Math.max(0.1, Math.min(0.9, fx)) * box.w, y: Math.max(0.09, Math.min(0.9, fy)) * box.h };
  };
  const corner = (s: object) => <View style={[{ position: "absolute", width: 30, height: 30, borderColor: "#fff" }, s]} />;
  return (
    <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 26, overflow: "hidden", backgroundColor: "#1a1e20" }}>
      <Image source={{ uri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityLabel="Your photo" />
      {busy ? (
        <>
          <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(10,14,16,0.28)" }} />
          <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: 90, justifyContent: "center" }, beam]}>
            <LinearGradient colors={["rgba(255,129,39,0)", "rgba(255,129,39,0.38)", "rgba(255,129,39,0)"]} style={{ height: 90 }} />
            <View style={{ position: "absolute", left: 14, right: 14, height: 2.5, borderRadius: 2, backgroundColor: "#ffd9bd", shadowColor: ORANGE, shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } }} />
          </Animated.View>
          {corner({ left: 14, top: 14, borderLeftWidth: 3, borderTopWidth: 3, borderTopLeftRadius: 12 })}
          {corner({ right: 14, top: 14, borderRightWidth: 3, borderTopWidth: 3, borderTopRightRadius: 12 })}
          {corner({ left: 14, bottom: 14, borderLeftWidth: 3, borderBottomWidth: 3, borderBottomLeftRadius: 12 })}
          {corner({ right: 14, bottom: 14, borderRightWidth: 3, borderBottomWidth: 3, borderBottomRightRadius: 12 })}
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 22, alignItems: "center" }}>
            <Animated.View key={say} entering={still ? undefined : FadeIn.duration(260)} accessibilityLiveRegion="polite" style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 18, backgroundColor: "rgba(16,20,22,0.82)" }}>
              <Text style={{ color: "#fff", fontSize: 14.5, fontWeight: "600" }}>{SAY[say]}</Text>
            </Animated.View>
          </View>
        </>
      ) : null}
      {!busy && box.w && items ? items.map((it, i) => {
        if (!it.at) return null;
        const p = place(it.at);
        const right = p.x > box.w * 0.55;
        return (
          <Animated.View key={`${it.name}-${i}`} entering={still || Platform.OS === "web" && !i && items.length === 1 ? undefined : ZoomIn.delay(120 + i * 160).duration(300)} pointerEvents="none" style={{ position: "absolute", top: p.y - 15, ...(right ? { right: box.w - p.x - 8 } : { left: p.x - 8 }), maxWidth: box.w * 0.52, flexDirection: right ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: ORANGE, borderWidth: 3, borderColor: "#fff" }} />
            <View style={{ flexShrink: 1, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 13, backgroundColor: "rgba(16,20,22,0.84)" }}>
              <Text numberOfLines={1} style={{ color: "#fff", fontSize: 13, fontWeight: "600" }}>{it.name.replace(/\s*\(.*?\)/g, "")}{hideCalories ? "" : ` ${it.kcal}`}</Text>
            </View>
          </Animated.View>
        );
      }) : null}
    </View>
  );
}

/** Counts up to a number, so the total lands rather than appears. */
export function useCountUp(to: number) {
  const still = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still) { setN(to); return; }
    const from = n;
    const t0 = Date.now();
    let f = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / 700);
      setN(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
      if (p < 1) f = requestAnimationFrame(tick);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, still]);
  return n;
}
