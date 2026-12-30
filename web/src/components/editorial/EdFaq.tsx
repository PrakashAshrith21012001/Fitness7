import { faqs, waLink } from "@f7/content";
import { ED } from "./content";
import { CardStack, TwoLine } from "./craft";
import { FaqList } from "./FaqList";

/**
 * The questions people ask before they walk in. The answers are in
 * the page itself, so search engines read them too.
 */
export function EdFaq() {
  return (
    <section id="faq" className="ed-faq" aria-label="Questions before you visit">
      <div className="ed-faq-head">
        <p className="ed-eyebrow ed-muted">Before you visit</p>
        <TwoLine a="Questions," b={<em className="ed-italic">answered.</em>} />
        <p>Something we haven&apos;t covered? Ask the desk on WhatsApp.</p>
        <a className="ed-faq-ask" href={waLink("Hi Fitness 7! I have a question before I join.")} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
        <div>
          <CardStack images={[`${ED}/journal-trek.webp`, `${ED}/moment-4.webp`, `${ED}/story-trek.webp`]} href="/programmes#treks" caption="And once a month, we leave the building. See the treks" />
        </div>
      </div>
      <FaqList items={faqs.map(({ q, a }) => ({ q, a }))} />
    </section>
  );
}
