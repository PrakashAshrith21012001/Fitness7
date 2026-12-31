import { useRef } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-worklets";
import * as Haptics from "expo-haptics";
import { Text } from "@/components/Text";

/** A wide glass bar: drag anywhere on it. The filled part is the value. */
export function GlassSlider({ label, value, min, max, step, text, onChange }: { label: string; value: number; min: number; max: number; step: number; text: string; onChange: (v: number) => void }) {
  const w = useRef(1);
  const from = useRef(value);
  const now = useRef(value);
  now.current = value;
  const set = (v: number) => {
    const n = Math.max(min, Math.min(max, Math.round(v / step) * step));
    if (n !== now.current) { now.current = n; Haptics.selectionAsync().catch(() => {}); onChange(n); }
  };
  const begin = () => { from.current = now.current; };
  const move = (dx: number) => set(from.current + (dx / w.current) * (max - min));
  const pan = Gesture.Pan().activeOffsetX([-4, 4]).failOffsetY([-14, 14]).onStart(() => { runOnJS(begin)(); }).onUpdate((e) => { runOnJS(move)(e.translationX); });
  const part = (value - min) / (max - min);
  return (
    <GestureDetector gesture={pan}>
      <View onLayout={(e) => { w.current = e.nativeEvent.layout.width; }} accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === "increment" ? step : -step))} style={{ height: 60, borderRadius: 30, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 22 }}>
        <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${34 + part * 66}%`, borderRadius: 30, backgroundColor: "rgba(255,255,255,0.24)", alignItems: "flex-end", justifyContent: "center", paddingRight: 13 }}>
          <View style={{ width: 3, height: 20, borderRadius: 2, backgroundColor: "#fff" }} />
        </View>
        <Text style={{ color: "#fff", fontSize: 17, fontWeight: "600", userSelect: "none" }}>{label}</Text>
        <Text style={{ color: "#fff", fontSize: 17, fontWeight: "600", userSelect: "none" }}>{text}</Text>
      </View>
    </GestureDetector>
  );
}
