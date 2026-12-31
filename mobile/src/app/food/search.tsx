import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { Text, TextInput } from "@/components/Text";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isMealSlot, searchFood, warmFoodSearch, type MealSlot, type SearchHit } from "@f7/content";
import { today } from "@/state/session";
import { useFood } from "@/state/food";
import { HT, hm, hmShadow, tap } from "@/components/hm";
import { RecentList } from "@/components/extras";
import { FoodFeature } from "@/components/FoodFeature";
import { Mist } from "@/components/look";
import { draftFromFood } from "@/lib/food-picks";
import { useRecents } from "@/lib/recents";

/**
 * Food search — type-ahead over ~2,000 foods and plates, on the phone.
 * Rows show the name with what you typed in bold and a chevron; tapping
 * opens the food page (quantity, measure, macros, Add).
 */
export default function FoodSearch() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ meal?: string; date?: string; q?: string }>();
  const { defaultSlot, history, recentIds, addItems } = useFood();
  const slot: MealSlot = isMealSlot(params.meal) ? params.meal : defaultSlot();
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today();
  const [q, setQ] = useState(params.q ?? "");
  const past = useRecents("food");

  useEffect(() => {
    warmFoodSearch();
  }, []);

  const res = useMemo(() => (q.trim().length ? searchFood(q, { limit: 30, slot, history, recent: recentIds }) : null), [q, slot, history, recentIds]);
  const top = q.trim().length > 1 && res?.hits[0]?.food ? res.hits[0].food : null;
  const dq = date !== today() ? `&date=${date}` : "";
  const qty = res && (res.qty || res.unitWord) ? `&qty=${res.qty ?? 1}${res.unitWord ? `&unit=${encodeURIComponent(res.unitWord)}` : ""}` : "";

  const open = (h: SearchHit) => {
    tap();
    past.keep(q);
    if (h.kind === "combo") router.push(`/food/item?combo=${h.id}&meal=${slot}${dq}${qty}&from=search` as never);
    else router.push(`/food/item?id=${h.id}&meal=${slot}${dq}${qty}&from=search` as never);
  };

  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1 && !/^\d/.test(w));
  const bold = (name: string) => {
    const lower = name.toLowerCase();
    const marks: [number, number][] = [];
    for (const w of words) {
      const i = lower.indexOf(w);
      if (i >= 0) marks.push([i, i + w.length]);
    }
    if (!marks.length) return <Text style={{ color: hm.ink }}>{name}</Text>;
    marks.sort((a, b) => a[0] - b[0]);
    const out: React.ReactNode[] = [];
    let at = 0;
    marks.forEach(([s, e], k) => {
      if (s < at) return;
      if (s > at) out.push(<Text key={`n${k}`} style={{ color: hm.ink }}>{name.slice(at, s)}</Text>);
      out.push(<Text key={`b${k}`} style={{ color: hm.ink, fontWeight: "700" }}>{name.slice(s, e)}</Text>);
      at = e;
    });
    if (at < name.length) out.push(<Text key="tail" style={{ color: hm.ink }}>{name.slice(at)}</Text>);
    return out;
  };

  return (
    <View style={{ flex: 1, backgroundColor: hm.bg }}>
      <Mist tone="orange" height={240} />
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 12, paddingBottom: 8, flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, height: 50, borderRadius: 25, backgroundColor: hm.card, paddingHorizontal: 18 }}>
          <Ionicons name="search" size={18} color={hm.sub} />
          <TextInput
            value={q}
            onChangeText={setQ}
            autoFocus
            placeholder="Search by Food Name/Dish"
            placeholderTextColor={hm.faint}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Search food"
            style={{ flex: 1, fontSize: 16, color: hm.ink, height: 46, outlineWidth: 0 }}
          />
          {q ? (
            <Pressable onPress={() => setQ("")} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={hm.faint} />
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Cancel" hitSlop={8}>
          <HT size={15} color={hm.ink}>Cancel</HT>
        </Pressable>
      </View>

      <FlatList
        data={(res?.hits ?? []).slice(top ? 1 : 0)}
        keyExtractor={(h) => `${h.kind}:${h.id}`}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={{ height: 9 }} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        ListHeaderComponent={
          <View>
          {res?.didYouMean ? (
            <Pressable onPress={() => setQ(res.didYouMean!)} accessibilityRole="button" accessibilityLabel={`Did you mean ${res.didYouMean}`} style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
              <HT size={13} color={hm.sub}>Did you mean <HT size={13} weight="600" color={hm.teal}>{res.didYouMean}</HT>?</HT>
            </Pressable>
          ) : res?.intent ? (
            <HT size={12} color={hm.sub} style={{ paddingHorizontal: 16, paddingVertical: 8 }}>{res.intent.label}</HT>
          ) : null}
          {top ? (
            <>
              <FoodFeature key={top.id} food={top} start={res?.qty && !res.unitWord ? Math.min(12, res.qty) : 1} onOpen={() => open(res!.hits[0])} onAdd={(n) => { past.keep(q); void addItems([draftFromFood(top, n)], slot, date); router.back(); }} />
              {res!.hits.length > 1 ? <HT size={19} weight="600" style={{ marginTop: 22, marginBottom: 12, marginLeft: 4 }}>More like this</HT> : null}
            </>
          ) : <View style={{ height: 8 }} />}
          </View>
        }
        renderItem={({ item: h }) => {
          const name = h.food?.name ?? h.combo?.name ?? h.id;
          return (
            <Pressable onPress={() => open(h)} accessibilityRole="button" accessibilityLabel={`${name}${h.food?.brand ? `, ${h.food.brand}` : ""}`} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, minHeight: 60, borderRadius: 30, backgroundColor: hm.card }, hmShadow, pressed && { opacity: 0.75 }]}>
              <View style={{ flex: 1, paddingVertical: 10 }}>
                <Text style={{ fontSize: 15.5, fontWeight: "500" }} numberOfLines={1}>{bold(name)}</Text>
                {h.food?.brand ? <HT size={11} color={hm.sub}>{h.food.brand}</HT> : h.kind === "combo" ? <HT size={11} color={hm.sub}>Plate · {h.combo!.parts.length} items</HT> : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={hm.ink2} />
            </Pressable>
          );
        }}
        ListEmptyComponent={
          top ? null : q.trim().length > 1 ? (
            <View style={{ padding: 24, alignItems: "center" }}>
              <HT size={14} color={hm.sub} center>No match for “{q.trim()}”.</HT>
            </View>
          ) : (
            <View>
            <RecentList list={past.list} onPick={setQ} onClear={past.clear} ink={hm.ink} sub={hm.sub} />
            <View style={{ padding: 24 }}>
              <HT size={13} color={hm.sub}>Try “2 idli”, “chicken biryani”, “high protein snacks” or a brand like “Amul”.</HT>
            </View>
            </View>
          )
        }
      />

      {q.trim().length > 1 ? (
        <Pressable onPress={() => router.push(`/food/add?meal=${slot}&text=${encodeURIComponent(q.trim())}` as never)} accessibilityRole="button" accessibilityLabel="Can't find your food? Describe it" style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, paddingBottom: Math.max(insets.bottom, 14), borderTopWidth: 1, borderTopColor: hm.line, backgroundColor: hm.tealSoft }}>
          <HT size={14} weight="500" color={hm.teal} style={{ flex: 1 }}>Can't find your food?</HT>
          <View style={{ width: 24, height: 24, borderRadius: 20, backgroundColor: hm.teal, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="arrow-forward" size={14} color={hm.onDark} />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}
