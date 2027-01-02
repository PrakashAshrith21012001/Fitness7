import { useEffect, useState } from "react";
import { Image, Platform, Pressable, ScrollView, View } from "react-native";
import { TextInput } from "@/components/Text";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { fmtKcal, isMealSlot, type MealSlot } from "@f7/content";
import { radius, type } from "@/theme";
import { useColors } from "@/theme/ThemeProvider";
import { useSession, today } from "@/state/session";
import { useTracker } from "@/state/tracker";
import { toThumb } from "@/lib/thumb";
import { MEALS, useFood, type DraftItem } from "@/state/food";
import { FoodItemRow } from "@/components/FoodItemRow";
import { Chips } from "@/components/Pickers";
import { Body, LimeButton } from "@/components/ui";
import { ScreenHeader } from "@/components/Screen";
import { SnapScan, useCountUp } from "@/components/SnapScan";
import { api, apiConfigured } from "@/lib/api";

/** In the browser version, only phones and tablets have a camera worth opening. */
const TOUCH = Platform.OS === "web" && typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;

const FIXTURE_ITEMS: DraftItem[] = [
  { name: "White rice (cooked)", foodId: "rice", grams: 220, portionLabel: "220 g", kcal: 286, proteinG: 5.9, carbsG: 61.6, fatG: 0.7, confidence: 0.82, source: "photo", needsConfirm: false, estimate: false, at: { x: 0.42, y: 0.5 } },
  { name: "Sambar", foodId: "sambar", grams: 140, portionLabel: "140 ml", kcal: 91, proteinG: 4.2, carbsG: 13.3, fatG: 2.2, confidence: 0.78, source: "photo", needsConfirm: false, estimate: true, at: { x: 0.7, y: 0.3 } },
  { name: "Curd", foodId: "curd", grams: 120, portionLabel: "120 g", kcal: 72, proteinG: 3.7, carbsG: 3.6, fatG: 4.8, confidence: 0.8, source: "photo", needsConfirm: false, estimate: false, at: { x: 0.72, y: 0.66 } },
  { name: "Papad / appalam (fried)", foodId: "papad", grams: 24, portionLabel: "2 × papad", kcal: 101, proteinG: 3.8, carbsG: 10.8, fatG: 4.6, confidence: 0.7, source: "photo", needsConfirm: true, estimate: true, at: { x: 0.25, y: 0.2 } },
];

/**
 * Snap it. Camera or gallery → resized on the phone (≤1024 px JPEG) →
 * read at once by Claude on the gym's server → the same editable list as Type it, each line with a confidence
 * pill. Nothing is saved until "Looks right — add". The gym's server
 * passes the photo on to Claude and keeps nothing; a thumbnail stays on the phone.
 */
export default function SnapFood() {
  const colors = useColors();
  const router = useRouter();
  const { member } = useSession();
  const { analysePhoto, addItems, defaultSlot } = useFood();
  const params = useLocalSearchParams<{ fixture?: string; meal?: string; date?: string }>();
  const [uri, setUri] = useState<string | null>(null);
  const [b64, setB64] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<DraftItem[] | null>(null);
  const [plate, setPlate] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [closed, setClosed] = useState(false);
  // ask before anyone takes a photo, not after
  useEffect(() => {
    if (!apiConfigured || params.fixture === "1") return;
    api<{ ready: boolean }>("/api/food/photo", { timeoutMs: 12_000 }).then((r) => setClosed(r.ready === false)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [slot, setSlot] = useState<MealSlot>(isMealSlot(params.meal) ? params.meal : defaultSlot());
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today();
  const { addSnap } = useTracker();
  const hide = !!member?.hideCalories;

  // Dev only: ?fixture=1 shows the bundled sample plate with a canned result, for screenshots without an API key.
  useEffect(() => {
    if (!__DEV__ && process.env.EXPO_PUBLIC_ALLOW_FIXTURES !== "1") return;
    if (params.fixture !== "1") return;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const asset = require("@/assets/fixtures/plate.jpg") as number | { uri: string };
    setUri(typeof asset === "number" ? Image.resolveAssetSource(asset).uri : asset.uri);
    setPlate("Steel plate: a mound of white rice, a katori of sambar, a katori of curd, two papads, a tumbler beside.");
    setItems(FIXTURE_ITEMS);
  }, [params.fixture]);

  const pick = async (from: "camera" | "library") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setNote(null);
    setItems(null);
    setPlate(null);
    try {
      if (from === "camera" && Platform.OS !== "web") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setNote("Camera permission is off — allow it in your phone's settings, or pick from the gallery.");
          return;
        }
      }
      const res =
        from === "camera"
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.9, exif: false })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.9, exif: false, allowsMultipleSelection: false });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      // Longest side 1024 px, JPEG 0.8 → typically 150–400 KB, well under the route's 600 KB cap
      const landscape = (asset.width ?? 1) >= (asset.height ?? 1);
      const out = await manipulateAsync(asset.uri, [{ resize: landscape ? { width: 1024 } : { height: 1024 } }], { compress: 0.8, format: SaveFormat.JPEG, base64: true });
      setUri(out.uri);
      setB64(out.base64 ?? null);
      if (out.base64) void analyse(out.base64); // straight to it; a hint can still be added and tried again
    } catch {
      setNote("Couldn't open that photo. Try another one.");
    }
  };

  const analyse = async (data = b64) => {
    if (!data || busy) return;
    setBusy(true);
    setNote(null);
    setFailed(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const res = await analysePhoto(data, hint.trim() || undefined);
      setItems(res.items);
      setPlate(res.plateDescription ?? null);
      setNote(res.notes);
      if (res.mealSlot && !isMealSlot(params.meal)) setSlot(res.mealSlot);
      if (!res.items.length && !res.notes) setNote("Couldn't make out a meal — try a clearer photo from above, or type it.");
    } catch (e) {
      setFailed(true);
      setNote((e as Error).message || "Couldn't analyse that photo. Try again, or type the meal.");
    } finally {
      setBusy(false);
    }
  };

  const total = (items ?? []).reduce((a, b) => a + b.kcal, 0);
  const shownTotal = useCountUp(Math.round(total));
  const label = MEALS.find((m) => m.id === slot)?.label.toLowerCase() ?? slot;

  const save = async () => {
    if (!items?.length) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await addItems(items, slot, date);
    // Keep a small thumbnail on this phone for "Browse all your past snaps".
    if (uri) {
      try {
        const thumb = await toThumb(uri, undefined, undefined, 320);
        await addSnap({ date, meal: slot, thumb, kcal: Math.round(total), names: items.map((i) => i.name) });
      } catch {
        /* the log is saved; the thumbnail is a nice-to-have */
      }
    }
    router.back();
  };

  const source = (label: string, icon: keyof typeof Ionicons.glyphMap, go: () => void) => (
    <Pressable
      onPress={go}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        { flex: 1, minHeight: 96, alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
        pressed && { borderColor: colors.green },
      ]}
    >
      <Ionicons name={icon} size={26} color={colors.lime} />
      <Body size="small" muted={false} style={{ fontWeight: "600" }}>{label}</Body>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "transparent" }}>
      <ScreenHeader title="Snap it" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 160 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {!uri ? (
        <>
          {closed ? (
            <View style={{ marginBottom: 14, borderRadius: radius.lg, backgroundColor: colors.surface, padding: 16 }}>
              <Body muted={false} style={{ fontWeight: "600" }}>Photo reading opens soon</Body>
              <Body size="small" style={{ marginTop: 4 }}>The gym is switching it on. Until then, type what you ate and it counts the same.</Body>
              <LimeButton label="Type the meal" icon="create-outline" onPress={() => router.replace(`/food/add?meal=${slot}` as never)} style={{ marginTop: 14 }} />
            </View>
          ) : null}
          {!closed ? (
            <>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {Platform.OS !== "web" || TOUCH ? source("Take a photo", "camera-outline", () => pick("camera")) : null}
            {source("Gallery", "images-outline", () => pick("library"))}
          </View>
          <Body size="small" style={{ marginTop: 14 }}>
            Shoot from above with the whole plate in frame. A spoon or a tumbler next to it helps with portion size. Your photo goes to Claude, an AI service, to be read. The gym doesn't keep it; only a small copy stays on this phone.
          </Body>
            </>
          ) : null}
        </>
      ) : (
        <>
          <SnapScan uri={uri} busy={busy} items={items} hideCalories={hide} />
          <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
            <Pressable disabled={busy} onPress={() => pick("library")} accessibilityRole="button" accessibilityLabel="Choose another photo" style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 4 }}>
              <Body size="small" style={{ color: colors.lime, fontWeight: "600" }}>Change photo</Body>
            </Pressable>
          </View>
          {!items?.length && !busy ? (
            <>
              <View style={{ marginTop: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14 }}>
                <TextInput
                  value={hint}
                  onChangeText={(v) => setHint(v.slice(0, 120))}
                  placeholder="Optional hint — e.g. lunch at home, hotel meals"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Hint about the meal"
                  style={{ minHeight: 48, color: colors.white, ...type.body }}
                />
              </View>
              <LimeButton label={failed || note ? "Try again" : "Read this photo"} icon={failed || note ? "refresh" : "sparkles"} onPress={() => void analyse()} style={{ marginTop: 14 }} />
            </>
          ) : null}
        </>
      )}

      {plate ? (
        <View style={{ marginTop: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accentBorder, backgroundColor: colors.limeSoft, padding: 12 }}>
          <Body size="micro" style={{ marginBottom: 4 }}>What it saw</Body>
          <Body size="small" muted={false}>{plate}</Body>
        </View>
      ) : null}

      {note ? (
        <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start", marginTop: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 12 }}>
          <Ionicons name="information-circle-outline" size={18} color={colors.lime} />
          <Body size="small" muted={false} style={{ flex: 1 }}>{note}</Body>
        </View>
      ) : null}

      {items?.length ? (
        <>
          <View style={{ marginTop: 18 }}>
            <Body size="micro" style={{ marginBottom: 8 }}>Meal</Body>
            <Chips value={slot} options={MEALS} onChange={setSlot} />
          </View>
          <Body size="small" style={{ marginTop: 16 }}>Portions from a photo are estimates. Check the ones marked, adjust with the buttons, then add.</Body>
          <View style={{ marginTop: 10, gap: 10 }}>
            {items.map((it, i) => (
              <FoodItemRow
                key={`${it.foodId ?? it.name}-${i}`}
                item={it}
                hideCalories={hide}
                onChange={(next) => setItems((list) => (list ?? []).map((x, j) => (j === i ? next : x)))}
                onRemove={() => setItems((list) => (list ?? []).filter((_, j) => j !== i))}
              />
            ))}
          </View>
        </>
      ) : null}
      </ScrollView>

      {items?.length ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 20, paddingTop: 12, backgroundColor: "rgba(12,34,41,0.96)", borderTopWidth: 1, borderTopColor: colors.line }}>
          {!hide ? (
            <Body size="small" style={{ textAlign: "center", marginBottom: 10 }}>
              {items.length} item{items.length === 1 ? "" : "s"} · {fmtKcal(shownTotal)} kcal
            </Body>
          ) : null}
          <LimeButton label={`Looks right — add to ${label}`} icon="checkmark" onPress={save} />
        </View>
      ) : null}
    </View>
  );
}
