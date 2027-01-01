import { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { fmtKcal, shortDate, wa } from "@f7/content";
import { radius } from "@/theme";
import { useColors, useTheme } from "@/theme/ThemeProvider";
import { useSession, today } from "@/state/session";
import { useFood } from "@/state/food";
import { useDay } from "@/state/day";
import { targetFor } from "@/components/TargetCard";
import { Body, Card, Display, Eyebrow, LimeButton } from "@/components/ui";
import { Screen } from "@/components/Screen";
import { Sheet } from "@/components/Sheet";
import { WheelPicker } from "@/components/parts";
import { PillRow, Dot } from "@/components/look";
import { useRouter } from "expo-router";
import { MonthDays } from "@/components/extras";

const KG = Array.from({ length: 171 }, (_, i) => i + 30);
const TENTHS = Array.from({ length: 10 }, (_, i) => i);

/**
 * Progress. Two numbers a member actually cares about — how often they came,
 * and what the scale says — drawn plainly. The chart is Views, not a library:
 * ten bars, the latest in green, the range labelled. Nothing to install.
 */
export default function Progress() {
  const colors = useColors();
  const router = useRouter();
  const { theme } = useTheme();
  const { member, logWeight } = useSession();
  const { totals } = useFood();
  const { waterMl, waterGoal, glassMl, burned, activeMinutes } = useDay();
  const [wheel, setWheel] = useState(false);
  const [whole, setWhole] = useState(65);
  const [tenth, setTenth] = useState(0);
  if (!member) return null;

  // Last 7 days of energy, oldest first
  const target = targetFor(member);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { iso, label: "SMTWTFS"[d.getDay()], ...totals(iso), water: waterMl(iso), waterGoal: waterGoal(iso), burn: burned(iso), minutes: activeMinutes(iso) };
  });
  const weekMinutes = days.reduce((a, d) => a + d.minutes, 0);
  const weekBurn = days.reduce((a, d) => a + d.burn, 0);
  const waterDays = days.filter((d) => d.water > 0).length;
  const maxKcal = Math.max(target?.kcal ?? 0, ...days.map((d) => d.kcal), 1);
  const loggedDays = days.filter((d) => d.count).length;
  const hideCal = !!member.hideCalories;

  const weights = member.weights.slice(-10);
  const latest = member.weights[member.weights.length - 1];
  const first = member.weights[0];
  const delta = latest && first && latest !== first ? Math.round((latest.kg - first.kg) * 10) / 10 : 0;
  const min = weights.length ? Math.min(...weights.map((w) => w.kg)) : 0;
  const max = weights.length ? Math.max(...weights.map((w) => w.kg)) : 0;
  const span = Math.max(max - min, 2);

  const total = member.checkins.length;
  const last30 = member.checkins.filter((d) => {
    const dt = new Date(d + "T12:00:00");
    return (Date.now() - dt.getTime()) / 86400000 <= 30;
  }).length;

  const kg = whole + tenth / 10;
  // A 5 kg swing since the last weigh-in is almost always a slip. Say so, don't block.
  const jump = latest ? Math.abs(kg - latest.kg) : 0;
  const save = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await logWeight(Math.round(kg * 10) / 10);
    setWheel(false);
  };

  return (
    <Screen title="Progress">
      {/* Attendance */}
      <View style={{ flexDirection: "row", gap: 10 }}>
        {[
          { v: String(member.streakWeeks), l: "WEEK STREAK" },
          { v: String(last30), l: "LAST 30 DAYS" },
          { v: String(total), l: "ALL TIME" },
        ].map((s) => (
          <View
            key={s.l}
            style={{ flex: 1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingVertical: 14, alignItems: "center" }}
          >
            <Display size="h1" style={{ color: colors.lime }}>
              {s.v}
            </Display>
            <Body size="micro" style={{ marginTop: 4, textAlign: "center" }}>
              {s.l}
            </Body>
          </View>
        ))}
      </View>

      <Card style={{ marginTop: 12 }}>
        <MonthDays checkins={member.checkins} />
      </Card>

      <View style={{ marginTop: 12 }}>
        <PillRow icon="body-outline" title="Your week in seven bodies" sub="Blue is water, orange is training" right={<Dot icon="chevron-forward" />} onPress={() => router.push("/body?tab=week")} />
      </View>

      {/* Weight */}
      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <View>
            <Eyebrow>Body weight</Eyebrow>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 6 }}>
              <Display size="h1">{latest ? latest.kg : "—"}</Display>
              <Body size="small">kg</Body>
            </View>
          </View>
          {latest && first && latest !== first ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: colors.line,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Ionicons name={delta < 0 ? "trending-down" : delta > 0 ? "trending-up" : "remove"} size={14} color={colors.lime} />
              <Body size="small" muted={false} style={{ fontWeight: "600" }}>
                {delta > 0 ? "+" : ""}
                {delta} kg since {shortDate(first.date)}
              </Body>
            </View>
          ) : null}
        </View>

        {weights.length >= 2 ? (
          <View style={{ marginTop: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 96 }}>
              {weights.map((w, i) => {
                const h = 24 + ((w.kg - min) / span) * 72;
                const last = i === weights.length - 1;
                return (
                  <View key={w.date} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                    <View
                      style={{
                        width: "100%",
                        height: h,
                        borderRadius: 6,
                        backgroundColor: last ? colors.green : colors.accentBorder,
                      }}
                    />
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
              <Body size="micro">{shortDate(weights[0].date)}</Body>
              <Body size="micro">
                {min}–{max} KG
              </Body>
              <Body size="micro">{shortDate(weights[weights.length - 1].date)}</Body>
            </View>
          </View>
        ) : (
          <Body size="small" style={{ marginTop: 12 }}>
            Log your weight once a week, same time of day. Two entries and the chart appears.
          </Body>
        )}

        <LimeButton label="Log today's weight" icon="scale-outline" onPress={() => { const k = latest?.kg ?? 65; setWhole(Math.floor(k)); setTenth(Math.round((k % 1) * 10) % 10); setWheel(true); }} style={{ marginTop: 18 }} />
        {member.weights.some((w) => w.date === today()) ? (
          <Body size="micro" style={{ marginTop: 8 }}>
            Logged today · Saving again replaces it
          </Body>
        ) : null}
      </Card>

      {/* Food — 7-day energy bars next to the weight chart */}
      {!hideCal ? (
        <Card style={{ marginTop: 16 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
            <View>
              <Eyebrow>Food · last 7 days</Eyebrow>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 6 }}>
                <Display size="h1">{loggedDays ? fmtKcal(Math.round(days.reduce((a, d) => a + d.kcal, 0) / loggedDays)) : "—"}</Display>
                <Body size="small">kcal a day, average</Body>
              </View>
            </View>
            {target ? <Body size="small">target {fmtKcal(target.kcal)}</Body> : null}
          </View>
          {loggedDays ? (
            <View style={{ marginTop: 18 }}>
              <View style={{ height: 96, justifyContent: "flex-end" }}>
                {target ? (
                  <View style={{ position: "absolute", left: 0, right: 0, bottom: (target.kcal / maxKcal) * 96, height: 1, backgroundColor: colors.line }} />
                ) : null}
                <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 96 }}>
                  {days.map((d) => {
                    const h = d.count ? Math.max(6, (d.kcal / maxKcal) * 96) : 0;
                    const isToday = d.iso === today();
                    return (
                      <View key={d.iso} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                        <View style={{ width: "100%", height: h, borderRadius: 6, backgroundColor: isToday ? colors.green : colors.surface2, borderWidth: isToday || !d.count ? 0 : 1, borderColor: colors.line }} />
                      </View>
                    );
                  })}
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
                {days.map((d) => (
                  <Body key={d.iso} size="micro" style={{ flex: 1, textAlign: "center" }}>{d.label}</Body>
                ))}
              </View>
            </View>
          ) : (
            <Body size="small" style={{ marginTop: 12 }}>Log a meal on the Food screen and the week fills in here.</Body>
          )}
        </Card>
      ) : null}

      {/* Movement + water — the week in two lines */}
      <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
        <View style={{ flex: 1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingVertical: 14, alignItems: "center" }}>
          <Display size="h1" style={{ color: colors.lime }}>{weekMinutes}</Display>
          <Body size="micro" style={{ marginTop: 4, textAlign: "center" }}>Active min · 7 days</Body>
        </View>
        <View style={{ flex: 1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingVertical: 14, alignItems: "center" }}>
          <Display size="h1" style={{ color: colors.lime }}>{hideCal ? "—" : fmtKcal(weekBurn)}</Display>
          <Body size="micro" style={{ marginTop: 4, textAlign: "center" }}>Kcal burned</Body>
        </View>
      </View>

      <Card style={{ marginTop: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <Eyebrow>Water · last 7 days</Eyebrow>
          <Body size="small">{waterDays ? `${waterDays} day${waterDays === 1 ? "" : "s"} logged` : "Not logged yet"}</Body>
        </View>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 14 }}>
          {days.map((d) => {
            const p = d.waterGoal ? Math.min(1, d.water / d.waterGoal) : 0;
            const isToday = d.iso === today();
            return (
              <View key={d.iso} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                <View style={{ width: "100%", height: 40, borderRadius: 6, borderWidth: 1, borderColor: isToday ? colors.lime : colors.line, backgroundColor: colors.surface2, overflow: "hidden", justifyContent: "flex-end" }}>
                  <View style={{ height: `${p * 100}%`, backgroundColor: p >= 1 ? colors.green : colors.accentBorder }} />
                </View>
                <Body size="micro">{d.label}</Body>
              </View>
            );
          })}
        </View>
        <Body size="micro" style={{ marginTop: 10 }}>{glassMl} ml glasses · a full bar is the day's goal</Body>
      </Card>

      <LimeButton label="Ask a coach about your numbers" icon="logo-whatsapp" variant="outline" href={wa.general()} style={{ marginTop: 16 }} />
      <Sheet open={wheel} onClose={() => setWheel(false)} bg={theme === "dark" ? "#141a33" : "#ffffff"}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <Display size="h2">Today's weight</Display>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14 }}>
            <WheelPicker label="Kilograms" items={KG} value={whole} onChange={setWhole} />
            <Display size="h1">.</Display>
            <WheelPicker label="Tenths of a kilogram" items={TENTHS} value={tenth} onChange={setTenth} width={72} />
            <Body size="title">kg</Body>
          </View>
          <Body size="small" style={{ minHeight: 20, marginTop: 12, textAlign: "center", color: colors.gold }}>{jump >= 5 ? `That's ${jump.toFixed(1)} kg from your last entry. Is it right?` : ""}</Body>
          <LimeButton label={`Save ${kg.toFixed(1)} kg`} onPress={save} style={{ marginTop: 8 }} />
        </View>
      </Sheet>
    </Screen>
  );
}
