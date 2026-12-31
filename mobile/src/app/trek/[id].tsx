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
import { IconBtn } from "@/components/look";
import { shareText } from "@/components/FitnessShared";
import { trekPhoto } from "@/lib/photos";

/** One trek: the photo ends in the climb itself, then the facts, and one way on. */
export default function TrekDetail() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { byId } = useContent();
  const trek = byId(String(id));
  const { member, toggleReserve } = useSession();
  const reserved = !!(trek && member?.reserved.includes(trek.id));
  const back = () => (router.canGoBack() ? router.back() : router.replace("/treks"));

  if (!trek) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.black, justifyContent: "center", padding: 24 }}>
        <Display size="h2">Trek not found</Display>
        <Body style={{ marginTop: 8 }}>This expedition may have already run. Check the Treks tab for what is coming up.</Body>
        <LimeButton label="Back to treks" variant="soft" onPress={back} style={{ marginTop: 18 }} />
      </View>
    );
  }

  const soldOut = trek.slotsLeft === 0;
  const price = member?.plan ? trek.memberPriceINR : trek.priceINR;
  const H0 = Math.min(560, width * 1.34);
  const days = /2 days/i.test(trek.durationText) ? "2" : "1";
  const fact = (v: string, l: string) => (
    <View style={{ flex: 1 }}>
      <Text numberOfLines={1} style={{ color: colors.white, fontSize: 24, lineHeight: 30, fontWeight: "600" }}>{v}</Text>
      <Text style={{ color: colors.muted, fontSize: 14 }}>{l}</Text>
    </View>
  );
  const head = { color: colors.white, fontSize: 20, lineHeight: 26, fontWeight: "600" as const, marginTop: 26, marginBottom: 12 };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 130 }}>
        <View style={{ height: H0 }}>
          <Image source={trekPhoto(trek)} style={{ width: "100%", height: "100%" }} resizeMode="cover" eager accessibilityIgnoresInvertColors />
          <LinearGradient pointerEvents="none" colors={["rgba(12,20,14,0.72)", "rgba(12,20,14,0.3)", "rgba(12,20,14,0)"]} locations={[0, 0.42, 0.7]} style={StyleSheet.absoluteFill} />
          <View style={{ position: "absolute", top: insets.top + 8, left: 18, right: 18, flexDirection: "row", gap: 10 }}>
            <IconBtn icon="chevron-back" label="Back" onPress={back} />
            <View style={{ flex: 1 }} />
            <IconBtn icon="share-outline" label="Share this trek" onPress={() => void shareText(`${trek.title} with Fitness 7, ${longDate(trek.date)}. ${trek.distanceKm} km, ${trek.durationText}. https://fitness7gym.in/treks`)} />
          </View>
          <View style={{ position: "absolute", top: insets.top + 74, left: 22, right: 22 }}>
            <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 42, lineHeight: 45, fontWeight: "600", letterSpacing: -1.2 }}>{trek.title}</Text>
            <Text style={{ color: "#fff", fontSize: 16, marginTop: 8, fontWeight: "500" }}>{trek.location}, in {daysUntil(trek.date)} days</Text>
          </View>
          <Climb width={width} fill={colors.surface} height={trek.altitudeM} />
        </View>
        <View style={{ paddingHorizontal: 22 }}>
          <Text style={{ color: colors.muted, fontSize: 16.5, lineHeight: 24 }}>{trek.summary}</Text>
          <View style={{ flexDirection: "row", marginTop: 20 }}>
            {fact(days, days === "1" ? "day" : "days")}{fact(String(trek.distanceKm), "km on foot")}{fact(trek.difficulty === "Challenging" ? "Hard" : trek.difficulty, "level")}
          </View>
          <Text style={head}>When and where</Text>
          <Text style={{ color: colors.white, fontSize: 16, lineHeight: 23 }}>{longDate(trek.date)}. {trek.durationText}</Text>
          <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 23, marginTop: 2 }}>Meet at {trek.meetingPoint}</Text>
          <Text style={head}>Included</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {trek.includes.map((x) => <View key={x} style={{ backgroundColor: colors.surface2, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 }}><Text style={{ color: colors.white, fontSize: 14.5, fontWeight: "500" }}>{x}</Text></View>)}
          </View>
          <Text style={head}>On the way</Text>
          {trek.highlights.map((x) => (
            <View key={x} style={{ flexDirection: "row", gap: 12, marginBottom: 9 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#ff8127", marginTop: 8 }} />
              <Text style={{ flex: 1, color: colors.white, fontSize: 16, lineHeight: 23 }}>{x}</Text>
            </View>
          ))}
          <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 14 }}>
            {reserved ? `Your place is held. Pay at the desk before ${shortDate(trek.date)} to confirm. The bus leaves from the gym.` : soldOut ? "Fully booked. Join the waitlist and we'll message you if a place opens." : `${trek.slotsLeft} of ${trek.slotsTotal} places left.`}
          </Text>
          {reserved ? (
            <View style={{ gap: 10, marginTop: 14 }}>
              <LimeButton label="Message the trek lead" icon="logo-whatsapp" variant="soft" href={wa.trek(trek)} />
              <LimeButton label="Give up my place" variant="soft" onPress={() => { Haptics.selectionAsync().catch(() => {}); toggleReserve(trek.id); }} />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View style={[{ position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 22, paddingTop: 16, paddingBottom: Math.max(insets.bottom, 12) + 10, flexDirection: "row", alignItems: "center", gap: 14, shadowColor: "#3c4b5a", shadowOpacity: 0.14, shadowRadius: 26, shadowOffset: { width: 0, height: -8 }, elevation: 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.white, fontSize: 27, lineHeight: 32, fontWeight: "600" }}>{inr(price)}</Text>
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 13.5 }}>{member?.plan ? "member price, per person" : `per person, members ${inr(trek.memberPriceINR)}`}</Text>
        </View>
        {reserved ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 54 }}><Ionicons name="checkmark-circle" size={22} color={colors.success} /><Text style={{ color: colors.white, fontSize: 16.5, fontWeight: "600" }}>Place held</Text></View>
        ) : (
          <LimeButton label={soldOut ? "Join the waitlist" : "Pick dates"} onPress={() => (soldOut ? void Linking.openURL(wa.trek(trek)).catch(() => {}) : router.push(`/trek/dates?id=${trek.id}`))} />
        )}
      </View>
    </View>
  );
}

/** The bottom of the photo is the climb itself: up to the top, marked with its height, and down again. */
function Climb({ width, fill, height }: { width: number; fill: string; height: number }) {
  const k = width / 390;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: -1, height: 170 * k }}>
      <Svg width={width} height={170 * k} viewBox="0 0 390 170">
        <Path d="M0,120C40,112 60,98 92,92S130,70 160,62S200,34 232,22S262,40 282,58S330,92 390,104L390,170L0,170Z" fill={fill} />
        <Path d="M0,120C40,112 60,98 92,92S130,70 160,62S200,34 232,22" fill="none" stroke="#ff8127" strokeWidth={3} strokeLinecap="round" />
        <Circle cx={92} cy={92} r={5} fill="#fff" stroke="#ff8127" strokeWidth={2.5} />
        <Circle cx={232} cy={22} r={7} fill="#fff" stroke="#ff8127" strokeWidth={3} />
      </Svg>
      <View style={{ position: "absolute", left: 200 * k, top: -18 * k, backgroundColor: "#fff", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 }}><Text style={{ color: "#212121", fontSize: 14, fontWeight: "600" }}>{groupIndian(height)} m</Text></View>
    </View>
  );
}
