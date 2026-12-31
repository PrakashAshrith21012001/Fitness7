import { useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useSession, today } from "@/state/session";
import { useBookings } from "@/state/bookings";
import "@/lib/webQr";
import { looksLikeOurs, scanError, sendScan } from "@/lib/scan";
import { CultButton } from "@/components/cult";
import { useTr } from "@/lib/lang";

/** Point at the QR on the desk screen; the first good read checks you in and goes back. */
export default function ScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tr = useTr();
  const { member, recordCheckIn } = useSession();
  const { bookings, markAttendance } = useBookings();
  const [permission, ask] = useCameraPermissions();
  const [state, setState] = useState<"looking" | "sending" | "failed">("looking");
  const [message, setMessage] = useState("");
  const busy = useRef(false);

  const onCode = async (data: string) => {
    if (busy.current) return;
    busy.current = true;
    if (!looksLikeOurs(data)) {
      setMessage("That isn't the gym's check-in QR. Look for the one at the desk.");
      setTimeout(() => { busy.current = false; }, 1200);
      return;
    }
    setState("sending");
    try {
      await sendScan(data, member?.phone, today());
      await recordCheckIn();
      const mine = bookings.find((b) => b.date === today() && b.status === "confirmed");
      if (mine) await markAttendance(mine.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace({ pathname: "/checkin", params: { done: "1" } });
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setMessage(scanError(e));
      setState("failed");
    }
  };
  const again = () => { setMessage(""); setState("looking"); busy.current = false; };
  const close = () => (router.canGoBack() ? router.back() : router.replace("/checkin"));

  return (
    <View style={{ flex: 1, backgroundColor: "#05070f" }}>
      {permission?.granted && state !== "failed" ? (
        <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={state === "looking" ? (r) => void onCode(r.data) : undefined} />
      ) : null}
      <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, justifyContent: "space-between" }}>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close scanner" style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(5,7,15,0.7)" }}>
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>

        {permission?.granted && state !== "failed" ? (
          <View style={{ alignSelf: "center", width: 250, height: 250, borderRadius: 32, borderWidth: 4, borderColor: "#ffffff", alignItems: "center", justifyContent: "center" }}>
            {state === "sending" ? <ActivityIndicator size="large" color="#fff" /> : null}
          </View>
        ) : null}

        <View style={{ borderRadius: 20, padding: 20, backgroundColor: "rgba(5,7,15,0.82)" }} accessibilityLiveRegion="polite">
          {!permission ? <ActivityIndicator color="#fff" /> : !permission.granted ? (
            <>
              <Text style={s.title}>{tr("Turn on the camera")}</Text>
              <Text style={s.body}>{tr("The app uses your camera to read the check-in QR at the desk.")}</Text>
              {permission.canAskAgain ? <CultButton label="Allow camera" onPress={() => void ask()} style={{ marginTop: 16 }} /> : <CultButton label="Open phone settings" onPress={() => void Linking.openSettings()} style={{ marginTop: 16 }} />}
            </>
          ) : state === "failed" ? (
            <>
              <Text style={s.title}>{tr("Not checked in yet")}</Text>
              <Text style={s.body}>{message}</Text>
              <CultButton label="Scan again" onPress={again} style={{ marginTop: 16 }} />
            </>
          ) : (
            <>
              <Text style={s.title}>{tr(state === "sending" ? "Checking you in" : "Scan the QR at the desk")}</Text>
              <Text style={s.body}>{message || tr("Hold your phone so the code fills the square.")}</Text>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({ title: { color: "#fff", fontSize: 20, fontWeight: "600" }, body: { color: "rgba(255,255,255,0.8)", fontSize: 15, lineHeight: 22, marginTop: 6 } });
