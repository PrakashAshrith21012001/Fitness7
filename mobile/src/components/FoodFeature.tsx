import { useState } from "react";
import { Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { Food } from "@f7/content";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { GoButton, IconBtn, softShadow } from "@/components/look";
import { HT, hm } from "@/components/hm";
import { draftFromFood } from "@/lib/food-picks";
import { foodPhoto } from "@/lib/photos";
import { fmt } from "@/lib/tracker-day";
import { isDark } from "@/theme/mode";

/** The best match, ready to add: how many, what is in it, one button. */
export function FoodFeature({ food, start, onAdd, onOpen }: { food: Food; start: number; onAdd: (n: number) => void; onOpen: () => void }) {
  const [n, setN] = useState(start);
  const d = draftFromFood(food, n);
  const pic = foodPhoto(food.name);
  const fill = { position: "absolute" as const, left: 0, right: 0, top: 0, bottom: 0 };
  return (
    <View style={[{ borderRadius: 30, borderCurve: "continuous", overflow: "hidden", backgroundColor: hm.card, padding: pic ? 14 : 6, minHeight: 270 }, softShadow]}>
      {pic ? <Image source={pic} style={fill} resizeMode="cover" /> : <LinearGradient colors={isDark() ? ["#4a2c17", "#1e2122"] : ["#ffd9b0", "#fff6ec", "#ffffff"]} start={{ x: 1, y: 0 }} end={{ x: 0.2, y: 1 }} style={fill} />}
      <View style={{ width: pic ? 232 : undefined, borderRadius: 22, padding: 16, backgroundColor: pic ? (isDark() ? "rgba(30,33,34,0.86)" : "rgba(255,246,238,0.88)") : "transparent", flexGrow: 1, justifyContent: "space-between" }}>
        <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${food.name}, details`}>
          <Text numberOfLines={2} style={{ color: hm.ink, fontSize: 25, lineHeight: 29, fontWeight: "600", letterSpacing: -0.4 }}>{food.name}</Text>
          <HT size={14.5} color={hm.sub} style={{ marginTop: 3 }}>{d.portionLabel}</HT>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {([["Protein", d.proteinG], ["Carbs", d.carbsG], ["Fat", d.fatG]] as const).map(([k, v]) => <View key={k} style={{ backgroundColor: isDark() ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)", borderRadius: 14, paddingHorizontal: 11, paddingVertical: 5 }}><HT size={12.5} weight="500">{k} {Math.round(v)} g</HT></View>)}
          </View>
        </Pressable>
        <View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18, marginBottom: 14 }}>
            <IconBtn icon="remove" label="Less" onPress={() => setN(Math.max(0.5, n - (n > 1 ? 1 : 0.5)))} />
            <Text accessibilityLiveRegion="polite" style={{ color: hm.ink, fontSize: 23, fontWeight: "600" }}>{n === 0.5 ? "½" : n}</Text>
            <IconBtn icon="add" label="More" onPress={() => setN(Math.min(12, n < 1 ? 1 : n + 1))} />
          </View>
          <GoButton label={`Add ${fmt(d.kcal)} Cal`} icon="add" onPress={() => onAdd(n)} />
        </View>
      </View>
    </View>
  );
}
