import { useEffect, useMemo, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";
import { useRouter } from "expo-router";
import { workoutFor, workouts } from "@f7/content";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { PressScale } from "@/components/motion";
import { softShadow } from "@/components/look";
import { useColors } from "@/theme/ThemeProvider";
import { classPhoto } from "@/lib/photos";

const BARS = [14, 30, 20, 44, 26, 38, 16, 50, 30, 22, 40];
const PHOTOS = ["strength", "crossfit", "hiit", "personal", "combat", "cardio"];
/** The gym's workouts as a tilted stack, today's on top. Swipe the top one away to see the next. */
export function WorkoutStack() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const order = useMemo(() => {
    const i = Math.max(0, workouts.findIndex((w) => w.id === workoutFor("strength", new Date().getDay()).id));
    return [...workouts.slice(i), ...workouts.slice(0, i)];
  }, []);
  const [top, setTop] = useState(0);
  const x = useSharedValue(0);
  const W = Math.min(280, width - 110);
  const next = () => { Haptics.selectionAsync().catch(() => {}); setTop((n) => (n + 1) % order.length); };
  const fly = (way: number) => { x.value = withTiming(way * (width + 80), { duration: 240 }, (ok) => { if (ok) runOnJS(next)(); }); };
  // the card underneath is already in place, so the next one starts from the middle
  useEffect(() => { x.value = 0; }, [top, x]);
  const pan = Gesture.Pan().activeOffsetX([-12, 12]).failOffsetY([-14, 14])
    .onUpdate((e) => { x.value = e.translationX; })
    .onEnd((e) => { if (Math.abs(e.translationX) > 80 || Math.abs(e.velocityX) > 700) runOnJS(fly)(e.translationX < 0 ? -1 : 1); else x.value = withSpring(0, { damping: 16, stiffness: 180 }); });
  const front = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${x.value / 22}deg` }] }));
  const second = useAnimatedStyle(() => { const p = Math.min(1, Math.abs(x.value) / 160); return { transform: [{ rotate: `${7 * (1 - p)}deg` }, { translateX: 10 * (1 - p) }] }; });
  const at = (k: number) => order[(top + k) % order.length];
  const face = (k: number) => {
    const w = at(k);
    const n = w.blocks.reduce((a, b) => a + b.exercises.length, 0);
    return (
      <>
        <Image source={classPhoto(PHOTOS[workouts.indexOf(w) % PHOTOS.length])} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, width: "100%", height: "100%" }} resizeMode="cover" eager />
        <LinearGradient colors={["rgba(8,40,54,0.78)", "rgba(30,100,126,0.2)", "rgba(8,40,54,0.82)"]} locations={[0, 0.46, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ padding: 26 }}>
          <Text style={{ color: "#fff", fontSize: 32, lineHeight: 36, fontWeight: "600" }}>{w.focus} day</Text>
          <Text style={{ color: "#fff", fontSize: 15.5, marginTop: 2, fontWeight: "500" }}>{n} exercises, {w.kcal} calories</Text>
        </View>
        <View style={{ position: "absolute", left: 26, right: 26, bottom: 94, height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          {Array.from({ length: n * 4 }, (_, j) => <View key={j} style={{ width: 2.5, height: BARS[j % 11], borderRadius: 2, backgroundColor: "#fff", opacity: j < 4 ? 1 : 0.5 }} />)}
        </View>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 24, alignItems: "center" }}>
          <View style={{ height: 54, paddingHorizontal: 34, borderRadius: 27, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", gap: 9 }}>
            <Ionicons name="play" size={17} color="#15414e" />
            <Text style={{ color: "#15414e", fontSize: 17, fontWeight: "600" }}>Start</Text>
          </View>
        </View>
      </>
    );
  };
  const card = { width: W, height: 300, borderRadius: 54, borderCurve: "continuous" as const, overflow: "hidden" as const, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.45)", backgroundColor: "#1d5870" };
  const w = at(0);
  return (
    <View style={{ height: 336, alignItems: "center", justifyContent: "center", marginTop: 4 }}>
      <LinearGradient colors={["#3f99b8", "#1d5870"]} style={[card, { position: "absolute", transform: [{ rotate: "-8deg" }] }]} />
      <Animated.View importantForAccessibility="no-hide-descendants" aria-hidden style={[card, { position: "absolute" }, second]}>{face(1)}</Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View key={top} style={front}>
          <PressScale onPress={() => router.push(`/exercise/${w.blocks[0].exercises[0].id}`)} accessibilityRole="button" accessibilityLabel={`Start ${w.focus} day${top ? "" : ", today's workout"}. Swipe for the next`} accessibilityActions={[{ name: "increment", label: "Next workout" }]} onAccessibilityAction={next} style={card}>{face(0)}</PressScale>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/** One oval for each workout we have. Today's is lit. */
export function MuscleOvals() {
  const colors = useColors();
  const router = useRouter();
  const now = workoutFor("strength", new Date().getDay()).id;
  return (
    <View style={{ marginTop: 28, paddingHorizontal: 16 }}>
      <Text style={{ color: colors.white, fontSize: 20, fontWeight: "600", marginBottom: 12, marginLeft: 4 }}>Train a muscle</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {workouts.map((w, k) => {
          const on = w.id === now;
          return (
            <View key={w.id} style={{ flexBasis: "47%", flexGrow: 1 }}>
              <PressScale onPress={() => router.push(`/exercise/${w.blocks[0].exercises[0].id}`)} accessibilityRole="button" accessibilityLabel={`${w.focus}${on ? ", today" : ""}`} style={[{ height: 72, borderRadius: 36, overflow: "hidden" }, softShadow]}>
                <LinearGradient colors={on ? ["#ffffff", "#e6f2f5"] : ["rgba(255,255,255,0.2)", "rgba(255,255,255,0.1)"]} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={{ flex: 1, justifyContent: "center", paddingHorizontal: 26 }}>
                  <Text style={{ color: on ? "#3b6270" : colors.muted, fontSize: 12.5 }}>{on ? "Today" : String(k + 1).padStart(2, "0")}</Text>
                  <Text style={{ color: on ? "#15414e" : colors.white, fontSize: 17, fontWeight: "600" }}>{w.focus}</Text>
                </LinearGradient>
              </PressScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}
