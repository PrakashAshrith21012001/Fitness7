import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter";
import "@/components/editorial/editorial.css";
import "@/components/editorial/craft.css";
import type { Metadata } from "next";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import { MobileBar } from "@/components/app/MobileBar";
import { BackToTop } from "@/components/BackToTop";
import { SmoothScroll } from "@/components/home/SmoothScroll";
import { Toaster } from "@/components/site/Toaster";
import { EdClosing } from "@/components/editorial/EdClosing";
import { EdFooter } from "@/components/editorial/EdFooter";
import { EdNav } from "@/components/editorial/EdNav";
import { EdShell } from "@/components/editorial/EdShell";
import { EdSignature } from "@/components/editorial/EdSignature";
import { EdStory } from "@/components/editorial/EdStory";
import { PlusMenu } from "@/components/editorial/PlusMenu";
import { getPublishedTreks } from "@/server/treks";

export const revalidate = 600; // saving in the admin refreshes it at once; this is for the date moving on

export const metadata: Metadata = {
  title: "Programmes: strength, conditioning and monthly treks",
  description: "What you can train at Fitness 7 Gym Unisex, Dharmapuri: coached strength blocks, forty-minute conditioning and a guided hill trek every month. First session free.",
  alternates: { canonical: "/programmes" },
};

/** Today's IST calendar day. */
function istToday() {
  return new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

/** What we train, in detail. Kept off the homepage so that stays short. */
export default async function Programmes() {
  const { treks } = await getPublishedTreks();
  const today = istToday();
  const nextTrek = treks.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
  return (
    <div className="ed">
      <EdShell>
        <EdNav />
        <SmoothScroll>
          <main>
            <header id="top" className="ed-page-head">
              <p className="ed-eyebrow">Programmes</p>
              <h1 className="ed-serif">Three ways to <em className="ed-italic">get stronger.</em></h1>
              <p>Strength, conditioning and a hill trek every month. All of it coached, and your first session is free.</p>
            </header>
            <EdSignature nextTrek={nextTrek} />
            <EdStory />
            <EdClosing />
          </main>
          <EdFooter />
        </SmoothScroll>
      </EdShell>
      <MobileBar />
      <BackToTop />
      <PlusMenu />
      <ChatWidget fab={false} />
      <Toaster />
    </div>
  );
}
