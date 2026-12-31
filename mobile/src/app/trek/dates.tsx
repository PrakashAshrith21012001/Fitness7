import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inr, longDate, waLink } from "@f7/content";
import { Text } from "@/components/Text";
import { LimeButton, Body, Card } from "@/components/ui";
import { IconBtn, Mist, PageHead } from "@/components/look";
import { useColors } from "@/theme/ThemeProvider";
import { useContent } from "@/state/content";
import { useSession } from "@/state/session";
import { addDays } from "@/state/bookings";

/** Dates are whole trips: one tap picks every day of it. One place can be held in the app; more than one goes to the gym on WhatsApp. */
export default function PickDates() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { upcoming, byId } = useContent();
  const { member, toggleReserve } = useSession();
  const [pick, setPick] = useState(String(id));
  const [n, setN] = useState(1);
  const trek = byId(pick) ?? upcoming[0];
  const [month, setMonth] = useState((trek?.date ?? new Date().toISOString()).slice(0, 7));
  // every upcoming trip, by the days it covers: a two-day trek ends on its date
  const trips = useMemo(() => (trek && !upcoming.some((t) => t.id === trek.id) ? [trek, ...upcoming] : upcoming).map((t) => ({ t, days: /2 days/i.test(t.durationText) ? [addDays(t.date, -1), t.date] : [t.date] })), [upcoming, trek]);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/treks"));
  if (!trek) return <View style={{ flex: 1, backgroundColor: colors.black, justifyContent: "center", padding: 24 }}><Body>No treks are open for booking right now.</Body><LimeButton label="Back" variant="soft" onPress={back} style={{ marginTop: 16 }} /></View>;

  const [y, m] = month.split("-").map(Number);
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const count = new Date(y, m, 0).getDate();
  const step = (k: number) => { const d = new Date(y, m - 1 + k, 1, 12); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); };
  const rows = Array.from({ length: Math.ceil((lead + count) / 7) }, (_, r) => Array.from({ length: 7 }, (_, c) => r * 7 + c - lead + 1));
  const mine = trips.find((x) => x.t.id === trek.id)?.days ?? [trek.date];
  const isMember = !!member?.plan;
  const each = isMember ? trek.memberPriceINR : trek.priceINR;
  const hold = isMember && n === 1 && !member!.reserved.includes(trek.id);
  const max = Math.max(1, Math.min(6, trek.slotsLeft));
  const act = () => {
    if (hold) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toggleReserve(trek.id);
      back();
      return;
    }
    Linking.openURL(waLink(`Hi Fitness 7! I want to book ${n} place${n === 1 ? "" : "s"} on ${trek.title}, ${longDate(trek.date)}.\n\nName: ${member?.name ?? ""}\nPhone: ${member?.phone ?? ""}\nMember: ${isMember ? "yes" : "no"}`)).catch(() => {});
  };
  const small = (label: string, sub: string, right: React.ReactNode) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 20, paddingHorizontal: 6 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.white, fontSize: 17, lineHeight: 22, fontWeight: "600" }}>{label}</Text>
        <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 19 }}>{sub}</Text>
      </View>
      {right}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Mist tone="orange" />
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 18 }}><IconBtn icon="chevron-back" label="Back" onPress={back} style={{ alignSelf: "flex-start" }} /></View>
      <PageHead title="Pick your trek" sub={trek.title} style={{ paddingTop: 16 }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 140 }}>
        <Card style={{ padding: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Text style={{ flex: 1, color: colors.white, fontSize: 20, fontWeight: "600", paddingLeft: 6 }}>{new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</Text>
            <IconBtn icon="chevron-back" label="Month before" onPress={() => step(-1)} />
            <IconBtn icon="chevron-forward" label="Month after" onPress={() => step(1)} />
          </View>
          <View style={{ flexDirection: "row" }}>{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <Text key={i} style={{ flex: 1, textAlign: "center", color: colors.muted, fontSize: 13 }}>{d}</Text>)}</View>
          {rows.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", marginTop: 4 }}>
              {r.map((d, c) => {
                const iso = d > 0 && d <= count ? `${month}-${String(d).padStart(2, "0")}` : "";
                const trip = iso ? trips.find((x) => x.days.includes(iso)) : undefined;
                const on = !!iso && mine.includes(iso);
                const [a, z] = trip ? [trip.days[0] === iso, trip.days.at(-1) === iso] : [false, false];
                return (
                  <Pressable key={c} disabled={!trip} onPress={() => { Haptics.selectionAsync().catch(() => {}); setPick(trip!.t.id); }} accessibilityRole={trip ? "button" : undefined} accessibilityLabel={trip ? `${trip.t.title}, ${longDate(trip.t.date)}, ${trip.t.slotsLeft} places left` : undefined} accessibilityState={trip ? { selected: on } : undefined} style={{ flex: 1, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: on ? "#ff8127" : trip ? colors.surface2 : "transparent", borderTopLeftRadius: a ? 22 : 0, borderBottomLeftRadius: a ? 22 : 0, borderTopRightRadius: z ? 22 : 0, borderBottomRightRadius: z ? 22 : 0 }}>
                    <Text style={{ color: on ? "#212121" : trip ? colors.white : colors.muted, opacity: trip ? 1 : 0.85, fontSize: 16, fontWeight: trip ? "700" : "500" }}>{iso ? d : ""}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
          <Text style={{ color: colors.muted, fontSize: 14, marginTop: 10, paddingLeft: 6 }}>One tap picks the whole trip. {trek.slotsLeft} places left.</Text>
        </Card>
        {small("Trekkers", `${inr(each)} each${isMember ? ", member price" : `, members ${inr(trek.memberPriceINR)}`}`, (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <IconBtn icon="remove" label="One less" onPress={() => setN(Math.max(1, n - 1))} />
            <Text accessibilityLiveRegion="polite" style={{ color: colors.white, fontSize: 22, fontWeight: "600", minWidth: 16, textAlign: "center" }}>{n}</Text>
            <IconBtn icon="add" label="One more" onPress={() => setN(Math.min(max, n + 1))} />
          </View>
        ))}
        {small("Leaves from the gym", trek.includes.slice(0, 2).join(", ") + " included", <Text style={{ color: colors.white, fontSize: 17, fontWeight: "600" }}>{/\d{1,2}:\d{2} [AP]M/.exec(trek.meetingPoint)?.[0] ?? ""}</Text>)}
        {isMember && n > 1 ? <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 18, paddingHorizontal: 6 }}>The member price is for you. If someone with you isn't a member, the gym will confirm the total.</Text> : null}
      </ScrollView>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 22, paddingTop: 16, paddingBottom: Math.max(insets.bottom, 12) + 10, flexDirection: "row", alignItems: "center", gap: 14, shadowColor: "#3c4b5a", shadowOpacity: 0.14, shadowRadius: 26, shadowOffset: { width: 0, height: -8 }, elevation: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.white, fontSize: 27, lineHeight: 32, fontWeight: "600" }}>{inr(each * n)}</Text>
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 13.5 }}>{n} place{n === 1 ? "" : "s"}, {hold ? "pay at the desk" : "book on WhatsApp"}</Text>
        </View>
        <LimeButton label={hold ? "Hold my place" : `Book ${n} place${n === 1 ? "" : "s"}`} onPress={act} />
      </View>
    </View>
  );
}
