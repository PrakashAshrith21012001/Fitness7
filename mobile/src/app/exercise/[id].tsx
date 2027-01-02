import { Component, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { exerciseById, MUSCLE_LABEL, type Exercise } from "@f7/content";
import { P } from "@/components/cult";
import { PressScale } from "@/components/motion";
import { IconBtn } from "@/components/look";
import { GlassSlider } from "@/components/GlassSlider";
import { OnPhoto } from "@/theme/ThemeProvider";
import { useLifts } from "@/lib/lifts";
import { BodyFigure } from "@/components/BodyFigure";
import { fromBehind, litFrom } from "@/lib/body";
import { today } from "@/state/session";
import { classPhoto } from "@/lib/photos";

/**
 * One exercise at a time. The film plays behind warm glass; you set the weight
 * and reps, press the round button when a set is done, and the rest is counted
 * for you. Sets are remembered, so next time it starts where you left off.
 */

const REST = 60;
const VIDEO = require("@/assets/video/gym.mp4");

class VideoBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Player() {
  const player = useVideoPlayer(VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        player.muted = true;
        player.play();
      } catch {
        /* not ready */
      }
    }, 150);
    return () => clearTimeout(t);
  }, [player]);
  return (
    <View style={{ flex: 1 }}>
      <VideoView player={player} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />
      {status !== "readyToPlay" ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", backgroundColor: "#0d2c38" }]}>
          <ActivityIndicator color="#9aa1b8" />
        </View>
      ) : null}
    </View>
  );
}

export default function ExerciseScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cur, setCur] = useState(id ?? "");
  const found = exerciseById(cur) ?? exerciseById(id ?? "");
  const close = () => (router.canGoBack() ? router.back() : router.replace("/fitness"));

  if (!found) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000", paddingTop: insets.top }}>
        <StatusBar style="light" />
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", alignSelf: "flex-end" }}>
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>
        <P style={{ padding: 16 }}>Exercise not found.</P>
      </View>
    );
  }
  const { exercise, block, workout } = found;
  // the whole workout runs through, block after block
  const all = workout.blocks.flatMap((b) => b.exercises);
  const at = all.findIndex((e) => e.id === exercise.id);
  const prev = all[at - 1];
  const next = all[at + 1];

  const poster = <Image source={classPhoto("strength")} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />;
  return <Set key={exercise.id} poster={poster} exercise={exercise} title={`${workout.focus} day`} part={`${block.title}, ${all.findIndex((e) => e.id === exercise.id) + 1} of ${all.length}`} onPrev={prev ? () => setCur(prev.id) : undefined} onNext={next ? () => setCur(next.id) : close} last={!next} onClose={close} />;
}

function Set({ poster, exercise, title, part, onPrev, onNext, last, onClose }: { poster: ReactNode; exercise: Exercise; title: string; part: string; onPrev?: () => void; onNext: () => void; last: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { height: tall } = useWindowDimensions();
  const { book, addSet } = useLifts();
  const m = /(\d+)\s*×\s*(\d+)\s*(s)?/.exec(exercise.volume);
  const sets = m ? Number(m[1]) : 1;
  const timed = !!m?.[3] || !m;
  const before = book[exercise.id]?.at(-1);
  const [kg, setKg] = useState<number | null>(null);
  const [reps, setReps] = useState(m ? Number(m[2]) : 12);
  const [done, setDone] = useState(0);
  const [rest, setRest] = useState(0);
  const weight = kg ?? before?.kg ?? 0;
  useEffect(() => {
    if (!rest) return;
    const t = setTimeout(() => {
      if (rest === 1) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setRest(rest - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [rest]);
  const finish = () => {
    if (rest) return setRest(0);
    if (done >= sets) return onNext();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    addSet(exercise.id, weight, reps);
    setDone(done + 1);
    if (done + 1 < sets) setRest(REST);
  };
  const all = done >= sets;
  const say = rest ? `Rest and take a slow breath. Next set in 0:${String(rest).padStart(2, "0")}` : all ? (last ? "That was the last one. Well done." : "All sets done. On to the next.") : exercise.cue;
  const round = (icon: keyof typeof Ionicons.glyphMap, label: string, onPress: (() => void) | undefined, big?: boolean) => (
    <PressScale onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: big ? 78 : 64, height: big ? 78 : 64, borderRadius: 40, backgroundColor: big ? "#fff" : "rgba(255,255,255,0.2)", borderWidth: big ? 0 : 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={icon} size={big ? 30 : 21} color={big ? "#b32a0c" : "#fff"} />
    </PressScale>
  );
  return (
    <View style={{ flex: 1, backgroundColor: "#0d2c38" }}>
      <StatusBar style="light" />
      <View style={StyleSheet.absoluteFill}>
        {poster}
        <VideoBoundary fallback={null}><Player /></VideoBoundary>
      </View>
      <LinearGradient pointerEvents="none" colors={["rgba(10,44,60,0.86)", "rgba(26,92,116,0.5)", "rgba(12,48,64,0.9)", "rgba(6,22,30,0.97)"]} locations={[0, 0.36, 0.66, 1]} style={StyleSheet.absoluteFill} />
      <OnPhoto>
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconBtn glass icon="chevron-down" label="Close" onPress={onClose} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "600" }}>{title}</Text>
            <Text style={{ color: "#fff", fontSize: 13.5 }}>{part}</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end", paddingHorizontal: 20, paddingTop: 20, paddingBottom: Math.max(insets.bottom, 14) + 16 }} showsVerticalScrollIndicator={false}>
          {/* every set you finish lights the muscle you worked */}
          {tall >= 700 ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 14 }}>
              <LinearGradient colors={["rgba(6,22,30,0)", "rgba(6,22,30,0.5)", "rgba(6,22,30,0)"]} style={{ position: "absolute", left: -20, right: -20, top: -30, bottom: -10 }} pointerEvents="none" />
              <BodyFigure height={Math.min(330, tall - insets.top - insets.bottom - 540)} back={fromBehind(exercise.muscles)} lit={{ ...litFrom(exercise.muscles.slice(1), done ? 0.3 + 0.3 * (done / sets) : 0), ...litFrom(exercise.muscles.slice(0, 1), done ? 0.65 + 0.35 * (done / sets) : 0) }} label={`${done} of ${sets} sets, ${MUSCLE_LABEL[exercise.muscles[0]].toLowerCase()} ${done ? "lit" : "not lit yet"}`} />
            </View>
          ) : null}
          <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }} accessible accessibilityLabel={`${done} of ${sets} sets done`}>
            {Array.from({ length: sets }, (_, k) => <View key={k} style={{ width: k === done ? 34 : 24, height: 5, borderRadius: 3, backgroundColor: k < done ? "#fff" : "rgba(255,255,255,0.35)" }} />)}
            <Text style={{ color: "#fff", fontSize: 14.5, fontWeight: "600", marginLeft: 6 }}>{all ? "Done" : `Set ${done + 1} of ${sets}`}</Text>
          </View>
          <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 36, lineHeight: 40, fontWeight: "600", letterSpacing: -0.6, marginTop: 12 }}>{exercise.name}</Text>
          <Text accessibilityLiveRegion="polite" style={{ color: "#fff", fontSize: 16, lineHeight: 22, marginTop: 6, minHeight: 44 }}>{say}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 8, marginBottom: 16 }}>
            {exercise.muscles.map((x) => <View key={x} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.18)" }}><Text style={{ color: "#fff", fontSize: 13, fontWeight: "500" }}>{MUSCLE_LABEL[x]}</Text></View>)}
          </View>
          <View style={{ gap: 10 }}>
            <GlassSlider label="Weight" value={weight} min={0} max={150} step={2.5} text={weight ? `${weight} kg` : "Body weight"} onChange={setKg} />
            <GlassSlider label={timed ? "Seconds" : "Reps"} value={reps} min={timed ? 10 : 1} max={timed ? 120 : 30} step={timed ? 5 : 1} text={timed ? `${reps} s` : String(reps)} onChange={setReps} />
          </View>
          {before && before.date !== today() ? <Text style={{ color: "#fff", fontSize: 13.5, marginTop: 10 }}>Last time: {before.kg ? `${before.kg} kg` : "body weight"}, {before.reps} {timed ? "seconds" : "reps"}</Text> : null}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 18, marginTop: 20 }}>
            {round("play-skip-back", "Exercise before", onPrev)}
            {round(rest ? "play" : all ? "arrow-forward" : "checkmark", rest ? "Skip the rest" : all ? (last ? "Finish" : "Next exercise") : "Set done", finish, true)}
            {round("play-skip-forward", last ? "Finish" : "Next exercise", onNext)}
          </View>
        </ScrollView>
      </OnPhoto>
    </View>
  );
}
