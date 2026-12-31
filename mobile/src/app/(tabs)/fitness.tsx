import { useEffect, useState } from "react";
import { View } from "react-native";
import { Text } from "@/components/Text";
import { IconBtn } from "@/components/look";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useColors } from "@/theme/ThemeProvider";
import { NavyPage, Segmented } from "@/components/cult";
import { FitnessCenter } from "@/components/FitnessCenter";
import { FitnessHome } from "@/components/FitnessHome";
import { FitnessProfile } from "@/components/FitnessProfile";

/** Fitness: at the gym, at home, and your own page. `?tab=profile` opens the last one straight away. */
type Tab = "center" | "home" | "profile";

export default function Fitness() {
  const colors = useColors();
  const router = useRouter();
  const { tab: param } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(param === "profile" ? "profile" : param === "home" ? "home" : "center");
  useEffect(() => {
    if (param === "profile" || param === "home" || param === "center") setTab(param);
  }, [param]);

  const header = (
    <View style={{ paddingHorizontal: 18, paddingBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, paddingBottom: 14 }}>
        <Text accessibilityRole="header" style={{ flex: 1, color: colors.white, fontSize: 29, lineHeight: 34, fontWeight: "600", letterSpacing: -0.4 }}>
          {tab === "profile" ? "My profile" : <>Which workout{"\n"}<Text style={{ color: colors.muted, fontWeight: "400" }}>will you do today?</Text></>}
        </Text>
        <IconBtn icon="search-outline" label="Search classes" onPress={() => router.push("/classes")} />
        {tab === "profile" ? <IconBtn icon="settings-outline" label="Settings" onPress={() => router.push("/settings")} /> : <IconBtn icon="location-outline" label="Where the gym is" onPress={() => router.push("/visit")} />}
      </View>
      <Segmented<Tab>
        items={[
          { id: "center", label: "At the gym" },
          { id: "home", label: "At home" },
          { id: "profile", label: "My profile" },
        ]}
        value={tab}
        onChange={setTab}
      />
    </View>
  );

  return (
    <NavyPage mist="red" scroll={false} header={header} contentStyle={{ flex: 1, paddingBottom: 0 }}>
      {tab === "center" ? <FitnessCenter /> : tab === "home" ? <FitnessHome /> : <FitnessProfile />}
    </NavyPage>
  );
}
