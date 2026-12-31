import { Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "@/components/Text";
import { softShadow } from "@/components/look";
import { useColors, useTheme } from "@/theme/ThemeProvider";
import { addDays, weekStartOf } from "@/state/bookings";
import { today } from "@/state/session";

const D = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** This week: today in orange, a dot under every day you came. Opens the week's activity. */
export function WeekCard({ checkins, streak, done, target, onPress }: { checkins: string[]; streak: number; done: number; target: number; onPress: () => void }) {
  const colors = useColors();
  const { theme } = useTheme();
  const t = today();
  const from = weekStartOf(t);
  const came = new Set(checkins);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`This week, ${done} of ${target} sessions, ${streak} day streak. Open weekly activity`} style={({ pressed }) => [{ marginHorizontal: 16, borderRadius: 26, borderCurve: "continuous", backgroundColor: theme === "dark" ? "rgba(38,43,43,0.86)" : "rgba(255,255,255,0.86)", paddingTop: 13, paddingBottom: 13, paddingHorizontal: 8 }, softShadow, pressed && { opacity: 0.85 }]}>
      <View style={{ flexDirection: "row" }}>
        {D.map((d, i) => {
          const iso = addDays(from, i);
          const on = iso === t;
          return (
            <View key={d} style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 16 }}>{d}</Text>
              <View style={{ width: 38, height: 38, borderRadius: 13, borderCurve: "continuous", overflow: "hidden", alignItems: "center", justifyContent: "center", marginTop: 5 }}>
                {on ? <LinearGradient colors={["#ffa052", "#ff6d10"]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} /> : null}
                <Text style={{ color: on ? "#212121" : iso < t ? colors.muted : colors.white, fontSize: 16, fontWeight: "600" }}>{Number(iso.slice(8))}</Text>
              </View>
              <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 4, backgroundColor: came.has(iso) ? "#ff8127" : "transparent" }} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: 9 }}>
        <Text style={{ color: colors.muted, fontSize: 13.5 }}><Text style={{ color: colors.white, fontWeight: "600" }}>{done} of {target}</Text> sessions this week</Text>
        <Text style={{ color: colors.muted, fontSize: 13.5 }}><Text style={{ color: colors.white, fontWeight: "600" }}>{streak}</Text> day streak</Text>
      </View>
    </Pressable>
  );
}
