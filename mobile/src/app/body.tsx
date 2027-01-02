import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { exerciseById, type Exercise } from "@f7/content";
import { Text } from "@/components/Text";
import { IconBtn, PaneFill } from "@/components/look";
import { PressScale } from "@/components/motion";
import { BodyFigure, BodyMini, SHAPE } from "@/components/BodyFigure";
import { DrinkBar } from "@/components/DrinkBar";
import { OnPhoto } from "@/theme/ThemeProvider";
import { AREAS, AREA_LABEL, SPLITS, areaOf, litOn, setsByArea, setsIn, type Area } from "@/lib/body";
import { useLifts } from "@/lib/lifts";
import { useTrackerDay } from "@/lib/tracker-day";
import { today } from "@/state/session";
import { addDays, useBookings } from "@/state/bookings";
import { useDay } from "@/state/day";
import { useFood } from "@/state/food";
import { useTracker } from "@/state/tracker";

/**
 * Your body today. Drink, and it fills from the feet up. Finish a set, and that
 * muscle lights. Work your back, and it turns round. The week is one body a day.
 */

type Tab = "today" | "train" | "week";
const TABS: { id: Tab; label: string }[] = [{ id: "today", label: "Today" }, { id: "train", label: "Train" }, { id: "week", label: "Week" }];
const DIM = "rgba(255,255,255,0.86)";
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** what each day is measured on */
function useDayBody() {
  const { book } = useLifts();
  const { waterMl, waterGoal, glassMl } = useDay();
  const { attendedIn } = useBookings();
  const { totals } = useFood();
  const { state } = useTracker();
  const { targets } = useTrackerDay();
  return (date: string) => {
    const classIds = attendedIn(date, date).filter((b) => !b.id.startsWith("seed")).map((b) => b.classId);
    const byArea = setsByArea(book, date);
    const sets = Object.values(book).reduce((n, l) => n + (l.find((x) => x.date === date)?.sets ?? 0), 0);
    const ml = waterMl(date);
    const mins = state.sleep[date]?.mins ?? 0;
    const protein = totals(date).proteinG;
    const goal = Math.max(1, Math.round(waterGoal(date) / glassMl));
    const glasses = Math.round(ml / glassMl);
    const done = [glasses >= goal, sets >= 9 || classIds.length > 0, mins >= state.sleepGoalH * 60, protein >= targets.proteinG].filter(Boolean).length;
    return { lit: litOn(book, date, classIds), byArea, sets, classIds, ml, goal, glasses, water: glasses / goal, mins, protein, proteinGoal: Math.round(targets.proteinG), sleepGoal: state.sleepGoalH, done };
  };
}

const hoursText = (m: number) => (m ? `${Math.round((m / 60) * 10) / 10}` : "0");

export default function BodyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === "train" || params.tab === "week" ? params.tab : "today");
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={{ flex: 1, backgroundColor: "transparent" }}>
      <StatusBar style="light" />
      <OnPhoto>
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconBtn glass icon="chevron-back" label="Back" onPress={close} />
          <View style={{ flex: 1 }} />
          <View accessibilityRole="tablist" style={{ flexDirection: "row", backgroundColor: "rgba(255,255,255,0.13)", borderWidth: 1, borderColor: "rgba(255,255,255,0.17)", borderRadius: 24, padding: 3 }}>
            {TABS.map((t) => {
              const on = t.id === tab;
              return (
                <Pressable key={t.id} onPress={() => { Haptics.selectionAsync().catch(() => {}); setTab(t.id); }} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} hitSlop={4} style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: "center", backgroundColor: on ? "#fff" : "transparent" }}>
                  <Text style={{ color: on ? "#15414e" : "#fff", fontSize: 14, fontWeight: "600" }}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {tab === "today" ? <Today onTrain={() => setTab("train")} /> : tab === "train" ? <Train /> : <Week />}
      </OnPhoto>
    </View>
  );
}

const BIG = { color: "#fff", fontSize: 40, lineHeight: 44, fontWeight: "600", letterSpacing: -0.6 } as const;

/* ---------------- today ---------------- */

function Today({ onTrain }: { onTrain: () => void }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { addGlass, removeGlass } = useDay();
  const t = today();
  const d = useDayBody()(t);
  const figure = Math.max(290, Math.min(520, height - insets.top - insets.bottom - 304));
  const left = Math.max(0, d.goal - d.glasses);
  const next = left ? `${left} more ${left === 1 ? "glass" : "glasses"}` : d.sets < 9 && !d.classIds.length ? "your workout" : d.protein < d.proteinGoal ? `${Math.round(d.proteinGoal - d.protein)} g of protein` : !d.mins ? "log last night's sleep" : "";
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom, 14) + 12 }} showsVerticalScrollIndicator={false}>
      <Text accessibilityRole="header" style={{ ...BIG, marginTop: 14 }}>Your body</Text>
      <Text accessibilityLiveRegion="polite" style={{ color: DIM, fontSize: 15, marginTop: 4 }}>
        <Text style={{ color: "#fff", fontWeight: "600" }}>{d.done} of 4 done.</Text>{d.done === 4 ? " A full day. Well done." : next ? ` Next: ${next}.` : ""}
      </Text>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", marginTop: 10 }}>
        <BodyFigure height={figure} water={d.water} lit={d.lit} />
        <Stat at="tl" color="#4db8ff" name="Water" value={String(d.glasses)} of={`of ${d.goal} glasses`} part={d.water} onPress={() => router.push("/food/water")} />
        <Stat at="tr" color="#ff8a3c" name="Workout" value={d.classIds.length ? "Class" : String(d.sets)} of={d.classIds.length ? "attended" : "sets today"} part={d.classIds.length ? 1 : d.sets / 9} onPress={onTrain} />
        <Stat at="bl" color="#a995ff" name="Sleep" value={hoursText(d.mins)} of={`of ${d.sleepGoal} hours`} part={d.mins / 60 / d.sleepGoal} onPress={() => router.push("/food/sleep")} />
        <Stat at="br" color="#ffc27a" name="Protein" value={String(Math.round(d.protein))} of={`of ${d.proteinGoal} g`} part={d.protein / d.proteinGoal} onPress={() => router.push("/food/day")} />
      </View>
      <View style={{ marginTop: 16 }}>
        <DrinkBar glasses={d.glasses} goal={d.goal} onAdd={() => void addGlass(t)} onRemove={() => void removeGlass(t)} />
      </View>
    </ScrollView>
  );
}

function Stat({ at, color, name, value, of, part, onPress }: { at: "tl" | "tr" | "bl" | "br"; color: string; name: string; value: string; of: string; part: number; onPress: () => void }) {
  const right = at[1] === "r";
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${name}, ${value} ${of}`} hitSlop={8} style={{ position: "absolute", [right ? "right" : "left"]: 0, [at[0] === "t" ? "top" : "bottom"]: at[0] === "t" ? 20 : 34, width: 96, alignItems: right ? "flex-end" : "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
        <Text style={{ color: "#fff", fontSize: 13.5 }}>{name}</Text>
      </View>
      <Text style={{ color: "#fff", fontSize: 30, lineHeight: 35, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{value}</Text>
      <Text style={{ color: DIM, fontSize: 12.5 }}>{of}</Text>
      <View style={{ width: 66, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.16)", marginTop: 6, overflow: "hidden" }}>
        <View style={{ width: `${Math.min(1, part || 0) * 100}%`, height: 3, backgroundColor: color }} />
      </View>
    </Pressable>
  );
}

/* ---------------- train ---------------- */

function Train() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const t = today();
  const d = useDayBody()(t);
  const { book, setSets } = useLifts();
  const [id, setId] = useState("push");
  const split = SPLITS.find((s) => s.id === id) ?? SPLITS[0];
  const [back, setBack] = useState(false);
  const list = useMemo(() => split.ids.map((x) => exerciseById(x)?.exercise).filter((e): e is Exercise => !!e), [split]);
  const figure = Math.round(Math.max(250, Math.min(380, height * 0.42)));

  // the picture moves closer to what you train
  const zoom = useSharedValue(1);
  const lift = useSharedValue(0);
  useEffect(() => {
    const to = split.zoom === "all" ? [1, 0] : split.zoom === "top" ? [1.5, 0.24] : [1.4, -0.19];
    const how = { duration: 750, easing: Easing.inOut(Easing.cubic) };
    zoom.value = withTiming(to[0], how);
    lift.value = withTiming(to[1] * figure, how);
  }, [split, figure, zoom, lift]);
  const cam = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }, { scale: zoom.value }] }));

  const planned = useMemo(() => {
    const out: Partial<Record<Area, { done: number; of: number }>> = {};
    for (const e of list) {
      const a = areaOf(e.muscles[0]);
      const o = (out[a] ??= { done: 0, of: 0 });
      o.of += setsIn(e);
      o.done += Math.min(setsIn(e), book[e.id]?.find((l) => l.date === t)?.sets ?? 0);
    }
    return Object.entries(out) as [Area, { done: number; of: number }][];
  }, [list, book, t]);
  const total = planned.reduce((n, [, o]) => n + o.of, 0);
  const did = planned.reduce((n, [, o]) => n + o.done, 0);

  const pick = (s: (typeof SPLITS)[number]) => { Haptics.selectionAsync().catch(() => {}); setId(s.id); setBack(!!s.back); };
  const mark = (e: Exercise, k: number, now: number) => {
    const next = now === k ? k - 1 : k;
    Haptics.impactAsync(next > now ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSets(e.id, next, Number(/×\s*(\d+)/.exec(e.volume)?.[1] ?? 12));
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 18, marginTop: 14, flexDirection: "row", alignItems: "flex-start", zIndex: 2 }}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={BIG}>{split.label === "Full body" ? "Full body" : `${split.label} day`}</Text>
          <Text accessibilityLiveRegion="polite" style={{ color: "#fff", fontSize: 16, marginTop: 3 }}>{did >= total ? "All sets done. Nice work." : `${did} of ${total} sets done`}</Text>
        </View>
        <IconBtn icon="sync-outline" label={back ? "Show the front" : "Show the back"} onPress={() => { Haptics.selectionAsync().catch(() => {}); setBack((b) => !b); }} />
      </View>
      <View style={{ height: figure, marginTop: -18, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
        <Animated.View style={cam}><BodyFigure height={figure - 14} lit={d.lit} water={d.water} back={back} /></Animated.View>
        {/* what each area has had, in glass either side of the body */}
        <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, top: 40, bottom: 10 }}>
          {planned.map(([a, o], k) => (
            <View key={a} style={{ position: "absolute", [k % 2 ? "right" : "left"]: 0, top: (k >> 1) * 72 + (k % 2 ? 26 : 0), paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20 }}>
              <PaneFill tone={o.done ? "blue" : "clear"} radius={20} />
              <Text style={{ color: "#fff", fontSize: 18, lineHeight: 22, fontWeight: "600" }}>{o.done} of {o.of}</Text>
              <Text style={{ color: "#fff", fontSize: 13 }}>{AREA_LABEL[a]}</Text>
            </View>
          ))}
        </View>
        <LinearGradient pointerEvents="none" colors={["rgba(24,86,106,0)", "rgba(24,86,106,0.96)"]} style={{ position: "absolute", left: "18%", right: "18%", bottom: 0, height: 46 }} />
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}>
          {SPLITS.map((s) => {
            const on = s.id === id;
            return (
              <Pressable key={s.id} onPress={() => pick(s)} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} style={{ height: 42, borderRadius: 21, paddingHorizontal: 18, justifyContent: "center", backgroundColor: on ? "#fff" : "rgba(255,255,255,0.14)", borderWidth: 1, borderColor: on ? "#fff" : "rgba(255,255,255,0.15)" }}>
                <Text style={{ color: on ? "#15414e" : "#fff", fontSize: 15, fontWeight: "600" }}>{s.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 14) + 14, gap: 10 }} showsVerticalScrollIndicator={false}>
        {list.map((e) => {
          const now = book[e.id]?.find((l) => l.date === t)?.sets ?? 0;
          const n = setsIn(e);
          return (
            <View key={e.id} style={{ borderRadius: 28, borderCurve: "continuous", padding: 14, flexDirection: "row", alignItems: "center", gap: 10 }}>
              <PaneFill tone="dark" />
              <Pressable onPress={() => router.push(`/exercise/${e.id}`)} accessibilityRole="button" accessibilityLabel={`${e.name}, open with weights and rest timer`} style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontSize: 15.5, lineHeight: 20, fontWeight: "600" }}>{e.name}</Text>
                <Text style={{ color: DIM, fontSize: 13, marginTop: 2 }}>{AREA_LABEL[areaOf(e.muscles[0])]}, {e.volume}</Text>
              </Pressable>
              <View style={{ flexDirection: "row", gap: width < 370 ? 5 : 8 }}>
                {Array.from({ length: n }, (_, i) => i + 1).map((k) => {
                  const on = now >= k;
                  return (
                    <PressScale key={k} scale={0.86} haptic="none" onPress={() => mark(e, k, now)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${e.name}, set ${k}`} style={{ width: n > 3 ? 36 : 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: on ? "#ffffff" : "transparent", borderWidth: 1.5, borderColor: on ? "#ffffff" : "rgba(255,255,255,0.45)" }}>
                      <Text style={{ color: on ? "#15414e" : "#fff", fontSize: 15, fontWeight: "600" }}>{k}</Text>
                    </PressScale>
                  );
                })}
              </View>
            </View>
          );
        })}
        <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18, paddingHorizontal: 4 }}>Tap a number when that set is finished. Tap an exercise name for weights and the rest timer.</Text>
      </ScrollView>
    </View>
  );
}

/* ---------------- week ---------------- */

function Week() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const read = useDayBody();
  const t = today();
  const [end, setEnd] = useState(t);
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6)).map((date) => ({ date, ...read(date) }));
  const cell = Math.min(92, (width - 36) / 4);
  const tall = Math.round((cell * 0.72) / SHAPE);
  const logged = (k: (d: (typeof days)[number]) => number) => { const on = days.map(k).filter((n) => n > 0); return on.length ? on.reduce((a, b) => a + b, 0) / on.length : 0; };
  const workouts = days.filter((d) => d.sets > 0 || d.classIds.length).length;
  const nums = [
    { name: "Workouts", value: String(workouts), unit: workouts === 1 ? "day" : "days" },
    { name: "Water a day", value: logged((d) => d.glasses).toFixed(1).replace(/\.0$/, ""), unit: "glasses" },
    { name: "Protein a day", value: String(Math.round(logged((d) => d.protein))), unit: "g" },
    { name: "Sleep a night", value: hoursText(logged((d) => d.mins)), unit: "hours" },
  ];
  const good = days.filter((d) => d.done >= 3).length;
  const fmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom, 14) + 20 }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 16 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ ...BIG, fontSize: 34, lineHeight: 38 }}>{end === t ? "Last 7 days" : `${fmt(days[0].date)} to ${fmt(end)}`}</Text>
          <Text style={{ color: DIM, fontSize: 14, marginTop: 2 }}>{good ? `${good} ${good === 1 ? "day" : "days"} with 3 or more of 4 done` : "Every glass and every set colours a day"}</Text>
        </View>
        <IconBtn glass icon="chevron-back" label="Week before" onPress={() => setEnd(addDays(end, -7))} />
        {end < t ? <View style={{ marginLeft: 8 }}><IconBtn glass icon="chevron-forward" label="Week after" onPress={() => setEnd(addDays(end, 7) > t ? t : addDays(end, 7))} /></View> : null}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", rowGap: 16, marginTop: 20 }}>
        {days.map((d, i) => {
          const on = d.date === t;
          const lit = AREAS.filter((a) => d.lit[a]).map((a) => AREA_LABEL[a].toLowerCase());
          return (
            <View key={d.date} accessible accessibilityRole="image" accessibilityLabel={`${on ? "Today" : DAY[new Date(d.date + "T12:00:00").getDay()]}, ${d.done} of 4 done, ${d.glasses} glasses${lit.length ? `, trained ${lit.join(", ")}` : ""}`} style={{ width: cell, alignItems: "center" }}>
              <BodyMini height={tall} water={d.water} lit={d.lit} index={i} />
              <View style={{ marginTop: 8, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, alignItems: "center", backgroundColor: on ? "rgba(255,255,255,0.14)" : "transparent" }}>
                <Text style={{ color: "#fff", fontSize: 13.5, fontWeight: "600" }}>{on ? "Today" : DAY[new Date(d.date + "T12:00:00").getDay()]}</Text>
                <Text style={{ color: DIM, fontSize: 12 }}>{d.done} of 4</Text>
              </View>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 22, rowGap: 18 }}>
        {nums.map((n) => (
          <View key={n.name} style={{ width: "50%" }}>
            <Text style={{ color: DIM, fontSize: 14 }}>{n.name}</Text>
            <Text style={{ color: "#fff", fontSize: 30, lineHeight: 36, fontWeight: "600" }}>{n.value}<Text style={{ color: DIM, fontSize: 14, fontWeight: "400" }}> {n.unit}</Text></Text>
          </View>
        ))}
      </View>
      <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18, marginTop: 20 }}>Blue is water, orange is what you trained. Averages count only the days you logged.</Text>
    </ScrollView>
  );
}
