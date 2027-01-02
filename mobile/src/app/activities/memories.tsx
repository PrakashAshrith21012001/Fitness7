import { useMemo } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { useRouter } from "expo-router";
import { TopBar } from "@/components/look";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useBookings, className, type Memory } from "@/state/bookings";
import { PressScale } from "@/components/motion";
import { photo } from "@/lib/photos";
import { CENTRE, clock, monthYear, shortDay } from "@/components/BookingDates";

/**
 * Memories:  "Sep 2026" month headers and a 2-column grid of 4:3 photo tiles with
 * "{class} / Mon 21 Sep, 8:00 PM, {centre}" under each.
 */
const INK = { bg: "transparent", ink: "#ffffff", muted: "rgba(255,255,255,0.82)", line: "rgba(255,255,255,0.17)", tile: "rgba(255,255,255,0.13)" };

export default function Memories() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { memories } = useBookings();
  const months = useMemo(() => {
    const out: { key: string; items: Memory[] }[] = [];
    for (const m of memories) {
      const key = monthYear(m.date);
      const g = out[out.length - 1];
      if (g && g.key === key) g.items.push(m);
      else out.push({ key, items: [m] });
    }
    return out;
  }, [memories]);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/fitness"));

  return (
    <View style={{ flex: 1, backgroundColor: INK.bg }}>
      <StatusBar style="light" />
      <TopBar top={insets.top} title="Memories" onBack={back} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 32 }}>
        {months.length === 0 ? (
          <View style={{ padding: 20, alignItems: "center" }}>
            <Ionicons name="camera-outline" size={36} color={INK.muted} />
            <Text style={{ color: INK.ink, fontSize: 16, fontWeight: "700", marginTop: 12 }}>No memories yet</Text>
            <Text style={{ color: INK.muted, fontSize: 13, marginTop: 4, textAlign: "center" }}>Every class you attend leaves a photo here.</Text>
          </View>
        ) : null}
        {months.map((mo) => (
          <View key={mo.key}>
            <Text style={{ color: INK.ink, fontSize: 15, fontWeight: "600", marginTop: 16, marginBottom: 10, paddingHorizontal: 4 }}>{mo.key}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {mo.items.map((m) => (
                <PressScale key={m.id} onPress={() => router.push({ pathname: "/activities/memory", params: { id: m.id } })} scale={0.97} accessibilityRole="button" accessibilityLabel={`${className(m.classId)} memory, ${shortDay(m.date)}`} style={{ width: (Math.min(width, 480) - 44) / 2, marginBottom: 8 }}>
                  <View style={{ aspectRatio: 4 / 3, borderRadius: 22, overflow: "hidden", backgroundColor: INK.tile }}>
                    <Image source={photo(m.photo)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
                  </View>
                  <Text style={{ color: INK.ink, fontSize: 14, fontWeight: "600", marginTop: 7 }} numberOfLines={1}>{className(m.classId)}</Text>
                  <Text style={{ color: INK.muted, fontSize: 12.5, lineHeight: 17 }} numberOfLines={2}>
                    {shortDay(m.date)}, {clock(m.time)}, {CENTRE}
                  </Text>
                </PressScale>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
