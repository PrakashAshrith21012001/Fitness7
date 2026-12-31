import { useEffect, useState } from "react";
import { Share, View } from "react-native";
import { Text } from "@/components/Text";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { brand, contact, trainers, wa } from "@f7/content";
import { Linking } from "react-native";
import { useColors } from "@/theme/ThemeProvider";
import { prettyPhone, useSession, today } from "@/state/session";
import { Body, Card, Display, Eyebrow, LimeButton } from "@/components/ui";
import { Screen } from "@/components/Screen";
import { WeekStrip } from "@/components/WeekStrip";
import { AvatarStack, Dialog, Stars, Tooltip } from "@/components/parts";
import { lastScan, scanError, sendRating, type Scan } from "@/lib/scan";
import { DrawCheck } from "@/components/extras";
import { StoryShare } from "@/components/StoryShare";
import { monthStory } from "@/lib/story";
import { ArcRuler } from "@/components/look";
import { useTr } from "@/lib/lang";

const TIP = "f7-tip-scan";
const EFFORT = ["", "Very easy", "Very easy", "Easy", "Easy", "Moderate", "Moderate", "Hard", "Hard", "Very hard", "All out"];

/**
 * Check in: scan the QR at the desk. Afterwards the same screen asks how the
 * session went. Those ratings are what the owner sees under Reports.
 */
export default function CheckIn() {
  const colors = useColors();
  const router = useRouter();
  const { done } = useLocalSearchParams<{ done?: string }>();
  const { member } = useSession();
  const tr = useTr();
  const [scan, setScan] = useState<Scan | null>(null);
  const [welcome, setWelcome] = useState(false);
  const [tip, setTip] = useState(false);
  const [stars, setStars] = useState(0);
  const [effort, setEffort] = useState(5);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void lastScan(today()).then((s) => { setScan(s); if (done === "1" && s) setWelcome(true); });
    AsyncStorage.getItem(TIP).then((v) => setTip(!v)).catch(() => {});
  }, [done]);

  if (!member) return null;
  const inToday = !!scan || member.checkins.includes(today());
  const hideTip = () => { setTip(false); AsyncStorage.setItem(TIP, "1").catch(() => {}); };
  const rate = async () => {
    if (!scan || !stars) return;
    setSending(true);
    setError("");
    setScan({ ...scan, rated: true }); // thank them now; bring the card back if it didn't save
    try {
      await sendRating(scan, stars, effort);
    } catch (e) {
      setScan({ ...scan, rated: false });
      setError(scanError(e).replace("Ask the desk to mark you in.", "Try again in a moment."));
    }
    setSending(false);
  };
  const coaches = trainers.map((t) => t.name.replace(/^Coach\s+/i, ""));

  return (
    <Screen title="Check in">
      {inToday ? (
        <Card accent style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.success, alignItems: "center", justifyContent: "center" }}>
            <DrawCheck size={30} color={colors.black} />
          </View>
          <View style={{ flex: 1 }}>
            <Body size="title" muted={false} style={{ fontWeight: "700" }}>You're in today</Body>
            <Body size="small">{scan ? `Visit ${scan.visits} this month` : `${member.checkins.length} visits so far`}</Body>
          </View>
        </Card>
      ) : (
        <Card style={{ paddingTop: 24 }}>
          <Display size="h2">Scan when you walk in</Display>
          <Body style={{ marginTop: 6, marginBottom: 20 }}>The QR is on the screen at the front desk.{member.phone ? ` You'll be checked in as ${prettyPhone(member.phone)}.` : ""}</Body>
          <Tooltip show={tip} onHide={hideTip} text="Tap here, then point at the QR">
            <LimeButton label="Scan to check in" icon="qr-code" onPress={() => { hideTip(); router.push("/scan"); }} style={{ paddingVertical: 20 }} />
          </Tooltip>
        </Card>
      )}

      {inToday ? <StoryShare story={monthStory(member.checkins, today())} style={{ marginTop: 16 }} /> : null}

      {scan && !scan.rated ? (
        <Card style={{ marginTop: 16 }}>
          <Display size="h2">How was the session?</Display>
          <View style={{ marginTop: 10 }}><Stars value={stars} onChange={setStars} /></View>
          {stars ? (
            <>
              <Text style={{ color: colors.white, fontSize: 27, lineHeight: 32, fontWeight: "300", textAlign: "center", marginTop: 24 }}>{tr("How hard was it?")}</Text>
              <View style={{ alignSelf: "center", backgroundColor: colors.surface2, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8, marginTop: 10 }}><Text style={{ color: colors.white, fontSize: 14.5, fontWeight: "500" }}>{EFFORT[effort]}</Text></View>
              <View style={{ marginHorizontal: -20, marginTop: 8 }}><ArcRuler value={effort} onChange={setEffort} min={1} max={10} step={1} major={1} spread={3} label="How hard was it, 1 to 10" /></View>
              <Text style={{ color: colors.white, fontSize: 54, lineHeight: 58, fontWeight: "500", textAlign: "center", marginTop: -8 }}>{effort}<Text style={{ fontSize: 17, fontWeight: "400", color: colors.muted }}> of 10</Text></Text>
              <LimeButton label={sending ? "Sending" : "Send rating"} disabled={sending} onPress={rate} style={{ marginTop: 14 }} />
              {error ? <Body size="small" style={{ color: colors.danger, marginTop: 10 }}>{error}</Body> : null}
            </>
          ) : null}
        </Card>
      ) : scan?.rated ? <Body style={{ marginTop: 16, textAlign: "center" }}>Thanks for rating today's session.</Body> : null}

      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <Eyebrow>This week</Eyebrow>
          {member.streakWeeks ? <Body size="small" style={{ color: colors.lime, fontWeight: "600" }}>{member.streakWeeks} week{member.streakWeeks === 1 ? "" : "s"} running</Body> : null}
        </View>
        <WeekStrip checkins={member.checkins} />
      </Card>

      <Card style={{ marginTop: 16 }} onPress={() => void Linking.openURL(wa.general()).catch(() => {})} accessibilityLabel={`Message coaches ${coaches.join(" and ")} on WhatsApp`}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <AvatarStack names={coaches} />
          <View style={{ flex: 1 }}>
            <Body muted={false} style={{ fontWeight: "700" }}>{coaches.join(" and ")}</Body>
            <Body size="small">Your coaches. Message them on WhatsApp.</Body>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </View>
      </Card>

      <LimeButton
        label="Bring a friend"
        icon="people"
        variant="outline"
        onPress={() => Share.share({ message: `Come train with me at ${brand.fullName}, ${brand.city}. Your first session is free. ${contact.mapsUrl}` }).catch(() => {})}
        style={{ marginTop: 16 }}
      />

      <Dialog open={welcome} onClose={() => setWelcome(false)} label="Checked in">
        {scan ? (
          <View style={{ alignItems: "center" }}>
            <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: colors.success, alignItems: "center", justifyContent: "center" }}><DrawCheck size={52} color={colors.black} delay={260} /></View>
            <Display size="h1" style={{ marginTop: 18, textAlign: "center" }}>{scan.already ? `You're already in, ${scan.name}` : `You're in, ${scan.name}`}</Display>
            <Body style={{ marginTop: 8, textAlign: "center" }}>Visit {scan.visits} this month. {scan.todayCount === 1 ? "You're the first one in today." : `${scan.todayCount} members have trained today.`}</Body>
            <LimeButton label="Start training" onPress={() => setWelcome(false)} style={{ marginTop: 22, minWidth: 220 }} />
          </View>
        ) : null}
      </Dialog>
    </Screen>
  );
}
