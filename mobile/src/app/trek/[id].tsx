import { Linking, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { inr, longDate, shortDate, daysUntil, groupIndian, wa } from "@f7/content";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { useContent } from "@/state/content";
import { useColors } from "@/theme/ThemeProvider";
import { useSession } from "@/state/session";
import { Body, Display, LimeButton } from "@/components/ui";
import { IconBtn, Pane, PhotoStack, WhiteBar } from "@/components/look";
import { shareText } from "@/components/FitnessShared";
import { photo, trekPhoto } from "@/lib/photos";

/** One trek: its photo fills the page; the first screen decides, the rest is below. */
export default function TrekDetail() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { byId } = useContent();
  const trek = byId(String(id));
  const { member, toggleReserve } = useSession();
  const reserved = !!(trek && member?.reserved.includes(trek.id));
  const back = () => (router.canGoBack() ? router.back() : router.replace("/treks"));

  if (!trek) {
    return (
      <View style={{ flex: 1, backgroundColor: "transparent", justifyContent: "center", padding: 24 }}>
        <Display size="h2">Trek not found</Display>
        <Body style={{ marginTop: 8 }}>This expedition may have already run. Check the Treks tab for what is coming up.</Body>
        <LimeButton label="Back to treks" variant="soft" onPress={back} style={{ marginTop: 18 }} />
      </View>
    );
  }

  const soldOut = trek.slotsLeft === 0;
  const days = /2 days/i.test(trek.durationText) ? 2 : 1;
  const cut = trek.title.indexOf(" ");
  const head = { color: "#fff", fontSize: 21, lineHeight: 27, fontWeight: "600" as const, marginTop: 26, marginBottom: 12 };
  const go = () => (soldOut ? void Linking.openURL(wa.trek(trek)).catch(() => {}) : router.push(`/trek/dates?id=${trek.id}`));

  return (
    <View style={{ flex: 1, backgroundColor: "#1a1512" }}>
      <StatusBar style="light" />
      <Image source={trek.image && /^https?:/.test(trek.image) ? trekPhoto(trek) : photo("hero-trek")} style={StyleSheet.absoluteFill} resizeMode="cover" eager accessibilityIgnoresInvertColors />
      <LinearGradient pointerEvents="none" colors={["rgba(8,26,40,0.84)", "rgba(20,26,34,0.42)", "rgba(20,16,12,0.16)", "rgba(6,14,18,0.74)"]} locations={[0, 0.3, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        {/* the first screen: the place, and everything needed to decide */}
        <View style={{ minHeight: height, paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom, 12) + 12 }}>
          <View style={{ flexDirection: "row" }}>
            <IconBtn icon="chevron-back" label="Back" onPress={back} />
            <View style={{ flex: 1 }} />
            <IconBtn icon="share-outline" label="Share this trek" onPress={() => void shareText(`${trek.title} with Fitness 7, ${longDate(trek.date)}. ${trek.distanceKm} km, ${trek.durationText}. https://fitness7gym.in/treks`)} />
          </View>
          <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 52, lineHeight: 54, fontWeight: "200", letterSpacing: -1.2, marginTop: 18 }}>{cut > 0 ? <>{trek.title.slice(0, cut)}{"\n"}<Text style={{ fontWeight: "600" }}>{trek.title.slice(cut + 1)}</Text></> : trek.title}</Text>
          <Text style={{ color: "#fff", fontSize: 16, marginTop: 10 }}>{longDate(trek.date)}, in {daysUntil(trek.date)} days</Text>
          <View style={{ flex: 1, minHeight: 150 }} />
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Pane tone="dark" style={{ flex: 1, padding: 16 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={{ color: "#fff", fontSize: 26, fontWeight: "600" }}>{trek.distanceKm}<Text style={{ fontWeight: "300" }}> km</Text></Text>
                  <Ionicons name="trail-sign-outline" size={21} color="#fff" />
                </View>
                <Text style={{ color: "#fff", fontSize: 14, lineHeight: 19, marginTop: 10 }}>{days === 2 ? "Two days" : "One day"}, up to {groupIndian(trek.altitudeM)} metres. {trek.difficulty}.</Text>
              </Pane>
              <Pane tone="dark" style={{ flex: 1, padding: 13 }}>
                <PhotoStack photos={[photo("people-trekker"), photo("hero-trek"), photo("discover-treks")]} size={64} />
                <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600", marginTop: 8, marginLeft: 3 }}>{soldOut ? "Fully booked" : `${trek.slotsLeft} places left`}</Text>
              </Pane>
            </View>
            <Pane tone="blue" style={{ paddingVertical: 15 }}>
              <Text style={{ color: "#fff", fontSize: 24, lineHeight: 29, fontWeight: "300" }}>{member?.plan ? "You pay " : "Members pay "}<Text style={{ fontWeight: "600" }}>{inr(trek.memberPriceINR)}</Text></Text>
              <Text style={{ color: "#fff", fontSize: 14, marginTop: 3 }}>{inr(trek.priceINR)} for guests, per person.</Text>
            </Pane>
            {reserved ? (
              <Pane tone="green" style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 15 }}><Ionicons name="checkmark-circle" size={23} color="#fff" /><Text style={{ flex: 1, color: "#fff", fontSize: 15, lineHeight: 20 }}>Your place is held. Pay at the desk before {shortDate(trek.date)} to confirm.</Text></Pane>
            ) : <WhiteBar center text={soldOut ? "Join the waitlist" : "Hold my place"} onPress={go} />}
          </View>
        </View>

        <Pane tone="dark" radius={32} style={{ marginHorizontal: 12, padding: 20 }}>
          <Text style={{ color: "#fff", fontSize: 16.5, lineHeight: 24 }}>{trek.summary}</Text>
          <Climb width={Math.min(width, 480) - 64} height={trek.altitudeM} />
          <Text style={head}>When and where</Text>
          <Text style={{ color: "#fff", fontSize: 16, lineHeight: 23 }}>{longDate(trek.date)}. {trek.durationText}</Text>
          <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 23, marginTop: 2 }}>{trek.location}. Meet at {trek.meetingPoint}</Text>
          <Text style={head}>Included</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {trek.includes.map((x) => <View key={x} style={{ backgroundColor: colors.surface2, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 }}><Text style={{ color: "#fff", fontSize: 14.5 }}>{x}</Text></View>)}
          </View>
          <Text style={head}>On the way</Text>
          {trek.highlights.map((x) => (
            <View key={x} style={{ flexDirection: "row", gap: 12, marginBottom: 9 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#f4b26a", marginTop: 8 }} />
              <Text style={{ flex: 1, color: "#fff", fontSize: 16, lineHeight: 23 }}>{x}</Text>
            </View>
          ))}
          <View style={{ gap: 10, marginTop: 16 }}>
            {reserved ? <LimeButton label="Message the trek lead" icon="logo-whatsapp" href={wa.trek(trek)} /> : <LimeButton label={soldOut ? "Join the waitlist" : "Hold my place"} onPress={go} />}
            {reserved ? <LimeButton label="Give up my place" variant="soft" onPress={() => { Haptics.selectionAsync().catch(() => {}); toggleReserve(trek.id); }} /> : null}
          </View>
        </Pane>
      </ScrollView>
    </View>
  );
}

/** The climb itself: up to the top, marked with its height, and down again. */
function Climb({ width, height }: { width: number; height: number }) {
  const k = width / 390;
  return (
    <View pointerEvents="none" style={{ height: 128 * k, marginTop: 34 }}>
      <Svg width={width} height={128 * k} viewBox="0 0 390 128">
        <Path d="M0,120C40,112 60,98 92,92S130,70 160,62S200,34 232,22S262,40 282,58S330,92 390,104L390,128L0,128Z" fill="rgba(255,255,255,0.14)" />
        <Path d="M0,120C40,112 60,98 92,92S130,70 160,62S200,34 232,22" fill="none" stroke="#f4b26a" strokeWidth={3.5} strokeLinecap="round" />
        <Circle cx={92} cy={92} r={5} fill="#fff" stroke="#f4b26a" strokeWidth={2.5} />
        <Circle cx={232} cy={22} r={7} fill="#fff" stroke="#f4b26a" strokeWidth={3} />
      </Svg>
      <View style={{ position: "absolute", left: 232 * k - 42, top: -24, width: 84, alignItems: "center", backgroundColor: "#fff", borderRadius: 14, paddingVertical: 4 }}><Text style={{ color: "#15414e", fontSize: 14, fontWeight: "600" }}>{groupIndian(height)} m</Text></View>
    </View>
  );
}
