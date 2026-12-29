import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter";
import "@/components/editorial/editorial.css";
import "@/components/editorial/craft.css";
import { PlusMenu } from "@/components/editorial/PlusMenu";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import { MobileBar } from "@/components/app/MobileBar";
import { BackToTop } from "@/components/BackToTop";
import { Toaster } from "@/components/site/Toaster";
import { SiteNotice } from "@/components/sections/SiteNotice";
import { SmoothScroll } from "@/components/home/SmoothScroll";
import { EdShell } from "@/components/editorial/EdShell";
import { EdNav } from "@/components/editorial/EdNav";
import { EdIntro } from "@/components/editorial/EdIntro";
import { EdHero } from "@/components/editorial/EdHero";
import { EdMarquee } from "@/components/editorial/EdMarquee";
import { EdSteps } from "@/components/editorial/EdSteps";
import { EdMembers } from "@/components/editorial/EdMembers";
import { EdPlans } from "@/components/editorial/EdPlans";
import { EdClosing } from "@/components/editorial/EdClosing";
import { EdVisit } from "@/components/editorial/EdVisit";
import { EdApp } from "@/components/editorial/EdApp";
import { EdFaq } from "@/components/editorial/EdFaq";
import { EdFooter } from "@/components/editorial/EdFooter";
import { FOODS } from "@f7/content";
import { getPublishedTreks, getActiveAnnouncements } from "@/server/treks";

export const revalidate = 600; // saving in the admin refreshes it at once; this is for the date moving on

/** Today's IST calendar day — treks are filtered to upcoming, soonest first. */
function istToday() {
  return new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * v36 — a short homepage: hero → proof (the real floor and the Google rating)
 * → how it works → plans + app → FAQ → map → final CTA. What we train, in
 * detail, lives on /programmes.
 * Fixed layers (intro, nav, plan quick-view, selection drawer, cursor, phone
 * bar, chat) sit outside the smooth scroller so they stay put.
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
            {/* 1 hero: the result, without the fear */}
            <EdHero nextTrek={nextTrek} />
            <SiteNotice notices={notices} />
            {/* 2 social proof */}
            <EdMembers />
            <EdMarquee />
            {/* 3 how it works */}
            <EdSteps />
            {/* plans, and what every plan includes */}
            <EdPlans />
            <EdApp nextTrek={nextTrek} foodCount={FOODS.length} />
            {/* 4 FAQ */}
            <EdFaq />
            {/* 5 final CTA */}
            <EdVisit />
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
