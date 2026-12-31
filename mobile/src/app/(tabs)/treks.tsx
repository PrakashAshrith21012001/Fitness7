import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, TextInput } from "@/components/Text";
import { Image } from "@/components/Img";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { inr, memberPlansCopy, telLink, wa, type Trek, type TrekDifficulty } from "@f7/content";
import { OnPhoto, useColors } from "@/theme/ThemeProvider";
import { useContent } from "@/state/content";
import { Chip, CultButton, H, NavyPage, P, Pane, SectionHead, T } from "@/components/cult";
import { Glass, PressScale } from "@/components/motion";
import { IconBtn, Mist, PageHead } from "@/components/look";
import { GAP, GhostSmall, PickerHead, QuickLinks, SCREEN_W, Scrim } from "@/components/FitnessShared";
import { gymPhotos, photo, trekPhoto } from "@/lib/photos";

/** Treks: the next one fills the screen, then kinds of trek, prices, and every other date. */

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const opensOn = (iso: string) => {
  const d = new Date(iso + "T12:00:00");
  return `${d.getDate()} ${MON[d.getMonth()]}`;
};
/** Rough road distance from Dharmapuri — the "slightly far" split. */
const farKm = (t: Trek) => {
  const l = t.location.toLowerCase();
  if (l.includes("dharmapuri")) return 25;
  if (l.includes("salem") || l.includes("yercaud")) return 70;
  if (l.includes("namakkal") || l.includes("kolli")) return 115;
  if (l.includes("nilgiri") || l.includes("kotagiri")) return 260;
  return 80;
};
type Kind = "day" | "night" | "ridge";
const kindOf = (t: Trek): Kind => (/night/i.test(t.title + t.durationText) ? "night" : /ridge|2 days/i.test(t.title + t.durationText) ? "ridge" : "day");

export default function Treks() {
  const colors = useColors();
  const router = useRouter();
  const { upcoming } = useContent();
  const [diff, setDiff] = useState<TrekDifficulty | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [q, setQ] = useState("");

  const list = useMemo(
    () => upcoming.filter((t) => (!diff || t.difficulty === diff) && (!kind || kindOf(t) === kind) && (!q.trim() || `${t.title} ${t.location}`.toLowerCase().includes(q.trim().toLowerCase()))),
    [upcoming, diff, kind, q],
  );
  const near = list.filter((t) => farKm(t) <= 100);
  const far = list.filter((t) => farKm(t) > 100);

  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const star = upcoming[0];

  return (
    <NavyPage top={false} mist="none">
      {/* ---------- the next trek, its name behind the hills ---------- */}
      {star ? <NextTrek trek={star} height={Math.max(640, Math.min(height, 960))} top={insets.top} onOpen={() => router.push(`/trek/${star.id}`)} onPlace={() => router.push("/visit")} /> : <View style={{ paddingTop: insets.top + 8 }}><Mist tone="orange" /><PageHead title="Treks" sub="The next date is being planned. Ask us on WhatsApp and we will tell you first." /></View>}

      {/* ---------- Try for Free ---------- */}
      <View style={{ paddingHorizontal: 16, marginTop: 26 }}>
        <H size={20}>What kind of trek?</H>
        <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: 12 }}>
          {([
            ["day", "sunny-outline", "day\ntrek", colors.gold],
            ["night", "moon-outline", "night\ntrek", "#7aa2ff"],
            ["ridge", "trail-sign-outline", "ridge\nwalk", colors.success],
          ] as const).map(([k, icon, label, tint]) => (
            <Pressable key={k} onPress={() => setKind((v) => (v === k ? null : k))} accessibilityRole="button" accessibilityState={{ selected: kind === k }} accessibilityLabel={label.replace("\n", " ")} style={{ width: 90, alignItems: "center", gap: 8 }}>
              <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 2, borderColor: kind === k ? "#ff8127" : "transparent", alignItems: "center", justifyContent: "center" }}>
                <Ionicons name={icon} size={26} color={tint} />
              </View>
              <Text style={{ color: kind === k ? colors.white : colors.muted, fontSize: 11, lineHeight: 14, textAlign: "center" }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* ---------- Need help ---------- */}
      <View style={{ paddingHorizontal: 16, marginTop: GAP }}>
        <Pane onPress={() => Linking.openURL(telLink()).catch(() => {})} accessibilityLabel="Request a callback" style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "rgba(255,255,255,0.1)" }}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="call-outline" size={20} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <P>Need help?</P>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
              <Text style={{ color: colors.white, fontWeight: "600", fontSize: 15 }}>Ask for a call back</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.white} />
            </View>
          </View>
        </Pane>
      </View>

      {/* ---------- plan rows ---------- */}
      <View style={{ paddingHorizontal: 16, marginTop: GAP }}>
        <H size={20} style={{ marginBottom: 12 }}>All treks · every month</H>
        <View style={{ gap: 10 }}>
          {memberPlansCopy.items.slice(0, 2).map((p) => (
            <PlanRow key={p.id} id={p.id} name={p.name} sub={p.id === "annual" ? "One free trek a year, member price on every other trek" : "Member price on every trek, transport from the gym"} price={p.price} note={p.note} photoName="trek" />
          ))}
        </View>
        <H size={20} style={{ marginTop: GAP, marginBottom: 12 }}>One trek at a time</H>
        <View style={{ gap: 10 }}>
          <PlanRow id="monthly" name="F7 pass PLAY" sub="Monthly members join any trek at the member price" price="₹1,200 / month*" note="onwards" photoName="gym-floor" />
          <PlanRow id="home" name="Guest trekker" sub="Not a member yet? Book a single trek at the guest price" price={`${inr(upcoming[0]?.priceINR ?? 1400)}*`} note="per trek" photoName="cardio" />
        </View>
      </View>

      {/* ---------- Centers near You → treks ---------- */}
      <View style={{ marginTop: GAP }}>
        <PickerHead prefix="Treks near" word="You" onWord={() => router.push("/visit")} onMore={() => router.push(`/trek/${upcoming[0]?.id ?? ""}`)} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {(["Easy", "Moderate", "Challenging"] as TrekDifficulty[]).map((d) => (
            <Chip key={d} label={d} on={diff === d} onPress={() => setDiff((v) => (v === d ? null : d))} />
          ))}
        </ScrollView>
        <View style={{ marginHorizontal: 16, marginTop: 12, height: 46, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12 }}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search for a trek near you" placeholderTextColor={colors.muted} accessibilityLabel="Search treks" style={{ flex: 1, color: colors.white, fontSize: 14, height: 44 }} />
          {q ? (
            <Pressable onPress={() => setQ("")} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 14, gap: 14 }}>
          {near.map((t) => <TrekCard key={t.id} trek={t} />)}
          {near.length === 0 && far.length === 0 ? (
            <Pane>
              <T>No treks match</T>
              <P style={{ marginTop: 2 }}>Clear the filters or ask us on WhatsApp for the next date.</P>
              <CultButton label="Ask on WhatsApp" variant="ghost" small full={false} onPress={() => Linking.openURL(wa.general()).catch(() => {})} style={{ marginTop: 12 }} />
            </Pane>
          ) : null}
        </View>
        {far.length ? (
          <View style={{ paddingHorizontal: 16, marginTop: GAP, gap: 14 }}>
            <H size={20} style={{ textAlign: "center" }}>Slightly far from your place</H>
            {far.map((t) => <TrekCard key={t.id} trek={t} />)}
          </View>
        ) : null}
      </View>

      {/* ---------- Explore all treks ---------- */}
      <View style={{ marginTop: GAP }}>
        <SectionHead title="Explore all treks" onMore={() => Linking.openURL(wa.general()).catch(() => {})} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
          {upcoming.map((t) => (
            <PressScale key={t.id} onPress={() => router.push(`/trek/${t.id}`)} accessibilityRole="button" accessibilityLabel={t.title} style={{ width: 210, height: 300, borderRadius: 22, overflow: "hidden", backgroundColor: colors.surface2 }}>
              <Image source={trekPhoto(t)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
              <Scrim strength={0.85} />
              <OnPhoto>
              <View style={{ position: "absolute", left: 0, right: 0, bottom: 18, alignItems: "center", paddingHorizontal: 12 }}>
                <Text style={{ color: "#fff", fontSize: 24, fontWeight: "600", textAlign: "center" }} numberOfLines={2}>{t.title.split(" ").slice(0, 2).join(" ")}</Text>
                <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: 13.5, marginTop: 6 }}>{t.difficulty}, {t.distanceKm} km</Text>
                <GhostSmall label="Explore" onPress={() => router.push(`/trek/${t.id}`)} style={{ marginTop: 14 }} />
              </View>
              </OnPhoto>
            </PressScale>
          ))}
        </ScrollView>
      </View>

      <QuickLinks />
    </NavyPage>
  );
}

function PlanRow({ id, name, sub, price, note, photoName }: { id: string; name: string; sub: string; price: string; note: string; photoName: string }) {
  const colors = useColors();
  const router = useRouter();
  return (
    <Pane onPress={() => router.push(`/upgrade/${id}`)} accessibilityLabel={`${name}, ${price}`} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
      <View style={{ width: 62, height: 62, borderRadius: 31, overflow: "hidden", backgroundColor: colors.surface2 }}>
        <Image source={photo(photoName)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
      </View>
      <View style={{ flex: 1 }}>
        <T>{name}</T>
        <P numberOfLines={2} style={{ marginTop: 2 }}>{sub}</P>
        <Text style={{ color: colors.white, fontWeight: "600", fontSize: 13, marginTop: 6 }}>
          {price} <Text style={{ color: colors.muted, fontWeight: "400", fontSize: 11.5 }}>{note}</Text>
        </Text>
      </View>
    </Pane>
  );
}

function TrekCard({ trek }: { trek: Trek }) {
  const colors = useColors();
  const router = useRouter();
  const open = () => router.push(`/trek/${trek.id}`);
  return (
    <Pane padding={0} style={{ overflow: "hidden", width: SCREEN_W - 32 }}>
      <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={trek.title} style={{ height: 210 }}>
        <Image source={trekPhoto(trek)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
        <View style={{ position: "absolute", top: 12, left: 12, right: 12, flexDirection: "row", justifyContent: "space-between" }}>
          {[trek.difficulty, opensOn(trek.date)].map((x) => <View key={x} style={{ backgroundColor: "rgba(20,18,16,0.62)", paddingHorizontal: 13, paddingVertical: 7, borderRadius: 16 }}><Text style={{ color: "#fff", fontSize: 13.5, fontWeight: "600" }}>{x}</Text></View>)}
        </View>
      </Pressable>
      <View style={{ padding: 14 }}>
        <T numberOfLines={1}>{trek.title}</T>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
          <Ionicons name="location-outline" size={12} color={colors.muted} />
          <P>{trek.distanceKm} km, {trek.location}</P>
        </View>
        <P style={{ marginTop: 4 }}>Members {inr(trek.memberPriceINR)}, guests {inr(trek.priceINR)}. {trek.slotsLeft} places left.</P>
      </View>
      <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 14, paddingBottom: 14 }}>
        <CultButton label="Ask on WhatsApp" variant="dark" small onPress={() => Linking.openURL(wa.trek(trek)).catch(() => {})} style={{ flex: 1 }} />
        <CultButton label="See the trek" small onPress={open} style={{ flex: 1 }} />
      </View>
    </Pane>
  );
}

function NextTrek({ trek, height, top, onOpen, onPlace }: { trek: Trek; height: number; top: number; onOpen: () => void; onPlace: () => void }) {
  const { width } = useWindowDimensions();
  const own = !!trek.image && /^https?:/.test(trek.image); // the owner's cover has no cut-out hills, so its name simply sits on top
  const name = trek.title.split(" ")[0];
  const w = Math.max(width, height * 0.8);
  const box = { position: "absolute" as const, top: 0, left: (width - w) * 0.62, width: w, height: w * 1.25 };
  const days = /2 days/i.test(trek.durationText) ? "2" : "1";
  const fact = (v: string, l: string) => <Text style={{ color: "#fff", fontSize: 15 }}><Text style={{ fontSize: 20, fontWeight: "600" }}>{v}</Text> {l}</Text>;
  return (
    <View style={{ height, overflow: "hidden", backgroundColor: "#1a1512", borderBottomLeftRadius: 36, borderBottomRightRadius: 36 }}>
      <Image source={own ? trekPhoto(trek) : photo("treks-hero")} style={own ? { position: "absolute", width, height } : box} resizeMode="cover" eager accessibilityIgnoresInvertColors />
      <Text style={{ position: "absolute", top: w * 1.25 * 0.4 - 134, left: 0, right: 0, textAlign: "center", color: "#fff", fontSize: 16, fontWeight: "500" }}>{trek.title.replace(name, "").trim() || "Trek"}, {trek.altitudeM.toLocaleString("en-IN")} m</Text>
      <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ position: "absolute", top: w * 1.25 * 0.4 - 112, left: 14, right: 14, textAlign: "center", color: "#fff", fontWeight: "600", fontSize: Math.min(104, (width - 28) / (name.length * 0.475)), lineHeight: 118, letterSpacing: -3 }}>{name}</Text>
      {own ? null : <Image source={photo("treks-front")} style={box} resizeMode="cover" eager accessibilityIgnoresInvertColors />}
      <LinearGradient pointerEvents="none" colors={["rgba(10,14,30,0.35)", "rgba(10,14,30,0)", "rgba(20,14,8,0)", "rgba(20,14,8,0.62)"]} locations={[0, 0.2, 0.6, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <OnPhoto>
        <View style={{ paddingTop: top + 10, paddingHorizontal: 18, flexDirection: "row", justifyContent: "space-between" }}>
          <Glass onPhoto radius={22} style={{ height: 44, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Ionicons name="location-outline" size={17} color="#fff" />
            <Text style={{ color: "#fff", fontSize: 15, fontWeight: "500" }}>{trek.location}</Text>
          </Glass>
          <IconBtn glass icon="navigate-outline" label="Where we meet" onPress={onPlace} />
        </View>
        <View style={{ position: "absolute", left: 14, right: 14, bottom: 112 }}>
          <Glass onPhoto radius={32} intensity={36} style={{ padding: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 10, paddingBottom: 14 }}>
              {fact(days, days === "1" ? "day" : "days")}{fact(String(trek.distanceKm), "km")}{fact(String(trek.slotsLeft), "places left")}
            </View>
            <PressScale onPress={onOpen} accessibilityRole="button" accessibilityLabel={`See the trek, ${trek.title}`} style={{ height: 56, borderRadius: 28, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 }}>
              <Text style={{ color: "#212121", fontSize: 17, fontWeight: "600" }}>See the trek</Text>
              <Ionicons name="arrow-forward" size={18} color="#212121" />
            </PressScale>
          </Glass>
        </View>
      </OnPhoto>
    </View>
  );
}
