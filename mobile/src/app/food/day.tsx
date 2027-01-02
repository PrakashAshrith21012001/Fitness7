import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { TextInput } from "@/components/Text";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TRACKER_MEALS, macrosFor, mealIdeas, pct, type MealSlot } from "@f7/content";
import { today } from "@/state/session";
import { useFood, type DraftItem, type FoodEntry } from "@/state/food";
import { useTracker } from "@/state/tracker";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { IconBtn, Pane, WhiteBar } from "@/components/look";
import { ArcRing, Btn, Divider, HMSheet, HT, PlusBtn, Wash, hm, hmShadow, tap } from "@/components/hm";
import { DateSheet, MealPickerSheet, TrackerTabBar, useMealPicker } from "@/components/TrackerKit";
import { foodPhoto } from "@/lib/photos";
import { dayLabel, fmt, useTrackerDay } from "@/lib/tracker-day";
import { SwipeRow } from "@/components/extras";

function toDraft(e: FoodEntry): DraftItem {
  return { name: e.name, foodId: e.foodId, grams: e.grams, portionLabel: e.portionLabel ?? `${e.grams} g`, kcal: e.kcal, proteinG: e.proteinG, carbsG: e.carbsG, fatG: e.fatG, confidence: e.confidence, source: e.source, needsConfirm: false };
}

const MEAL_ICON: Record<MealSlot, keyof typeof Ionicons.glyphMap> = { breakfast: "cafe-outline", morning_snack: "nutrition-outline", lunch: "restaurant-outline", snacks: "leaf-outline", dinner: "moon-outline" };

/**
 * The day in calories: what is eaten and what is left, the three macros, then
 * one pill for each meal. A tap opens the meal: swipe or ⋮ a food, save the
 * plate, or, when it is empty, add an idea in one tap.
 */
export default function DietDay() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today();
  const day = useTrackerDay(date);
  const { remove, replace, addItems } = useFood();
  const { saveMeal } = useTracker();
  const meal = useMealPicker(date);
  const [dateOpen, setDateOpen] = useState(false);
  const [menu, setMenu] = useState<FoodEntry | null>(null);
  const [moving, setMoving] = useState<FoodEntry | null>(null);
  const [saving, setSaving] = useState<MealSlot | null>(null);
  const [mealName, setMealName] = useState("");
  const [more, setMore] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const t = day.totals;
  const q = date !== today() ? `?date=${date}` : "";
  const dq = date !== today() ? `&date=${date}` : "";

  // Deleting is instant and can be taken back for a few seconds, so there is no "are you sure".
  const [removed, setRemoved] = useState<FoodEntry | null>(null);
  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(t);
  }, [removed]);
  const del = (e: FoodEntry) => {
    void remove(e.id);
    setRemoved(e);
  };

  const left = Math.max(0, Math.round(day.targets.kcal - t.kcal));
  const past = t.kcal > day.targets.kcal * 1.1;
  const hour = new Date().getHours();
  const now: MealSlot = hour < 10 ? "breakfast" : hour < 12 ? "morning_snack" : hour < 16 ? "lunch" : hour < 19 ? "snacks" : "dinner";
  const [openMeal, setOpenMeal] = useState<MealSlot | null>(now);
  const macros: [string, number, number, string][] = [
    ["Protein", t.proteinG, day.targets.proteinG, "#7fd0ea"],
    ["Carbs", t.carbsG, day.targets.carbsG, "#c3dc74"],
    ["Fat", t.fatG, day.targets.fatG, "#cdbcf5"],
  ];
  const link = (icon: keyof typeof Ionicons.glyphMap, label: string, go: () => void) => (
    <Pressable key={label} onPress={() => { tap(); go(); }} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 8, height: 44, borderRadius: 22, paddingHorizontal: 16, backgroundColor: hm.card }, hmShadow, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icon} size={17} color={hm.ink} />
      <HT size={14.5} weight="500">{label}</HT>
    </Pressable>
  );

  return (
    <Wash>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 18, paddingBottom: 16 }}>
          <IconBtn icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
          <View style={{ flex: 1 }}>
            <Pressable onPress={() => { tap(); setDateOpen(true); }} accessibilityRole="button" accessibilityLabel={`Date: ${dayLabel(date)}. Change`} hitSlop={6} style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, height: 44, borderRadius: 22, paddingHorizontal: 16, backgroundColor: hm.card, borderWidth: 1, borderColor: hm.line }}>
              <HT size={14.5}>{dayLabel(date)}</HT>
              <Ionicons name="chevron-down" size={13} color={hm.ink} />
            </Pressable>
          </View>
          <IconBtn icon="stats-chart-outline" label="Open insights" onPress={() => router.push(`/food/insights${q}` as never)} />
          <IconBtn icon="ellipsis-horizontal" label="More options" onPress={() => setMore(true)} />
        </View>

        <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 43, lineHeight: 47, fontWeight: "200", letterSpacing: -0.8, paddingHorizontal: 18, marginBottom: 20 }}>Your <Text style={{ fontWeight: "600" }}>food</Text>{"\n"}{date === today() ? "today" : "that day"}</Text>

        <Pane tone="blue" radius={30} onPress={() => router.push(`/food/insights${q}` as never)} label={`${fmt(t.kcal)} of ${fmt(day.targets.kcal)} calories. Open insights`} style={{ marginHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 18, paddingVertical: 18, paddingHorizontal: 20 }}>
          <ArcRing size={98} stroke={11} color="#fff" progress={pct(t.kcal, day.targets.kcal)}>
            <Text style={{ color: "#fff", fontSize: 20, fontWeight: "600" }}>{Math.round(pct(t.kcal, day.targets.kcal) * 100)}%</Text>
          </ArcRing>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#fff", fontSize: 29, lineHeight: 34, fontWeight: "300" }}><Text style={{ fontWeight: "600" }}>{past ? fmt(Math.round(t.kcal - day.targets.kcal)) : fmt(left)}</Text> {past ? "over" : "left"}</Text>
            <HT size={14.5} style={{ marginTop: 5 }}>{fmt(t.kcal)} of {fmt(day.targets.kcal)} calories</HT>
            <HT size={14.5}>{Math.round(t.proteinG)} of {Math.round(day.targets.proteinG)} g protein</HT>
          </View>
        </Pane>
        <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 16, marginTop: 12 }}>
          {macros.map(([name, have, goal, c]) => (
            <Pane key={name} radius={24} style={{ flex: 1, padding: 14 }}>
              <View accessible accessibilityLabel={`${name}, ${Math.round(have)} of ${Math.round(goal)} grams`}>
                <HT size={13}>{name}</HT>
                <HT size={19} weight="600">{Math.round(have)} g</HT>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: hm.track, marginTop: 8, overflow: "hidden" }}>
                  <View style={{ width: `${Math.min(100, goal ? (have / goal) * 100 : 0)}%`, height: 8, borderRadius: 4, backgroundColor: c }} />
                </View>
              </View>
            </Pane>
          ))}
        </View>
        <WhiteBar text={`Add ${(TRACKER_MEALS.find((m) => m.id === now)?.label ?? "food").toLowerCase()}`} icon="add" onPress={() => meal.go(now)} style={{ marginHorizontal: 16, marginTop: 12 }} />

        <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 20, paddingRight: 16, marginTop: 22, marginBottom: 12 }}>
          <HT size={20} weight="600" style={{ flex: 1 }}>Meals</HT>
          {link("camera-outline", "Snap", () => router.push(`/food/snap${q}` as never))}
        </View>

        {TRACKER_MEALS.map((m) => {
          const list = day.byMeal[m.id];
          const mt = day.mealTotals[m.id];
          const budget = day.mealBudgets[m.id];
          const over = mt.kcal > budget * 1.1;
          const open = openMeal === m.id;
          const ideas = list.length || !open ? [] : mealIdeas(m.id);
          const pic = list.map((e) => foodPhoto(e.name)).find(Boolean);
          return (
            <View key={m.id} style={[{ marginHorizontal: 16, marginBottom: 10, backgroundColor: hm.card, borderRadius: 34, borderCurve: "continuous" }, hmShadow]}>
              <View style={{ flexDirection: "row", alignItems: "center", padding: 7, paddingRight: 12 }}>
                <Pressable onPress={() => { tap(); setOpenMeal(open ? null : m.id); }} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} accessibilityLabel={`${m.label}, ${fmt(mt.kcal)} of ${fmt(budget)} calories`} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 13 }}>
                  <View style={{ width: 72, height: 54, borderRadius: 27, overflow: "hidden", backgroundColor: hm.chip, alignItems: "center", justifyContent: "center" }}>
                    {pic ? <Image source={pic} style={{ width: 72, height: 54 }} resizeMode="cover" /> : <Ionicons name={MEAL_ICON[m.id]} size={21} color={hm.sub} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <HT size={16.5} weight="600">{m.label}</HT>
                    <HT size={13} color={hm.sub} numberOfLines={1}>{list.length ? list.map((e) => e.name).join(", ") : `About ${fmt(budget)} Cal`}</HT>
                  </View>
                  {list.length ? <Text style={{ color: over ? hm.red : hm.ink, fontSize: 17, fontWeight: "600", marginRight: 10 }}>{fmt(mt.kcal)}<Text style={{ fontSize: 12.5, fontWeight: "400", color: over ? hm.red : hm.sub }}> Cal</Text></Text> : null}
                </Pressable>
                <Pressable onPress={() => { tap(); meal.go(m.id); }} accessibilityRole="button" accessibilityLabel={`Add to ${m.label}`} hitSlop={6} style={({ pressed }) => [{ width: 42, height: 42, borderRadius: 21, backgroundColor: list.length ? hm.chip : "#fff", alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.8 }]}>
                  <Ionicons name="add" size={21} color={list.length ? hm.ink : "#15414e"} />
                </Pressable>
              </View>
              {open && list.length ? (
                <View style={{ paddingHorizontal: 10, paddingBottom: 8, overflow: "hidden", borderBottomLeftRadius: 34, borderBottomRightRadius: 34 }}>
                  {list.map((e) => (
                    <View key={e.id}>
                      <Divider style={{ marginLeft: 14 }} />
                      <SwipeRow label={e.name} bg="transparent" onDelete={() => del(e)}>
                        <Pressable onPress={() => { tap(); setMenu(e); }} accessibilityRole="button" accessibilityLabel={`${e.name}, ${e.portionLabel ?? ""}, ${e.kcal} calories. Options`} style={{ flexDirection: "row", alignItems: "center", paddingLeft: 14, paddingRight: 2, minHeight: 56 }}>
                          <View style={{ flex: 1 }}>
                            <HT size={15} weight="500" numberOfLines={1}>{e.name}</HT>
                            <HT size={12.5} color={hm.sub}>{e.portionLabel ?? `${e.grams} g`}</HT>
                          </View>
                          <HT size={13.5} color={hm.sub}>{fmt(e.kcal)} Cal</HT>
                          <View style={{ width: 36, alignItems: "center" }}><Ionicons name="ellipsis-vertical" size={16} color={hm.ink} /></View>
                        </Pressable>
                      </SwipeRow>
                    </View>
                  ))}
                  <Divider style={{ marginLeft: 14 }} />
                  <Pressable onPress={() => { tap(); setMealName(`My ${m.label} ${list[0].name.split(" ")[0]}`); setSaving(m.id); }} accessibilityRole="button" accessibilityLabel={`Save ${m.label} as a meal`} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14 }}>
                    <Ionicons name="bookmark-outline" size={17} color={hm.ink} />
                    <HT size={14.5} weight="500" style={{ flex: 1 }}>Save as Meal</HT>
                  </Pressable>
                </View>
              ) : null}
              {ideas.length ? (
                <View style={{ paddingBottom: 16 }}>
                  <HT size={13} color={hm.sub} style={{ marginHorizontal: 20, marginTop: 4, marginBottom: 8 }}>A few ideas. One tap adds the plate.</HT>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 14 }}>
                    {ideas.map((idea) => (
                      <View key={idea.title} style={{ width: 216, backgroundColor: "rgba(8,24,29,0.28)", borderRadius: 22, padding: 14 }}>
                        <HT size={14.5} weight="600" numberOfLines={1}>{idea.title}</HT>
                        <HT size={12.5} color={hm.sub} numberOfLines={2} style={{ marginTop: 3, minHeight: 34 }}>{idea.items.map((x) => `${x.food.name} (${x.label})`).join(", ")}</HT>
                        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
                          <HT size={13} weight="500" style={{ flex: 1 }}>{fmt(idea.kcal)} Cal, {Math.round(idea.proteinG)} g protein</HT>
                          <PlusBtn label={`Add ${idea.title} to ${m.label}`} onPress={() => addItems(idea.items.map((x) => ({ name: x.food.name, foodId: x.food.id, grams: x.grams, portionLabel: x.label, ...macrosFor(x.food, x.grams), confidence: 1, source: "table" as const, needsConfirm: false })), m.id, date)} />
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>
          );
        })}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingHorizontal: 16, paddingVertical: 12 }}>
          {link("bookmark-outline", "My meals", () => router.push(`/food/meals${q}` as never))}
          {link("book-outline", "Recipes", () => router.push("/food/recipes"))}
          {link("options-outline", "Targets", () => router.push("/food/setup"))}
        </ScrollView>
      </ScrollView>

      <TrackerTabBar active="diet" onPlus={meal.show} date={date} />
      <MealPickerSheet open={meal.open} onClose={meal.close} day={day} onPick={meal.go} />
      <DateSheet open={dateOpen} onClose={() => setDateOpen(false)} value={date} onPick={(d) => router.setParams({ date: d === today() ? "" : d })} />

      <HMSheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name}>
        {menu ? (
          <>
            <HT size={12} color={hm.sub} style={{ marginTop: -6, marginBottom: 8 }}>{menu.portionLabel} · {fmt(menu.kcal)} Cal · P {Math.round(menu.proteinG)} g · C {Math.round(menu.carbsG)} g · F {Math.round(menu.fatG)} g</HT>
            {menu.foodId ? (
              <MenuRow icon="create-outline" label="Edit quantity" onPress={() => { const e = menu; setMenu(null); router.push(`/food/item?entry=${e.id}` as never); }} />
            ) : null}
            <MenuRow icon="swap-horizontal-outline" label="Move to another meal" onPress={() => { setMoving(menu); setMenu(null); }} />
            <MenuRow icon="copy-outline" label="Add again" onPress={() => { const e = menu; setMenu(null); void addItems([toDraft(e)], e.meal, date); }} />
            <MenuRow icon="trash-outline" label="Delete" danger onPress={() => { const e = menu; setMenu(null); del(e); }} />
          </>
        ) : null}
      </HMSheet>

      <HMSheet open={!!moving} onClose={() => setMoving(null)} title="Move to">
        {TRACKER_MEALS.filter((m) => m.id !== moving?.meal).map((m) => (
          <MenuRow key={m.id} icon="arrow-forward-outline" label={m.label} onPress={() => { const e = moving!; setMoving(null); void replace(e.id, toDraft(e), m.id); }} />
        ))}
      </HMSheet>

      <HMSheet open={!!saving} onClose={() => setSaving(null)} title="Save as Meal">
        <HT size={13} color={hm.sub}>Save these {saving ? day.byMeal[saving].length : 0} foods as one meal. Next time it's one tap under My Meals.</HT>
        <TextInput value={mealName} onChangeText={setMealName} maxLength={60} placeholder="Meal name" placeholderTextColor={hm.faint} accessibilityLabel="Meal name" style={{ borderWidth: 1, borderColor: hm.line, borderRadius: 8, paddingHorizontal: 12, height: 46, fontSize: 15, color: hm.ink, marginTop: 12 }} />
        <Btn
          label="Save"
          disabled={!mealName.trim()}
          style={{ marginTop: 14 }}
          onPress={async () => {
            if (!saving) return;
            const saved = await saveMeal(mealName, saving, day.byMeal[saving].map(toDraft));
            setSaving(null);
            if (saved) {
              setSavedNote(`Saved “${saved.name}” to My Meals`);
              setTimeout(() => setSavedNote(null), 2500);
            }
          }}
        />
      </HMSheet>

      <HMSheet open={more} onClose={() => setMore(false)} title="More">
        <MenuRow icon="analytics-outline" label="Today's insights" onPress={() => { setMore(false); router.push(`/food/insights${q}` as never); }} />
        <MenuRow icon="bookmark-outline" label="My meals" onPress={() => { setMore(false); router.push(`/food/meals${q}` as never); }} />
        <MenuRow icon="book-outline" label="Recipes" onPress={() => { setMore(false); router.push("/food/recipes"); }} />
        <MenuRow icon="create-outline" label="Describe a meal in words" onPress={() => { setMore(false); router.push(`/food/add${dq ? `?${dq.slice(1)}` : ""}` as never); }} />
        <MenuRow icon="settings-outline" label="Tracker setup" onPress={() => { setMore(false); router.push("/food/setup"); }} />
      </HMSheet>

      {removed ? (
        <View accessibilityLiveRegion="polite" style={{ position: "absolute", left: 16, right: 16, bottom: insets.bottom + 130, backgroundColor: "rgba(8,24,29,0.72)", borderRadius: 20, paddingLeft: 16, flexDirection: "row", alignItems: "center" }}>
          <HT size={14} color="#fff" numberOfLines={1} style={{ flex: 1 }}>{removed.name} removed</HT>
          <Pressable onPress={() => { const e = removed; setRemoved(null); void addItems([toDraft(e)], e.meal, e.date); }} accessibilityRole="button" accessibilityLabel={`Undo removing ${removed.name}`} style={{ minHeight: 48, justifyContent: "center", paddingHorizontal: 18 }}>
            <HT size={14} weight="700" color="#7fe0c4">Undo</HT>
          </Pressable>
        </View>
      ) : null}

      {savedNote ? (
        <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, bottom: insets.bottom + 130, backgroundColor: "rgba(8,24,29,0.72)", borderRadius: 16, padding: 12 }}>
          <HT size={13} color="#fff" center>{savedNote}</HT>
        </View>
      ) : null}
    </Wash>
  );
}

function MenuRow({ icon, label, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50 }, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={danger ? hm.red : hm.ink} />
      <HT size={15} color={danger ? hm.red : hm.ink} style={{ flex: 1 }}>{label}</HT>
    </Pressable>
  );
}
