import { Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text } from "@/components/Text";
import { BodyFigure } from "@/components/BodyFigure";
import { DrinkBar } from "@/components/DrinkBar";
import { litOn } from "@/lib/body";
import { useLifts } from "@/lib/lifts";
import { useBookings } from "@/state/bookings";
import { useDay } from "@/state/day";
import { today } from "@/state/session";

/** Home: today's body. Drink right here and watch it fill; tap the body for the rest. */
export function BodyCard() {
  const router = useRouter();
  const t = today();
  const { waterMl, waterGoal, glassMl, addGlass, removeGlass } = useDay();
  const { attendedIn } = useBookings();
  const { book } = useLifts();
  const goal = Math.max(1, Math.round(waterGoal(t) / glassMl));
  const glasses = Math.round(waterMl(t) / glassMl);
  const sets = Object.values(book).reduce((n, l) => n + (l.find((x) => x.date === t)?.sets ?? 0), 0);
  const lit = litOn(book, t, attendedIn(t, t).filter((b) => !b.id.startsWith("seed")).map((b) => b.classId));
  const say = glasses >= goal && sets ? "Full of water and worked hard." : glasses >= goal ? "Full of water. Now make it glow." : sets ? "It glows where you trained." : "Drink and it fills. Train and it glows.";
  const go = (icon: keyof typeof Ionicons.glyphMap, name: string, sub: string, tab: string) => (
    <Pressable onPress={() => router.push(`/body?tab=${tab}` as never)} accessibilityRole="button" accessibilityLabel={`${name}, ${sub}`} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.09)" }, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={18} color="#ffb27a" />
      <View style={{ flex: 1 }}>
        <Text style={{ color: "#fff", fontSize: 14.5, fontWeight: "600" }}>{name}</Text>
        <Text style={{ color: "rgba(255,255,255,0.72)", fontSize: 12.5 }}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={15} color="#fff" />
    </Pressable>
  );
  return (
    <View style={{ marginHorizontal: 16, marginTop: 20, borderRadius: 30, borderCurve: "continuous", overflow: "hidden", backgroundColor: "#1a1e20", padding: 14 }}>
      <LinearGradient pointerEvents="none" colors={["#2b3135", "#1a1e20", "#131516"]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Pressable onPress={() => router.push("/body")} accessibilityRole="button" accessibilityLabel="Open your body today" style={{ width: 138, alignItems: "center" }}>
          <BodyFigure height={276} water={glasses / goal} lit={lit} />
        </Pressable>
        <View style={{ flex: 1, gap: 9 }}>
          <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 21, lineHeight: 26, fontWeight: "600" }}>Your body today</Text>
          <Text accessibilityLiveRegion="polite" style={{ color: "rgba(255,255,255,0.8)", fontSize: 14, lineHeight: 19, marginBottom: 4 }}>{say}</Text>
          {go("barbell", "Train", sets ? `${sets} ${sets === 1 ? "set" : "sets"} today` : "Light it up", "train")}
          {go("calendar", "Your week", "One body a day", "week")}
        </View>
      </View>
      <View style={{ marginTop: 12 }}>
        <DrinkBar glasses={glasses} goal={goal} onAdd={() => void addGlass(t)} onRemove={() => void removeGlass(t)} />
      </View>
    </View>
  );
}
