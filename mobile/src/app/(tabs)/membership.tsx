import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inr, plans, trialOffer, wa } from "@f7/content";
import { Text } from "@/components/Text";
import { useColors } from "@/theme/ThemeProvider";
import { useSession } from "@/state/session";
import { LimeButton } from "@/components/ui";
import * as Haptics from "expo-haptics";
import { IconBtn, Pane, PaneFill, WhiteBar } from "@/components/look";
import { Enter } from "@/components/motion";

/** The plan you picked is open at the top; tap another to open it instead. */
export default function Membership() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { member } = useSession();
  const mine = member?.plan?.id;
  const [pick, setPick] = useState<string>(mine ?? plans.find((p) => p.highlight)?.id ?? plans[0].id);
  const plan = plans.find((p) => p.id === pick) ?? plans[0];
  const each = (p: typeof plan) => { const m = Number(/(\d+) months/.exec(p.period)?.[1] ?? 1); return m > 1 ? `${inr(Math.round(p.priceINR / m))} a month` : ""; };
  return (
    <View style={{ flex: 1, backgroundColor: "transparent" }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 120 }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 18 }}>
          <IconBtn icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.push("/scan")} accessibilityRole="button" style={{ height: 44, borderRadius: 22, paddingHorizontal: 17, justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}><Text style={{ color: "#fff", fontSize: 14.5 }}>Scan to check in</Text></Pressable>
        </View>
        <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 43, lineHeight: 47, fontWeight: "200", letterSpacing: -0.8, paddingHorizontal: 18, marginTop: 18 }}>Choose{"\n"}your <Text style={{ fontWeight: "600" }}>plan</Text></Text>
        <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, paddingHorizontal: 18, marginTop: 8 }}>No joining fee. The floor, classes, lockers and showers are all included.</Text>

        <View accessibilityRole="radiogroup" style={{ paddingHorizontal: 16, marginTop: 20, gap: 12 }}>
          {/* the one you picked, opened up */}
          <Enter key={plan.id}>
            <Pane tone="blue" radius={30} style={{ padding: 20 }}>
              <View accessible accessibilityRole="radio" accessibilityState={{ checked: true }} aria-checked accessibilityLabel={`${plan.name}, ${inr(plan.priceINR)} ${plan.period}`}>
                {mine === plan.id || plan.highlight ? <View style={{ alignSelf: "flex-start", height: 32, borderRadius: 16, paddingHorizontal: 13, justifyContent: "center", backgroundColor: "#fff", marginBottom: 12 }}><Text style={{ color: "#15414e", fontSize: 13, fontWeight: "600" }}>{mine === plan.id ? "Your plan now" : "Most popular"}</Text></View> : null}
                <Text style={{ color: "#fff", fontSize: 25, lineHeight: 29, fontWeight: "300" }}>{plan.name}</Text>
                <Text style={{ color: "#fff", fontSize: 40, lineHeight: 46, fontWeight: "600" }}>{inr(plan.priceINR)}</Text>
                <Text style={{ color: "#fff", fontSize: 14.5, lineHeight: 20 }}>{plan.period}{plan.compareAtINR ? `, ${inr(plan.compareAtINR)} before` : ""}{each(plan) ? `. ${each(plan)}` : ""}</Text>
              </View>
              <View style={{ gap: 8, marginTop: 15 }}>
                {plan.features.map((f) => (
                  <View key={f} style={{ minHeight: 44, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "rgba(255,255,255,0.14)", borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" }}>
                    <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}><Ionicons name="checkmark" size={12} color="#17687f" /></View>
                    <Text style={{ flex: 1, color: "#fff", fontSize: 14.5, lineHeight: 19 }}>{f}</Text>
                  </View>
                ))}
              </View>
            </Pane>
          </Enter>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {plans.filter((p) => p.id !== pick).map((p, i) => (
              <Pressable key={p.id} onPress={() => { Haptics.selectionAsync().catch(() => {}); setPick(p.id); }} accessibilityRole="radio" accessibilityState={{ checked: false }} aria-checked={false} accessibilityLabel={`${p.name}, ${inr(p.priceINR)} ${p.period}`} style={({ pressed }) => [{ flexBasis: "46%", flexGrow: 1, borderRadius: 28, padding: 18 }, pressed && { opacity: 0.8 }]}>
                <PaneFill tone={i === 1 ? "green" : "clear"} />
                <Text style={{ color: "#fff", fontSize: p.name.length > 10 ? 19 : 23, lineHeight: 28, fontWeight: "300" }}>{p.name}</Text>
                <Text style={{ color: "#fff", fontSize: 25, lineHeight: 31, fontWeight: "600", marginTop: 3 }}>{inr(p.priceINR)}</Text>
                <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 14 }}>{mine === p.id ? "your plan now" : p.period}</Text>
              </Pressable>
            ))}
          </View>
          <WhiteBar center text={mine === plan.id ? `Renew ${plan.name}` : `Continue with ${plan.name}`} onPress={() => router.push({ pathname: "/upgrade/[plan]", params: { plan: plan.id } })} />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 28 }}>
          <Text style={{ color: colors.white, fontSize: 20, fontWeight: "600" }}>{trialOffer.title}</Text>
          <Text style={{ color: colors.muted, fontSize: 15.5, lineHeight: 22, marginTop: 6 }}>{trialOffer.body}</Text>
          <LimeButton label={trialOffer.cta} variant="soft" href={wa.trial()} style={{ marginTop: 14 }} />
        </View>
      </ScrollView>
    </View>
  );
}
