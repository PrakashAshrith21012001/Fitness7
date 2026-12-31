import { useRef, useState } from "react";
import { View } from "react-native";
import { Text } from "@/components/Text";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { LimeButton } from "@/components/ui";
import type { Story } from "@/lib/story";

/** Makes a tall picture of the visit and opens the phone's share sheet, where Instagram and WhatsApp status both take it. */
export function StoryShare({ story, style }: { story: Story; style?: object }) {
  const card = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const uri = await captureRef(card, { format: "png", width: 1080, height: 1920 });
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share to Stories" });
    } catch { /* closed without sharing */ }
    setBusy(false);
  };
  return (
    <View>
      <LimeButton label="Share to Stories" icon="logo-instagram" variant="outline" disabled={busy} onPress={go} style={style} />
      <View pointerEvents="none" style={{ position: "absolute", left: -2000, top: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View ref={card} collapsable={false} style={{ width: 360, height: 640, backgroundColor: "#0f1428", paddingHorizontal: 32, justifyContent: "center" }}>
          <Text allowFontScaling={false} style={{ color: "#a5dc3f", fontSize: 17, fontWeight: "600" }}>FITNESS 7</Text>
          <Text allowFontScaling={false} style={{ color: "#fff", fontSize: 128, lineHeight: 136, fontWeight: "600", letterSpacing: -5, marginTop: 12 }}>{story.big}</Text>
          <Text allowFontScaling={false} style={{ color: "#fff", fontSize: 26, lineHeight: 32, fontWeight: "700" }}>{story.line}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 28, gap: 7 }}>
            {story.days.map((on, i) => <View key={i} style={{ width: 36, height: 36, borderRadius: 16, backgroundColor: on ? "#a5dc3f" : "rgba(255,255,255,0.1)" }} />)}
          </View>
          <Text allowFontScaling={false} style={{ color: "rgba(255,255,255,0.75)", fontSize: 15, marginTop: 28 }}>{story.foot}</Text>
        </View>
      </View>
    </View>
  );
}
