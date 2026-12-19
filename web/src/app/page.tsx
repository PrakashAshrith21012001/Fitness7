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
import { EdHero } from "@/components/editorial/EdHero";
import { EdSteps } from "@/components/editorial/EdSteps";
import { EdPlans } from "@/components/editorial/EdPlans";
import { EdClosing } from "@/components/editorial/EdClosing";
import { EdVisit } from "@/components/editorial/EdVisit";
import { EdApp } from "@/components/editorial/EdApp";
import { EdFloor } from "@/components/editorial/EdFloor";
import { EdProgrammes } from "@/components/editorial/EdProgrammes";
import { EdProof } from "@/components/editorial/EdProof";
import { EdFaq } from "@/components/editorial/EdFaq";
import { EdFooter } from "@/components/editorial/EdFooter";
import { FOODS } from "@f7/content";
import { getPublishedTreks, getActiveAnnouncements } from "@/server/treks";

export const revalidate = 60;

/** Today's IST calendar day — treks are filtered to upcoming, soonest first. */
function istToday() {
  return new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * v32 — editorial homepage, ordered the way a visitor decides:
 * what it is (hero, free session) → what it's really like (the real floor) →
 * what you can do (programmes) → how you start (three steps) → who says so
 * (Google rating) → what it costs (plans) → what you also get (the app) →
 * what's stopping you (FAQ) → where it is (map) → last ask (closing).
 * Fixed layers (nav, plan quick-view, cursor, phone bar, chat) sit outside
 * the smooth scroller so they stay put.
 */
export default async function Home() {
  const [{ treks }, notices] = await Promise.all([getPublishedTreks(), getActiveAnnouncements("site")]);
  const today = istToday();
  const nextTrek = treks.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;

  return (
    <div className="ed">
      <EdShell>
        <EdNav />
        <SmoothScroll>
          <main>
            <EdHero />
            <SiteNotice notices={notices} />
            <EdFloor />
            <EdProgrammes nextTrek={nextTrek} />
            <EdSteps />
            <EdProof />
            <EdPlans />
            <EdApp nextTrek={nextTrek} foodCount={FOODS.length} />
            <EdFaq />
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
