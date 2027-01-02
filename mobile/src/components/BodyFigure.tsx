import { useEffect, useRef, useState } from "react";
import { View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { AREAS, AREA_LABEL, type Area, type Lit } from "@/lib/body";

/**
 * The body that answers you, drawn in layers by mobile/scripts/body from
 * BodyParts3D (© The Database Center for Life Science, CC BY 4.0; credited in
 * Settings): a steel body, the same body in water blue, and each
 * muscle area in orange. Water rises from the feet as you drink, an area lights
 * as you finish sets, and the figure turns round when the muscles are behind.
 */

const SHEET: Record<"base" | "water" | Area, number> = {
  base: require("@/assets/body/base.webp"), water: require("@/assets/body/water.webp"), chest: require("@/assets/body/chest.webp"), back: require("@/assets/body/back.webp"),
  shoulders: require("@/assets/body/shoulders.webp"), arms: require("@/assets/body/arms.webp"), core: require("@/assets/body/core.webp"), legs: require("@/assets/body/legs.webp"),
};
const MINI: Partial<Record<"base" | "water" | Area, number>> = {
  base: require("@/assets/body/mini-base.webp"), water: require("@/assets/body/mini-water.webp"), chest: require("@/assets/body/mini-chest.webp"), shoulders: require("@/assets/body/mini-shoulders.webp"),
  arms: require("@/assets/body/mini-arms.webp"), core: require("@/assets/body/mini-core.webp"), legs: require("@/assets/body/mini-legs.webp"),
};
const COLS = 7;
const LAST = 12; // view 0 is the front, 12 the back
/** width of a view for its height */
export const SHAPE = 260 / 568;

/** One view cut out of a layer's sheet. */
function Cell({ src, view, w, h }: { src: number; view: number; w: number; h: number }) {
  return (
    <View style={{ width: w, height: h, overflow: "hidden" }}>
      <Image source={src as ImageSourcePropType as number} style={{ position: "absolute", left: -(view % COLS) * w, top: -Math.floor(view / COLS) * h, width: w * COLS, height: h * 2 }} contentFit="fill" cachePolicy="memory-disk" accessibilityIgnoresInvertColors />
    </View>
  );
}

function Glow({ area, amount, view, w, h, still }: { area: Area; amount: number; view: number; w: number; h: number; still: boolean }) {
  const o = useSharedValue(still ? amount : 0);
  const was = useRef(0);
  useEffect(() => {
    if (still) { o.value = amount; return; }
    // a new set flares, then settles
    o.value = amount > was.current ? withSequence(withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }), withTiming(amount, { duration: 520 })) : withTiming(amount, { duration: 320 });
    was.current = amount;
  }, [amount, o, still]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0 }, st]}><Cell src={SHEET[area]} view={view} w={w} h={h} /></Animated.View>;
}

export function BodyFigure({ height, water = 0, lit = {}, back = false, ring = true, label, style }: { height: number; /** 0–1, how full of water */ water?: number; lit?: Lit; /** show the back */ back?: boolean; ring?: boolean; label?: string; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const h = Math.round(height);
  const w = Math.round(h * SHAPE);
  const full = Math.max(0, Math.min(1, water));

  // turning: step through the drawn views, slower at both ends
  const [view, setView] = useState(back ? LAST : 0);
  const at = useRef(view);
  useEffect(() => {
    const to = back ? LAST : 0;
    if (still) { at.current = to; setView(to); return; }
    let t: ReturnType<typeof setTimeout>;
    const step = () => {
      if (at.current === to) return;
      at.current += at.current < to ? 1 : -1;
      setView(at.current);
      const edge = Math.min(at.current, LAST - at.current);
      t = setTimeout(step, edge < 2 ? 74 : 46);
    };
    t = setTimeout(step, 60);
    return () => clearTimeout(t);
  }, [back, still]);

  const level = useSharedValue(still ? full : 0);
  const sway = useSharedValue(0);
  const bump = useSharedValue(1);
  const before = useRef(0);
  useEffect(() => {
    level.value = still ? full : withTiming(full, { duration: 950, easing: Easing.inOut(Easing.cubic) });
    if (!still && full > before.current && before.current > 0) bump.value = withSequence(withTiming(1.018, { duration: 180 }), withTiming(1, { duration: 420 }));
    before.current = full || 0.0001;
  }, [full, level, bump, still]);
  useEffect(() => {
    if (!still) sway.value = withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [sway, still]);
  // the drawn body runs from 1.7% below the top to 1.7% above the bottom of its cell
  const clip = useAnimatedStyle(() => ({ height: level.value <= 0 ? 0 : h * (0.017 + level.value * 0.966) }));
  const surface = useAnimatedStyle(() => ({ opacity: level.value > 0.01 && level.value < 0.985 ? 1 : 0, bottom: h * (0.017 + level.value * 0.966) - 8, transform: [{ translateX: (sway.value - 0.5) * w * 0.06 }, { scaleX: 0.94 + sway.value * 0.1 }] }));
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  const on = AREAS.filter((a) => (lit[a] ?? 0) > 0);
  const said = label ?? `Your body${on.length ? `, ${on.map((a) => AREA_LABEL[a].toLowerCase()).join(", ")} lit` : ""}${full ? `, ${Math.round(full * 100)}% of today's water` : ""}`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={said} style={[{ width: w, height: h + (ring ? h * 0.035 : 0), alignItems: "center" }, style]}>
      {ring ? (
        <Svg width={w * 1.25} height={h * 0.13} viewBox="0 0 200 52" style={{ position: "absolute", bottom: 0 }}>
          <Defs>
            <RadialGradient id="f7ring" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={full ? "#39b6ff" : "#8fa3b5"} stopOpacity={0.4} /><Stop offset="1" stopColor="#39b6ff" stopOpacity={0} /></RadialGradient>
          </Defs>
          <Ellipse cx={100} cy={26} rx={98} ry={25} fill="url(#f7ring)" />
          <Ellipse cx={100} cy={26} rx={80} ry={17} fill="none" stroke="#ff8127" strokeOpacity={0.75} strokeWidth={1.6} />
          <Ellipse cx={100} cy={26} rx={66} ry={13} fill="none" stroke="#39b6ff" strokeOpacity={0.55} strokeWidth={1.1} />
        </Svg>
      ) : null}
      <Animated.View style={[{ width: w, height: h }, pop]}>
        <Cell src={SHEET.base} view={view} w={w} h={h} />
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, bottom: 0, overflow: "hidden" }, clip]}>
          <View style={{ position: "absolute", left: 0, bottom: 0 }}><Cell src={SHEET.water} view={view} w={w} h={h} /></View>
        </Animated.View>
        {AREAS.map((a) => <Glow key={a} area={a} amount={lit[a] ?? 0} view={view} w={w} h={h} still={still} />)}
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: w * 0.1, width: w * 0.8, height: 16, justifyContent: "center" }, surface]}>
          <LinearGradient start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} colors={["rgba(90,200,255,0)", "rgba(90,200,255,0.3)", "rgba(90,200,255,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
          <LinearGradient start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} colors={["rgba(200,240,255,0)", "rgba(215,245,255,0.95)", "rgba(200,240,255,0)"]} style={{ height: 2, borderRadius: 1 }} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** A small, still body for the week. Back work has no front view, so it shows as shoulders. */
export function BodyMini({ height, water = 0, lit = {}, index = 0 }: { height: number; water?: number; lit?: Lit; index?: number }) {
  const still = useReducedMotion();
  const w = Math.round((height * 130) / 284);
  const o = useSharedValue(still ? 1 : 0);
  useEffect(() => { o.value = still ? 1 : withDelay(index * 80, withTiming(1, { duration: 420 })); }, [o, index, still]);
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: (1 - o.value) * 14 }] }));
  const pic = (k: keyof typeof MINI, opacity = 1) => <Image key={k} source={MINI[k]} style={{ position: "absolute", left: 0, bottom: 0, width: w, height, opacity }} contentFit="fill" cachePolicy="memory-disk" accessibilityIgnoresInvertColors />;
  const shown: Lit = { ...lit, shoulders: Math.max(lit.shoulders ?? 0, lit.back ?? 0) };
  return (
    <Animated.View style={[{ width: w, height }, st]}>
      {pic("base")}
      <View style={{ position: "absolute", left: 0, bottom: 0, width: w, height: height * Math.min(1, water), overflow: "hidden" }}>{pic("water")}</View>
      {(["chest", "shoulders", "arms", "core", "legs"] as const).map((a) => (shown[a] ? pic(a, shown[a]) : null))}
    </Animated.View>
  );
}
