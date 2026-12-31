import { useEffect, useState } from "react";
import { View } from "react-native";
import { Text } from "@/components/Text";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { onRefused, type Op } from "@/lib/outbox";

const WHAT: Partial<Record<Op["kind"], string>> = {
  "reserve.set": "Your trek slot didn't save. Please try again.",
  "follow.set": "That didn't save. Please try again.",
  "weight.upsert": "Your weight didn't reach the gym. Please log it again.",
};

/** Changes show straight away; this is the honest part when one of them is refused. */
export function RefusedToast() {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => onRefused((op) => setText(WHAT[op.kind] ?? "Something didn't save. Please try again.")), []);
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(() => setText(null), 5000);
    return () => clearTimeout(t);
  }, [text]);
  if (!text) return null;
  return (
    <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(160)} pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, bottom: insets.bottom + 96 }}>
      <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ backgroundColor: "#ffffff", borderRadius: 22, paddingHorizontal: 18, paddingVertical: 15 }}>
        <Text style={{ color: "#121316", fontSize: 15, fontWeight: "700" }}>{text}</Text>
      </View>
    </Animated.View>
  );
}
