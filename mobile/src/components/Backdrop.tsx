import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import Animated, { FadeIn } from "react-native-reanimated";

/** The soft landscape behind every page. Blurred once by scripts/backdrops.py, so a phone only ever draws a 5 KB picture. */
const TONE = {
  hills: require("@/assets/backdrop/hills.webp"),
  forest: require("@/assets/backdrop/forest.webp"),
  sea: require("@/assets/backdrop/sea.webp"),
  dusk: require("@/assets/backdrop/dusk.webp"),
  night: require("@/assets/backdrop/night.webp"),
} as const;
export type Tone = keyof typeof TONE;

/** One place for each part of the app: food is green, training is blue, treks are at sunset, writing is at night. First match wins. */
const PLACES: [RegExp, Tone][] = [
  [/^food\/(add|search|item|log|snap|recent|activity|sleep)$|^(chat|checkin|scan)$/, "night"],
  [/^food\/(insights|recipes?|meals|weight)$|^transform$|^plan|^progress$|^squad/, "forest"],
  [/^treks?|^activities|^visit$|^index$/, "dusk"],
  [/^(fitness|store|classes)|^(class|booking|exercise)\/|^body$|^food\/water$/, "sea"],
];
/** `tab` because Home's tab is called "index", and so is the welcome page. */
export const toneFor = (route: string, tab = false): Tone => (tab && route === "index" ? "hills" : PLACES.find(([r]) => r.test(route))?.[1] ?? "hills");

export function Backdrop({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: "#0d242a" }}>
      <Image source={TONE[tone]} style={StyleSheet.absoluteFill} contentFit="fill" cachePolicy="memory-disk" priority="high" accessible={false} />
      <Animated.View entering={FadeIn.duration(340)} style={{ flex: 1 }}>{children}</Animated.View>
    </View>
  );
}
