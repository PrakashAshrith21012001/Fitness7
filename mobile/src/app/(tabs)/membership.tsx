import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inr, plans, trialOffer, wa } from "@f7/content";
import { Text } from "@/components/Text";
import { useColors, useTheme } from "@/theme/ThemeProvider";
import { useSession } from "@/state/session";
import { LimeButton } from "@/components/ui";
import { IconBtn, Mist, PageHead, softShadow } from "@/components/look";

/** Pick a plan, see what is in it, pay from the bar below. */
export default function Membership() {
  const colors = useColors();
  const { theme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { member } = useSession();
  const mine = member?.plan?.id;
  const [pick, setPick] = useState<string>(mine ?? plans.find((p) => p.highlight)?.id ?? plans[0].id);
  const plan = plans.find((p) => p.id === pick) ?? plans[0];
  const months = (period: string) => Number(/(\d+) months/.exec(period)?.[1] ?? 1);
  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Mist tone="orange" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 230 }}>
        <IconBtn icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={{ marginLeft: 18, alignSelf: "flex-start" }} />
        <PageHead title="Membership" sub="No joining fee. The floor, classes, lockers and showers are all included." style={{ paddingTop: 16 }} />
        <View accessibilityRole="radiogroup" style={{ gap: 11, paddingHorizontal: 16 }}>
          {plans.map((p) => {
            const on = p.id === pick;
            const m = months(p.period);
            return (
              <Pressable key={p.id} onPress={() => setPick(p.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${p.name}, ${inr(p.priceINR)} ${p.period}`} style={[{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 80, borderRadius: 26, borderCurve: "continuous", paddingHorizontal: 18, paddingVertical: 14, backgroundColor: on ? (theme === "dark" ? "#3a271a" : "#fff3e6") : colors.surface, borderWidth: 2, borderColor: on ? "#ff8127" : "transparent" }, softShadow]}>
                <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: on ? 0 : 2, borderColor: colors.line, backgroundColor: on ? "#ff8127" : "transparent", alignItems: "center", justifyContent: "center" }}>{on ? <Ionicons name="checkmark" size={17} color="#212121" /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.white, fontSize: 18.5, lineHeight: 24, fontWeight: "600" }}>{p.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 14 }}>{mine === p.id ? "Your plan now" : m > 1 ? `${inr(Math.round(p.priceINR / m))} a month` : p.id === "monthly" ? "Stop any time" : "One coach, just for you"}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ color: colors.white, fontSize: 18.5, lineHeight: 24, fontWeight: "600" }}>{inr(p.priceINR)}</Text>
                  <Text style={{ color: colors.muted, fontSize: 14 }}>{p.period}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={[{ marginHorizontal: 16, marginTop: 14, borderRadius: 26, padding: 20, backgroundColor: colors.surface, gap: 12 }, softShadow]}>
          <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>{plan.summary}</Text>
          {plan.features.map((f) => (
            <View key={f} style={{ flexDirection: "row", gap: 11, alignItems: "center" }}>
              <Ionicons name="checkmark-circle" size={21} color="#19b97f" />
              <Text style={{ flex: 1, color: colors.white, fontSize: 16, lineHeight: 22 }}>{f}</Text>
            </View>
          ))}
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 28 }}>
          <Text style={{ color: colors.white, fontSize: 20, fontWeight: "600" }}>{trialOffer.title}</Text>
          <Text style={{ color: colors.muted, fontSize: 15.5, lineHeight: 22, marginTop: 6 }}>{trialOffer.body}</Text>
          <LimeButton label={trialOffer.cta} variant="soft" href={wa.trial()} style={{ marginTop: 14 }} />
        </View>
      </ScrollView>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 22, paddingTop: 16, paddingBottom: insets.bottom + 100, flexDirection: "row", alignItems: "center", gap: 14, shadowColor: "#3c4b5a", shadowOpacity: 0.14, shadowRadius: 26, shadowOffset: { width: 0, height: -8 }, elevation: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.white, fontSize: 27, lineHeight: 32, fontWeight: "600" }}>{inr(plan.priceINR)}</Text>
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 14 }}>{plan.name}, {plan.period}</Text>
        </View>
        <LimeButton label={mine === plan.id ? "Renew" : "Continue"} onPress={() => router.push({ pathname: "/upgrade/[plan]", params: { plan: plan.id } })} />
      </View>
    </View>
  );
}
