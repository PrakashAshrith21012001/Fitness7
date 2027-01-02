import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  MEAL_LABEL, TRACKER_MEALS, TREND_LABEL, bestIdea, budgetVerdict, healthierSwaps, highCarbItems, isMealSlot, last7, macroBand, mealTargets, pct,
  proteinRichItems, topContributors, weekTrend, type LogItem, type MealSlot, type TrendMetric,
} from "@f7/content";
import { today } from "@/state/session";
import { useFood } from "@/state/food";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "@/components/Text";
import { IconBtn, Pane, PaneFill, PhotoTile, WhiteBar } from "@/components/look";
import { Enter } from "@/components/motion";
import { foodPhoto } from "@/lib/photos";
import { BudgetFace, HMHeader, HMSheet, HT, UnderlineTabs, hm, tap } from "@/components/hm";
import { DateSheet } from "@/components/TrackerKit";
import { dayLabel, fmt, useTrackerDay, weekdayLetter } from "@/lib/tracker-day";

type Tab = "all" | MealSlot;

/**
 * Insights for the whole day or one meal: what is left, four cups that fill up
 * with protein, carbs, fat and fibre, one good choice, one swap, the week, then
 * the lists for whoever wants them. Worked out on the phone; nothing is paid.
 */
export default function Insights() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today();
  const [tab, setTab] = useState<Tab>(isMealSlot(params.meal) ? params.meal : "all");
  const [dateOpen, setDateOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [openCarb, setOpenCarb] = useState<string | null>(null);
  const [metric, setMetric] = useState<TrendMetric>("kcal");
  const [metricOpen, setMetricOpen] = useState(false);
  const day = useTrackerDay(date);
  const { entries } = useFood();

  const items: LogItem[] = tab === "all" ? day.entries : day.byMeal[tab];
  const totals = tab === "all" ? day.totals : day.mealTotals[tab];
  const targets = tab === "all" ? day.targets : mealTargets(day.targets, tab);
  const verdict = budgetVerdict(totals.kcal, targets.kcal, tab === "all" ? "day" : tab, day.allMealsLogged);
  const trend = weekTrend((tab === "all" ? entries : entries.filter((e) => e.meal === tab)) as LogItem[], date, metric);
  const trendGoal = metric === "kcal" ? targets.kcal : metric === "proteinG" ? targets.proteinG : metric === "carbsG" ? targets.carbsG : metric === "fatG" ? targets.fatG : targets.fibreG;
  const unit = metric === "kcal" ? "Cal" : "g";
  const carbs = highCarbItems(items);
  const protein = proteinRichItems(items);
  const top = topContributors(items, 5);
  const label = tab === "all" ? (day.isToday ? "today" : "this day") : MEAL_LABEL[tab].toLowerCase();
  const idea = tab !== "all" ? bestIdea(tab, targets.kcal) : null;

  const over = verdict.mood === "over";
  const gap = Math.round(targets.kcal - totals.kcal);
  const photoOf = (list: { name: string }[]) => list.map((x) => foodPhoto(x.name)).find(Boolean);
  // the swap we can show straight away: the food with the most carbs, and the first lighter one for it
  const swapFor = carbs.find((e) => healthierSwaps(e.foodId).length);
  const swapTo = swapFor ? healthierSwaps(swapFor.foodId)[0] : null;
  const half = (width - 32 - 12) / 2;

  const cup = (l: string, v: number, t: number, c: readonly [string, string]) => {
    const part = Math.min(1, pct(v, t));
    const much = macroBand(v, t) === "over";
    return (
      <View key={l} accessible accessibilityLabel={`${l} ${Math.round(v)} of ${t} grams, ${Math.round(pct(v, t) * 100)} percent${much ? ", over the goal" : ""}`} style={{ flex: 1, height: 152, borderRadius: 24, borderCurve: "continuous", overflow: "hidden", alignItems: "center" }}>
        <PaneFill radius={24} />
        <LinearGradient colors={much ? ["#f4b26a", "#b56f27"] : c} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: part ? 22 + part * 96 : 0, borderRadius: 22 }} />
        <HT size={13.5} style={{ marginTop: 11 }}>{l}</HT>
        <View style={{ flex: 1 }} />
        <HT size={23} weight="800" style={{ lineHeight: 27 }}>{Math.round(v)}</HT>
        <HT size={12.5} style={{ marginBottom: 12 }}>of {t} g</HT>
      </View>
    );
  };

  const empty = !items.length;
  const track = `/food/log?meal=${tab === "all" ? "breakfast" : tab}${date !== today() ? `&date=${date}` : ""}`;

  return (
    <View style={{ flex: 1 }}>
      <HMHeader
        title={tab === "all" ? (day.isToday ? "Today's insights" : `${dayLabel(date)} insights`) : `${MEAL_LABEL[tab]} insights`}
        onBack={() => router.back()}
        right={<IconBtn icon="calendar-outline" label="Choose a day" onPress={() => setDateOpen(true)} />}
      />
      <UnderlineTabs<Tab> items={[{ id: "all", label: "All meals" }, ...TRACKER_MEALS.map((m) => ({ id: m.id as Tab, label: m.label }))]} value={tab} onChange={(t) => { setTab(t); setShowTop(false); setOpenCarb(null); }} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 44, gap: 12 }} showsVerticalScrollIndicator={false}>
        {/* ---------- the budget ---------- */}
        <Enter key={`budget-${tab}-${date}`}>
          <Pane tone="green" radius={30} style={{ padding: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
              <Text accessibilityRole="header" style={{ flex: 1, color: "#fff", fontSize: 26, lineHeight: 31, fontWeight: "300" }}>
                {empty ? <>Nothing logged{"\n"}for <Strong>{label}</Strong> yet</> : over ? <>You are <Strong>{fmt(-gap)}</Strong>{"\n"}calories over</> : gap > 0 ? <>You have <Strong>{fmt(gap)}</Strong>{"\n"}calories left</> : <>Right <Strong>on budget</Strong></>}
              </Text>
              <BudgetFace mood={verdict.mood} size={46} />
            </View>
            <View style={{ height: 16, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.2)", marginTop: 18, overflow: "hidden" }}>
              <View style={{ width: `${Math.min(100, verdict.pct * 100)}%`, height: 16, borderRadius: 8, backgroundColor: over ? "#f4b26a" : "#fff" }} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 9 }}>
              <HT size={14}><HT size={14} weight="600">{fmt(totals.kcal)}</HT> eaten, {Math.round(verdict.pct * 100)}%</HT>
              <HT size={14}>{fmt(targets.kcal)} {tab === "all" ? "a day" : "for this meal"}</HT>
            </View>
            <HT size={13.5} color={hm.ink2} style={{ marginTop: 12 }}>{empty ? "Log what you ate and we'll show what is good in it, and what to swap." : verdict.line}</HT>
            {empty ? <WhiteBar center text={`Track ${tab === "all" ? "a meal" : MEAL_LABEL[tab]}`} onPress={() => router.push(track as never)} style={{ marginTop: 16, height: 52 }} /> : null}
          </Pane>
        </Enter>

        {/* ---------- protein, carbs, fat, fibre ---------- */}
        <Enter index={1} style={{ flexDirection: "row", gap: 9 }}>
          {cup("Protein", totals.proteinG, targets.proteinG, ["#58b7d3", "#1f6c88"])}
          {cup("Carbs", totals.carbsG, targets.carbsG, ["#9fb84c", "#5f7a24"])}
          {cup("Fat", totals.fatG, targets.fatG, ["#a892d8", "#604a94"])}
          {cup("Fibre", totals.fibreG, targets.fibreG, ["#6fb77c", "#35743f"])}
        </Enter>

        {/* ---------- what was good, what to swap ---------- */}
        {!empty ? (
          <Enter index={2} style={{ flexDirection: "row", gap: 12 }}>
            {protein.length && photoOf(protein) ? (
              <PhotoTile photo={photoOf(protein)!} icon="thumbs-up-outline" title="Good choice" sub={`${protein.map((x) => x.name).slice(0, 2).join(", ")}. Keep ${protein.length === 1 ? "it" : "them"}.`} onPress={() => router.push(track.replace("/food/log", "/food/day") as never)} style={{ width: half, height: 196 }} />
            ) : (
              <Pane style={{ width: half, minHeight: 196, padding: 16 }}>
                <Ionicons name={protein.length ? "thumbs-up-outline" : "egg-outline"} size={22} color="#fff" />
                <HT size={22} weight="600" style={{ marginTop: 12 }}>{protein.length ? "Good choice" : "More protein"}</HT>
                <HT size={13.5} color={hm.ink2} style={{ marginTop: 6 }}>{protein.length ? `${protein.map((x) => x.name).join(", ")}: a quarter or more of the energy is protein. Keep ${protein.length === 1 ? "it" : "them"}.` : "Nothing here is rich in protein yet. An egg, dal, curd or paneer would help."}</HT>
              </Pane>
            )}
            <Pane style={{ width: half, minHeight: 196, padding: 16 }}>
              <HT size={22} weight="600">{swapTo ? "A lighter swap" : "Nicely balanced"}</HT>
              {swapFor && swapTo ? (
                <View style={{ gap: 7, marginTop: 14 }}>
                  <View style={{ minHeight: 38, borderRadius: 19, paddingHorizontal: 13, paddingVertical: 6, justifyContent: "center", backgroundColor: hm.chip }}><HT size={13.5} numberOfLines={2} style={{ textDecorationLine: "line-through" }}>{swapFor.name}</HT></View>
                  <View style={{ minHeight: 38, borderRadius: 19, paddingHorizontal: 13, paddingVertical: 6, justifyContent: "center", backgroundColor: "#fff" }}><HT size={13.5} weight="600" color={hm.onDark} numberOfLines={2}>{swapTo.food.name}</HT></View>
                  <HT size={12.5} color={hm.ink2}>{Math.round(swapTo.carbsG)} g carbs, not {Math.round(swapFor.carbsG)}</HT>
                </View>
              ) : <HT size={13.5} color={hm.ink2} style={{ marginTop: 8 }}>{carbs.length ? "Have a smaller portion next time, with dal, egg or curd beside it." : `Nothing ${tab === "all" ? "today" : `in ${MEAL_LABEL[tab]}`} was heavy in carbs.`}</HT>}
            </Pane>
          </Enter>
        ) : null}

        {/* ---------- the week ---------- */}
        <Enter index={3}>
          <Pane tone="blue" radius={30} style={{ padding: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <HT size={25} weight="600" style={{ flex: 1 }}>Your week</HT>
              <Pressable onPress={() => setMetricOpen(true)} accessibilityRole="button" accessibilityLabel={`Showing ${TREND_LABEL[metric]}. Change`} hitSlop={4} style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 40, borderRadius: 20, paddingHorizontal: 15, backgroundColor: "rgba(255,255,255,0.18)" }}>
                <HT size={14}>{TREND_LABEL[metric]}</HT>
                <Ionicons name="chevron-down" size={14} color="#fff" />
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", alignItems: "flex-end", height: 134, gap: 9, marginTop: 14 }}>
              {trend.days.map((d, i) => {
                const top = Math.max(trendGoal, ...trend.days.map((x) => x.value), 1);
                const much = metric === "kcal" && d.value > trendGoal * 1.1;
                const last = i === trend.days.length - 1;
                return (
                  <View key={i} accessible accessibilityLabel={`${weekdayLetter(last7(date)[i])}, ${fmt(d.value)} ${unit}${much ? ", over the goal" : ""}`} style={{ flex: 1, alignItems: "center" }}>
                    <HT size={11} color={hm.ink2} numberOfLines={1}>{d.value ? fmt(Math.round(d.value)) : ""}</HT>
                    <View style={{ width: "100%", height: Math.max(5, (d.value / top) * 92), borderRadius: Math.min(12, Math.max(2.5, (d.value / top) * 46)), backgroundColor: much ? "#f4b26a" : last && d.value ? "#fff" : "rgba(255,255,255,0.36)", marginTop: 2 }} />
                    <HT size={13} style={{ marginTop: 6 }}>{weekdayLetter(last7(date)[i])}</HT>
                  </View>
                );
              })}
            </View>
            <HT size={14} style={{ marginTop: 10 }}>{trend.total ? `${fmt(trend.avg)} ${unit} a day on average, ${fmt(trend.total)} in all. Your goal is ${fmt(trendGoal)}.` : `Nothing logged this week yet. Your goal is ${fmt(trendGoal)} ${unit} a day.`}</HT>
          </Pane>
        </Enter>

        {/* ---------- an idea for this meal ---------- */}
        {idea && !empty ? (
          <Pane>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <HT size={23} weight="600" style={{ flex: 1 }}>{`For ${MEAL_LABEL[tab as MealSlot].toLowerCase()}, try`}</HT>
              <HT size={15} weight="600">{fmt(idea.kcal)} Cal</HT>
            </View>
            <HT size={13.5} color={hm.ink2} style={{ marginTop: 4, marginBottom: 6 }}>
              {verdict.mood === "balanced" ? "You met this meal's budget. Here is another balanced plate for next time." : over ? "This would have kept you inside the budget." : "This fills the meal's budget with good protein."}
            </HT>
            {idea.items.map((x) => <FoodRow key={x.food.id} name={x.food.name} sub={x.label} right={`${fmt(x.kcal)} Cal`} />)}
          </Pane>
        ) : null}

        {/* ---------- where the calories came from ---------- */}
        {top.length ? (
          <Pane style={{ paddingVertical: 8 }}>
            <Pressable onPress={() => { tap(); setShowTop((s) => !s); }} accessibilityRole="button" accessibilityState={{ expanded: showTop }} aria-expanded={showTop} accessibilityLabel="View top contributors" style={{ flexDirection: "row", alignItems: "center", minHeight: 50 }}>
              <HT size={17} weight="600" style={{ flex: 1 }}>Where the calories came from</HT>
              <Ionicons name={showTop ? "chevron-up" : "chevron-down"} size={18} color="#fff" />
            </Pressable>
            {showTop ? top.map((c) => <FoodRow key={c.id} name={c.name} sub={tab === "all" ? MEAL_LABEL[c.meal] : undefined} right={`${fmt(c.kcal)} Cal, ${Math.round(c.share * 100)}%`} />) : null}
          </Pane>
        ) : null}

        {/* ---------- every high-carb food and its swaps ---------- */}
        {carbs.length ? (
          <Pane style={{ paddingVertical: 14 }}>
            <HT size={17} weight="600">High in carbs {tab === "all" ? "today" : `at ${MEAL_LABEL[tab].toLowerCase()}`}</HT>
            <HT size={13.5} color={hm.ink2} style={{ marginTop: 2, marginBottom: 4 }}>Tap one to see lighter foods for it.</HT>
            {carbs.map((e) => {
              const open = openCarb === e.id;
              const swaps = open ? healthierSwaps(e.foodId) : [];
              return (
                <View key={e.id} style={{ borderTopWidth: 1, borderTopColor: hm.line }}>
                  <Pressable onPress={() => { tap(); setOpenCarb(open ? null : e.id); }} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} accessibilityLabel={`${e.name}, ${Math.round(e.carbsG)} grams carbs. Healthier alternatives`} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56 }}>
                    <View style={{ flex: 1 }}>
                      <HT size={15.5} weight="600">{e.name}</HT>
                      <HT size={13} color={hm.sub}>{e.portionLabel ?? `${e.grams} g`}, {fmt(e.kcal)} Cal, {Math.round(e.carbsG)} g carbs</HT>
                    </View>
                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color="#fff" />
                  </Pressable>
                  {open ? (
                    <View style={{ paddingBottom: 8 }}>
                      {swaps.length ? swaps.map((x) => <FoodRow key={x.food.id} name={x.food.name} sub={`${x.label}, ${Math.round(x.proteinG)} g protein, ${Math.round(x.carbsG)} g carbs`} right={`${fmt(x.kcal)} Cal`} />) : <HT size={13.5} color={hm.ink2} style={{ paddingBottom: 6 }}>Have a smaller portion next time, and add dal, egg or curd alongside for protein.</HT>}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Pane>
        ) : null}

        <Pane style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Ionicons name="lock-closed-outline" size={21} color="#fff" />
          <View style={{ flex: 1 }}>
            <HT size={15.5} weight="600">Vitamins and minerals</HT>
            <HT size={13.5} color={hm.ink2}>{tab === "all" ? "Iron, calcium and B12 for Indian foods are coming." : "These will show for the whole day, under All meals."}</HT>
          </View>
        </Pane>
      </ScrollView>

      <DateSheet open={dateOpen} onClose={() => setDateOpen(false)} value={date} onPick={(d) => router.setParams({ date: d === today() ? "" : d })} />
      <HMSheet open={metricOpen} onClose={() => setMetricOpen(false)} title="Show">
        {(Object.keys(TREND_LABEL) as TrendMetric[]).map((k) => (
          <Pressable key={k} onPress={() => { setMetric(k); setMetricOpen(false); }} accessibilityRole="radio" accessibilityState={{ checked: k === metric }} aria-checked={k === metric} accessibilityLabel={TREND_LABEL[k]} style={{ flexDirection: "row", alignItems: "center", minHeight: 48, borderBottomWidth: 1, borderBottomColor: hm.line }}>
            <HT size={15} weight={k === metric ? "600" : "400"} style={{ flex: 1 }}>{TREND_LABEL[k]}</HT>
            {k === metric ? <Ionicons name="checkmark" size={18} color={hm.teal} /> : null}
          </Pressable>
        ))}
      </HMSheet>
    </View>
  );
}

function Strong({ children }: { children: ReactNode }) {
  return <Text style={{ fontWeight: "600" }}>{children}</Text>;
}

function FoodRow({ name, sub, right }: { name: string; sub?: string; right: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: hm.line }}>
      <View style={{ flex: 1 }}>
        <HT size={15}>{name}</HT>
        {sub ? <HT size={13} color={hm.sub}>{sub}</HT> : null}
      </View>
      <HT size={13.5}>{right}</HT>
    </View>
  );
}
