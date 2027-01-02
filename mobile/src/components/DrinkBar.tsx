import { useEffect } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Text } from "@/components/Text";
import { PressScale } from "@/components/motion";

/** "Drink a glass": the button fills as the day does. For dark stages. */
export function DrinkBar({ glasses, goal, onAdd, onRemove }: { glasses: number; goal: number; onAdd: () => void; onRemove: () => void }) {
  const p = useSharedValue(Math.min(1, glasses / goal));
  useEffect(() => { p.value = withTiming(Math.min(1, glasses / goal), { duration: 700, easing: Easing.out(Easing.cubic) }); }, [glasses, goal, p]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onRemove(); }} disabled={!glasses} accessibilityRole="button" accessibilityLabel="Take a glass back" style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center", opacity: glasses ? 1 : 0.4 }}>
        <Ionicons name="remove" size={22} color="#fff" />
      </Pressable>
      <View style={{ flex: 1 }}>
        <PressScale haptic="medium" onPress={onAdd} accessibilityRole="button" accessibilityLabel={`Drink a glass, ${glasses} of ${goal} so far`} style={{ height: 52, borderRadius: 26, overflow: "hidden", backgroundColor: "rgba(6,30,44,0.5)", justifyContent: "center" }}>
          <Animated.View style={[{ position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#0a6fae" }, fill]} />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 }}>
            <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>Drink a glass</Text>
            <Text style={{ color: "#fff", fontSize: 14 }}>{glasses} of {goal}</Text>
          </View>
        </PressScale>
      </View>
    </View>
  );
}
