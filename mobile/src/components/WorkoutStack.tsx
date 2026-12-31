import { View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { workoutFor, workouts } from "@f7/content";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { PressScale } from "@/components/motion";
import { softShadow } from "@/components/look";
import { useColors, useTheme } from "@/theme/ThemeProvider";
import { classPhoto } from "@/lib/photos";

const BARS = [14, 30, 20, 44, 26, 38, 16, 50, 30, 22, 40];
/** Today's workout as a small stack of tilted cards. The lines are its exercises, one group for each. */
export function WorkoutStack() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const w = workoutFor("strength", new Date().getDay());
  const list = w.blocks.flatMap((b) => b.exercises);
  const W = Math.min(280, width - 110);
  const card = { position: "absolute" as const, width: W, height: 300, borderRadius: 54, borderCurve: "continuous" as const, overflow: "hidden" as const };
  const start = () => router.push(`/exercise/${list[0].id}`);
  return (
    <View style={{ height: 336, alignItems: "center", justifyContent: "center", marginTop: 4 }}>
      <LinearGradient colors={["#ff6a2a", "#c92a12"]} style={[card, { transform: [{ rotate: "-8deg" }] }]} />
      <LinearGradient colors={["rgba(255,176,128,0.85)", "rgba(255,128,80,0.5)"]} style={[card, { transform: [{ rotate: "7deg" }, { translateX: 10 }], borderWidth: 1, borderColor: "rgba(255,255,255,0.5)" }]} />
      <PressScale onPress={start} accessibilityRole="button" accessibilityLabel={`Start today's workout, ${w.focus}, ${list.length} exercises`} style={{ width: W, height: 300, borderRadius: 54, borderCurve: "continuous", overflow: "hidden", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.45)" }}>
        <Image source={classPhoto("strength")} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, width: "100%", height: "100%" }} resizeMode="cover" eager />
        <LinearGradient colors={["rgba(150,30,8,0.72)", "rgba(255,95,40,0.16)", "rgba(180,40,12,0.72)"]} locations={[0, 0.46, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ padding: 26 }}>
          <Text style={{ color: "#fff", fontSize: 32, lineHeight: 36, fontWeight: "600" }}>{w.focus} day</Text>
          <Text style={{ color: "#fff", fontSize: 15.5, marginTop: 2, fontWeight: "500" }}>{list.length} exercises, {w.kcal} calories</Text>
        </View>
        <View style={{ position: "absolute", left: 26, right: 26, bottom: 94, height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          {Array.from({ length: list.length * 4 }, (_, k) => <View key={k} style={{ width: 2.5, height: BARS[k % 11], borderRadius: 2, backgroundColor: "#fff", opacity: k < 4 ? 1 : 0.5 }} />)}
        </View>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 24, alignItems: "center" }}>
          <View style={{ height: 54, paddingHorizontal: 34, borderRadius: 27, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", gap: 9 }}>
            <Ionicons name="play" size={17} color="#212121" />
            <Text style={{ color: "#212121", fontSize: 17, fontWeight: "600" }}>Start</Text>
          </View>
        </View>
      </PressScale>
    </View>
  );
}

/** One oval for each workout we have. Today's is lit. */
export function MuscleOvals() {
  const colors = useColors();
  const { theme } = useTheme();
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
                <LinearGradient colors={on ? ["#ffe98a", "#ffb45e"] : theme === "dark" ? ["#262a2c", "#1b1e1f"] : ["#ffffff", "#e7edf0"]} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={{ flex: 1, justifyContent: "center", paddingHorizontal: 26 }}>
                  <Text style={{ color: on ? "#5b4317" : colors.muted, fontSize: 12.5 }}>{on ? "Today" : String(k + 1).padStart(2, "0")}</Text>
                  <Text style={{ color: on ? "#212121" : colors.white, fontSize: 17, fontWeight: "600" }}>{w.focus}</Text>
                </LinearGradient>
              </PressScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}
