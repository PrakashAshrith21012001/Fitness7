import { useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { brand, daysUntil, discover, fitWay, fmtTime, longDate, products, quotes, recipeHero, recipes } from "@f7/content";
import { OnPhoto, useColors } from "@/theme/ThemeProvider";
import { today, useSession } from "@/state/session";
import { useContent } from "@/state/content";
import { useDay } from "@/state/day";
import { useTracker } from "@/state/tracker";
import { fmt, shortDate, useTrackerDay } from "@/lib/tracker-day";
import { useTr } from "@/lib/lang";
import { DayWheel, Dot, IconBtn, Pane as Glass, PETAL, PhotoStack, PhotoTile, PillRow, TodoPill, WhiteBar, softShadow, type Petal } from "@/components/look";
import { BodyCard } from "@/components/BodyCard";
import { WeekCard } from "@/components/WeekCard";
import { className, useBookings } from "@/state/bookings";
import { ActivitySheet } from "@/components/ActivitySheet";
import { productImage } from "@/lib/storeImages";
import { ActionTile, CultButton, Dots, H, Label, NavyPage, P, Pane, SectionHead, T } from "@/components/cult";
import { PressScale } from "@/components/motion";
import { AnnouncementCard } from "@/components/AnnouncementCard";
import { FitEditSection, GAP, GhostSmall, SCREEN_W, Scrim, useHorizontalIndex } from "@/components/FitnessShared";
import { classPhoto, photo, trekPhoto } from "@/lib/photos";

/**
 * Home — the day at a glance: three things left to do, the next trek, the white
 * bar to log food, today's body, then the wheel (every petal opens what it
 * measures), the week, the shortcuts, and the reading further down.
 */

type Tile = { icon: keyof typeof Ionicons.glyphMap; label: string; go: () => void; tint?: string };


/** "What's new" product cards under the quick actions (cult's "What's new in cult") */
const whatsNew = [
  { id: "massage-gun", kicker: "DEEP TISSUE MASSAGE GUN", title: "Targeted recovery for legs, back & shoulders" },
  { id: "knee-sleeve", kicker: "COMPRESSION SUPPORT", title: "Warm, steady support for active knees" },
  { id: "trainer-shoe", kicker: "F7 FLEX TRAINER", title: "Grip and spring for every class" },
  { id: "posture", kicker: "POSTURE CORRECTOR", title: "Stand taller between sets" },
];

export default function Home() {
  const colors = useColors();
  const router = useRouter();
  const tr = useTr();
  const { member } = useSession();
  const { thisWeek, streakDays } = useBookings();
  const [more, setMore] = useState(false);
  const [sheet, setSheet] = useState(false);
  const { upcoming: classesNext } = useBookings();
  const { upcoming: treksNext } = useContent();
  const day = useTrackerDay();
  const { waterMl, waterGoal, glassMl, activeMinutes } = useDay();
  const { state: tracker } = useTracker();
  const quote = useHorizontalIndex(SCREEN_W - 32 + 12);

  const t0 = today();
  const first = (member?.name || "").trim().split(/\s+/)[0] || "there";
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const renewDays = member?.plan ? daysUntil(member.plan.renewsOn) : null;
  const renewSoon = renewDays !== null && renewDays <= 7;
  const alerts = renewSoon ? 1 : 0;
  const hideCal = !!member?.hideCalories;

  const glasses = Math.round(waterMl(t0) / glassMl);
  const glassGoal = Math.max(1, Math.round(waterGoal(t0) / glassMl));
  const steps = tracker.steps[t0] ?? 0;
  const slept = tracker.sleep[t0]?.mins ?? 0;
  const inToday = !!member?.checkins.includes(t0);
  const minutes = activeMinutes(t0);
  const petals: Petal[] = [
    { id: "food", name: "Food", value: hideCal ? `${day.entries.length} logged` : fmt(day.totals.kcal), part: day.totals.kcal / day.targets.kcal, colors: PETAL.orange, onPress: () => router.push("/food/day") },
    { id: "protein", name: "Protein", value: `${Math.round(day.totals.proteinG)} g`, part: day.totals.proteinG / day.targets.proteinG, colors: PETAL.green, onPress: () => router.push("/food/insights") },
    { id: "water", name: "Water", value: `${glasses} of ${glassGoal}`, part: glasses / glassGoal, colors: PETAL.blue, onPress: () => router.push("/food/water") },
    { id: "workout", name: "Workout", value: inToday ? "Done" : minutes ? `${minutes} min` : "Not yet", part: inToday ? 1 : minutes / 45, colors: PETAL.red, onPress: () => (inToday ? setSheet(true) : router.push("/checkin")) },
    { id: "steps", name: "Steps", value: fmt(steps), part: steps / 8000, colors: PETAL.cyan, onPress: () => router.push("/food") },
    { id: "sleep", name: "Sleep", value: slept ? `${Math.floor(slept / 60)} h${slept % 60 ? ` ${slept % 60}` : ""}` : "Log it", part: slept / 480, colors: PETAL.violet, onPress: () => router.push("/food/sleep") },
  ];
  // a class booked for earlier today has already happened
  const clock = `${String(hour).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
  const nextClass = classesNext.find((b) => b.date > t0 || (b.date === t0 && b.time >= clock));
  const nextMeal = hour < 11 ? "breakfast" : hour < 16 ? "lunch" : hour < 19 ? "evening-snack" : "dinner";
  const mealWord = { breakfast: "breakfast", lunch: "lunch", "evening-snack": "evening snack", dinner: "dinner" }[nextMeal];
  const mealDone = (day.byMeal as Record<string, unknown[]>)[nextMeal]?.length > 0;

  const tiles: Tile[] = [
    { icon: "calendar-outline", label: "book a\nclass", go: () => router.push("/fitness") },
    { icon: "qr-code-outline", label: "check-in\nat gym", go: () => router.push("/checkin"), tint: colors.pink },
    { icon: "play-circle-outline", label: "workout\nat home", go: () => router.push("/plan"), tint: colors.gold },
    { icon: "restaurant-outline", label: "calorie\ntracker", go: () => router.push("/food"), tint: colors.success },
    { icon: "people-outline", label: "view\nmy squad", go: () => router.push("/squad"), tint: colors.success },
    { icon: "trail-sign-outline", label: `clubs at\n${brand.name}`, go: () => router.push("/treks"), tint: colors.gold },
    { icon: "barbell-outline", label: "smart workout\nplan", go: () => router.push("/plan"), tint: "#7aa2ff" },
    { icon: "trending-up-outline", label: "strength\ntracker", go: () => router.push("/progress"), tint: colors.pink },
  ];
  const extra: Tile[] = [
    { icon: "location-outline", label: "view all\ngyms", go: () => router.push("/visit"), tint: colors.pink },
    { icon: "walk-outline", label: "treks &\nclubs", go: () => router.push("/treks"), tint: colors.gold },
    { icon: "card-outline", label: "membership", go: () => router.push("/membership"), tint: "#7aa2ff" },
    { icon: "chatbubble-ellipses-outline", label: "ask F7", go: () => router.push("/chat"), tint: colors.pink },
  ];

  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const tileW = (SCREEN_W - 32) / 4;

  return (
    <View style={{ flex: 1 }}>
      <NavyPage>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 18, paddingTop: 8 }}>
          <Pressable onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel={`${longDate(t0)}. Open your week`} style={({ pressed }) => [{ height: 44, borderRadius: 22, paddingHorizontal: 17, justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }, pressed && { opacity: 0.75 }]}>
            <Text style={{ color: "#fff", fontSize: 14.5 }}>{new Date(`${t0}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long" })}</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <IconBtn icon="scan-outline" label="Scan to check in" onPress={() => router.push(inToday ? "/checkin" : "/scan")} />
          {alerts ? <IconBtn icon="notifications-outline" label="Notifications" badge={alerts} onPress={() => router.push("/membership")} /> : null}
          <IconBtn icon="person-outline" label="My profile" onPress={() => router.push("/profile")} />
        </View>
        <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 43, lineHeight: 47, fontWeight: "200", letterSpacing: -0.8, paddingHorizontal: 18, marginTop: 20 }}>{tr(hello)},{"\n"}<Text style={{ fontWeight: "600" }}>{first}</Text></Text>

        {/* ---------- today: your plan, the next trek, something to cook ---------- */}
        <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 16, marginTop: 22 }}>
          <Glass tone="green" style={{ flex: 1, padding: 12, paddingTop: 12 }}>
            <IconBtn icon="arrow-forward" label="Open your day" onPress={() => router.push("/food/day")} style={{ alignSelf: "flex-end" }} />
            <Text style={{ color: "#fff", fontSize: 25, lineHeight: 29, fontWeight: "300", paddingLeft: 5, marginTop: 14 }}>Your <Text style={{ fontWeight: "600" }}>plan</Text>{"\n"}today</Text>
            <View style={{ flex: 1, minHeight: 18 }} />
            <View style={{ gap: 8 }}>
              <TodoPill text={mealDone ? `${cap(mealWord)} logged` : `Log ${mealWord}`} done={mealDone} onPress={() => router.push(mealDone ? "/food/day" : `/food/log?meal=${nextMeal}`)} />
              {inToday ? <TodoPill text="You came today" done onPress={() => setSheet(true)} /> : nextClass ? (
                <TodoPill text={`${className(nextClass.classId)}, ${nextClass.date === t0 ? "" : `${shortDate(nextClass.date)} `}${fmtTime(Number(nextClass.time.slice(0, 2)), Number(nextClass.time.slice(3, 5)))}`} onPress={() => router.push(`/booking/${nextClass.id}`)} />
              ) : <TodoPill text="Book a class" onPress={() => router.push("/fitness")} />}
              <TodoPill text={glasses >= glassGoal ? "Water done" : `${glassGoal - glasses} more ${glassGoal - glasses === 1 ? "glass" : "glasses"}`} done={glasses >= glassGoal} onPress={() => router.push("/food/water")} />
            </View>
          </Glass>
          <View style={{ flex: 1, gap: 12 }}>
            {treksNext[0] ? <PhotoTile photo={trekPhoto(treksNext[0])} title={treksNext[0].title} sub={longDate(treksNext[0].date).replace(/ \d{4}$/, "")} onPress={() => router.push(`/trek/${treksNext[0].id}`)} style={{ height: 182 }} /> : <PhotoTile photo={classPhoto("strength")} title="Book a class" sub="See what's on today" onPress={() => router.push("/fitness")} style={{ height: 182 }} />}
            <Glass onPress={() => router.push("/food/recipes")} label="Recipes" style={{ height: 146, padding: 13 }}>
              <PhotoStack photos={[photo("recipe-ragi-dosa"), photo("recipe-one-pot"), photo("recipe-oats-bibimbap")]} size={66} />
              <Text style={{ color: "#fff", fontSize: 17, fontWeight: "600", marginTop: 9, marginLeft: 2 }}>Recipes</Text>
            </Glass>
          </View>
        </View>
        <WhiteBar text="What did you eat?" onPress={() => router.push("/food/add")} style={{ marginHorizontal: 16, marginTop: 12 }} />

        <BodyCard />

        <SectionHead title="Your day so far" style={{ marginTop: 28, marginBottom: 6, paddingHorizontal: 20 }} />
        <DayWheel petals={petals} onAdd={() => router.push("/food/log")} />
        <View style={{ height: 18 }} />
        <WeekCard checkins={member?.checkins ?? []} streak={streakDays} done={thisWeek.done} target={thisWeek.target} onPress={() => setSheet(true)} />

        <View style={{ height: 24 }} />
        {/* ---------- quick actions ---------- */}
        <View style={{ paddingHorizontal: 16 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 18 }}>
            {tiles.map((t) => (
              <ActionTile key={t.label} icon={t.icon} label={t.label} onPress={t.go} tint={t.tint} width={tileW} />
            ))}
            {more ? extra.map((t) => <ActionTile key={t.label} icon={t.icon} label={t.label} onPress={t.go} tint={t.tint} width={tileW} />) : null}
          </View>
          <View style={{ alignItems: "center", marginTop: 16 }}>
            <CultButton label={more ? "See less" : "See more"} variant="dark" small full={false} onPress={() => setMore((m) => !m)} />
          </View>
        </View>

        {/* ---------- What's new ---------- */}
        <View style={{ marginTop: 28 }}>
          <H size={20} style={{ paddingHorizontal: 16, marginBottom: 12 }}>What's new in {brand.name}</H>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 14 }}>
            {whatsNew.map((n) => {
              const prod = products.find((x) => x.id === n.id);
              if (!prod) return null;
              return (
                <PressScale key={n.id} onPress={() => router.push(`/store/product/${n.id}`)} scale={0.98} accessibilityRole="button" accessibilityLabel={`${n.title}. Explore now`} style={[{ width: 178, borderRadius: 26, borderCurve: "continuous", backgroundColor: colors.surface, padding: 14 }, softShadow]}>
                  <Image source={productImage(prod.image)} style={{ width: 150, height: 122 }} resizeMode="contain" accessibilityIgnoresInvertColors />
                  <Text style={{ color: colors.muted, fontSize: 13, marginTop: 8 }} numberOfLines={1}>{n.kicker.charAt(0) + n.kicker.slice(1).toLowerCase()}</Text>
                  <Text style={{ color: colors.white, fontSize: 15.5, lineHeight: 20, fontWeight: "600", marginTop: 2, minHeight: 60 }} numberOfLines={3}>{n.title}</Text>
                </PressScale>
              );
            })}
          </ScrollView>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 20 }}>
          <AnnouncementCard />
          {renewSoon && member?.plan ? (
            <Pane onPress={() => router.push("/membership")} accessibilityLabel="Renew your plan" style={{ flexDirection: "row", alignItems: "center", gap: 12, borderColor: colors.gold }}>
              <Ionicons name="alert-circle-outline" size={20} color={colors.gold} />
              <View style={{ flex: 1 }}>
                <T>{renewDays === 0 ? "Your plan ends today" : `Your plan ends in ${renewDays} day${renewDays === 1 ? "" : "s"}`}</T>
                <P>{member.plan.name} · renew to keep your streak alive</P>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pane>
          ) : null}
        </View>

        {/* ---------- Discover more ---------- */}
        <View style={{ marginTop: GAP }}>
          <H size={22} style={{ textAlign: "center", marginBottom: 14 }}>Discover more</H>
          <View style={{ paddingHorizontal: 16, flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {discover.map((d) => (
              <PressScale key={d.id} onPress={() => router.push(d.route as never)} scale={0.98} accessibilityRole="button" accessibilityLabel={`${d.title}, ${d.sub}`} style={{ width: (SCREEN_W - 44) / 2, height: 200, borderRadius: 22, overflow: "hidden", backgroundColor: colors.surface2 }}>
                <Image source={photo(d.photo)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
                <Scrim strength={0.9} />
                <OnPhoto>
                <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.7)", alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
                    <Ionicons name="chevron-forward" size={12} color="#fff" />
                  </View>
                  <T numberOfLines={2}>{d.title}</T>
                  <P numberOfLines={1} style={{ marginTop: 2 }}>{d.sub}</P>
                </View>
                </OnPhoto>
              </PressScale>
            ))}
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: GAP }}>
          <PillRow photo={photo("store-strip")} title="The Fitness 7 store" sub="Protein, gear and gym wear" right={<Dot icon="chevron-forward" />} onPress={() => router.push("/store")} />
        </View>

        <FitEditSection />

        {/* ---------- The .fit Way ---------- */}
        <View style={{ marginTop: GAP }}>
          <SectionHead title="The .fit Way" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {fitWay.map((a) => (
              <PressScale key={a.id} onPress={() => router.push("/food")} scale={0.985} accessibilityRole="button" accessibilityLabel={a.title} style={{ width: SCREEN_W - 32, height: 260, borderRadius: 22, overflow: "hidden", backgroundColor: colors.surface2 }}>
                <Image source={photo(a.photo)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
                <Scrim strength={0.85} />
                <OnPhoto>
                <View style={{ position: "absolute", left: 0, right: 0, bottom: 18, alignItems: "center", paddingHorizontal: 16 }}>
                  <Text style={{ color: "#fff", fontSize: 22, fontWeight: "600", textAlign: "center" }}>{a.title}</Text>
                  <P style={{ color: "rgba(255,255,255,0.75)", marginTop: 4 }}>{a.sub}</P>
                  <GhostSmall label={a.cta} onPress={() => router.push("/food")} style={{ marginTop: 14 }} />
                </View>
                </OnPhoto>
              </PressScale>
            ))}
          </ScrollView>
        </View>

        {/* ---------- One Pot ---------- */}
        <View style={{ marginTop: GAP, paddingHorizontal: 16 }}>
          <H size={20} style={{ marginBottom: 12 }}>{recipeHero.title.replace(/\b\w/g, (c) => c.toUpperCase())}</H>
          <PressScale onPress={() => router.push("/food")} scale={0.985} accessibilityRole="button" accessibilityLabel={recipeHero.cta} style={{ height: 220, borderRadius: 22, overflow: "hidden", backgroundColor: colors.surface2 }}>
            <Image source={photo("recipe-one-pot")} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
            <Scrim strength={0.85} />
            <OnPhoto>
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 16, alignItems: "center" }}>
              <Text style={{ color: "#fff", fontSize: 20, fontStyle: "italic", fontWeight: "600" }}>{recipeHero.sub.split(" with")[0]}</Text>
              <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 15, fontStyle: "italic" }}>with oats</Text>
              <GhostSmall label={recipeHero.cta} onPress={() => router.push("/food")} style={{ marginTop: 12 }} />
            </View>
            </OnPhoto>
          </PressScale>
          {recipes.map((r) => (
            <Pressable key={r.id} onPress={() => router.push("/food")} accessibilityRole="button" accessibilityLabel={`${r.title}, ${r.kcal} calories`} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 }}>
              <View style={{ width: 56, height: 56, borderRadius: 16, overflow: "hidden", backgroundColor: colors.surface2 }}>
                <Image source={photo(r.photo)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
              </View>
              <View style={{ flex: 1 }}>
                <T numberOfLines={2}>{r.title}</T>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                  <Ionicons name="play" size={11} color={colors.white} />
                  <P>{r.kcal} calories</P>
                </View>
              </View>
            </Pressable>
          ))}
        </View>

        {/* ---------- May The Force Be With You ---------- */}
        <View style={{ marginTop: GAP }}>
          <SectionHead title="May The Force Be With You" />
          <FlatList
            data={quotes}
            keyExtractor={(q) => q.id}
            horizontal
            snapToInterval={SCREEN_W - 32 + 12}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            onScroll={quote.onScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item, index }) => (
              <PressScale onPress={() => router.push("/chat")} scale={0.99} accessibilityRole="button" accessibilityLabel={`${item.headline} ${item.by}`} style={{ width: SCREEN_W - 32, borderRadius: 22, overflow: "hidden", backgroundColor: "#2a1712" }}>
                <View style={{ height: 240 }}>
                  <Image source={photo(item.photo)} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
                  <LinearGradient pointerEvents="none" colors={["rgba(16,14,12,0)", "rgba(16,14,12,0.86)"]} locations={[0.4, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
                  <OnPhoto>
                  <View style={{ position: "absolute", left: 16, right: 16, bottom: 12 }}>
                    <Text style={{ color: "#fff", fontSize: 17, lineHeight: 22, fontWeight: "600", textAlign: "center" }}>{item.headline}</Text>
                  </View>
                  </OnPhoto>
                </View>
                <View style={{ paddingHorizontal: 24, paddingBottom: 26, alignItems: "center" }}>
                  <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
                    {quotes.map((_, i) => (
                      <View key={i} style={{ width: 28, height: 2, backgroundColor: i === index ? "#fff" : "rgba(255,255,255,0.3)" }} />
                    ))}
                  </View>
                  <Text style={{ color: "#fff", fontSize: 40, lineHeight: 44, fontWeight: "600", marginTop: 22 }}>„</Text>
                  <P style={{ color: "#fff", textAlign: "center", marginTop: 8 }} size={16}>{item.body}</P>
                  <Label color="rgba(255,255,255,0.8)" style={{ marginTop: 16, textTransform: "none", letterSpacing: 0 }}>— {item.by}</Label>
                </View>
              </PressScale>
            )}
          />
          <Dots count={quotes.length} index={quote.index} style={{ marginTop: 12 }} />
        </View>
      </NavyPage>

      <ActivitySheet open={sheet} onClose={() => setSheet(false)} />
    </View>
  );
}
