import { useState } from "react";
import { LimeButton } from "@/components/ui";
import { drawStory, type Story } from "@/lib/story";

/** In the browser: the phone's share sheet where there is one, otherwise the picture downloads. */
export function StoryShare({ story, style }: { story: Story; style?: object }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const blob = await drawStory(story);
      const file = new File([blob], "fitness7-visit.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else {
        const url = URL.createObjectURL(blob);
        Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    } catch { /* closed without sharing */ }
    setBusy(false);
  };
  return <LimeButton label="Share to Stories" icon="logo-instagram" variant="outline" disabled={busy} onPress={go} style={style} />;
}
