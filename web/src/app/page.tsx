import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter";
import "@/components/editorial/editorial.css";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import { MobileBar } from "@/components/app/MobileBar";
import { Toaster } from "@/components/site/Toaster";
import { SiteNotice } from "@/components/sections/SiteNotice";
import { SmoothScroll } from "@/components/home/SmoothScroll";
import { EdShell } from "@/components/editorial/EdShell";
import { EdNav } from "@/components/editorial/EdNav";
import { EdIntro } from "@/components/editorial/EdIntro";
import { EdHero } from "@/components/editorial/EdHero";
import { EdStory } from "@/components/editorial/EdStory";
import { EdSignature } from "@/components/editorial/EdSignature";
import { EdMarquee } from "@/components/editorial/EdMarquee";
import { EdSteps } from "@/components/editorial/EdSteps";
import { EdMoments } from "@/components/editorial/EdMoments";
import { EdMembers } from "@/components/editorial/EdMembers";
import { EdPlans } from "@/components/editorial/EdPlans";
import { EdJournal } from "@/components/editorial/EdJournal";
import { EdClosing } from "@/components/editorial/EdClosing";
import { EdVisit } from "@/components/editorial/EdVisit";
import { EdApp } from "@/components/editorial/EdApp";
import { EdFooter } from "@/components/editorial/EdFooter";
import { FOODS } from "@f7/content";
import { getPublishedTreks, getActiveAnnouncements } from "@/server/treks";

export const revalidate = 60;

/** Today's IST calendar day — treks are filtered to upcoming, soonest first. */
function istToday() {
  return new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * v31 — editorial homepage, after the "Velora" reference: one story told as
 * you scroll. Opening scene → the art of showing up → signature programmes →
 * three steps → moments → members → plans → journal → closing → footer.
 * Fixed layers (nav, plan quick-view, selection drawer, cursor, phone bar,
 * chat) sit outside the smooth scroller so they stay put.
 */
export default async function Home() {
  const [{ treks }, notices] = await Promise.all([getPublishedTreks(), getActiveAnnouncements("site")]);
  const today = istToday();
  const nextTrek = treks.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;

  return (
    <div className="ed">
      <EdShell>
        <EdIntro />
        <EdNav />
        <SmoothScroll>
          <main>
            <EdHero />
            <SiteNotice notices={notices} />
            <EdStory />
            <EdSignature />
            <EdMarquee />
            <EdSteps />
            <EdMoments />
            <EdMembers />
            <EdPlans />
            <EdJournal nextTrek={nextTrek} />
            <EdApp nextTrek={nextTrek} foodCount={FOODS.length} />
            <EdVisit />
            <EdClosing />
          </main>
          <EdFooter />
        </SmoothScroll>
      </EdShell>
      <MobileBar />
      <ChatWidget />
      <Toaster />
    </div>
  );
}
