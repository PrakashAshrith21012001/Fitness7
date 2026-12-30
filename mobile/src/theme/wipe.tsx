import { useState } from "react";
import { useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";

/** The new colour spreads out in a circle, the screen changes underneath, and the circle clears. */
export function useWipe() {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const s = useSharedValue(0);
  const o = useSharedValue(1);
  const [color, setColor] = useState<string | null>(null);
  const size = Math.hypot(width, height) * 2;
  const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  const run = (apply: () => void, to: string) => {
    if (still) return apply();
    const clear = () => setColor(null);
    const swap = () => {
      apply();
      o.value = withTiming(0, { duration: 220 }, () => runOnJS(clear)());
    };
    setColor(to);
    s.value = 0;
    o.value = 1;
    s.value = withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }, () => runOnJS(swap)());
  };
  const overlay = color ? <Animated.View pointerEvents="none" style={[{ position: "absolute", left: width / 2 - size / 2, top: height / 2 - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} /> : null;
  return { overlay, run };
}
