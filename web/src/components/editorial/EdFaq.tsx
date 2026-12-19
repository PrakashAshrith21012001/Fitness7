import { faqs, waLink } from "@f7/content";

/**
 * The questions people ask before they walk in. Native <details>, so it works
 * with a keyboard and a screen reader without any script.
 */
export function EdFaq() {
  return (
    <section id="faq" className="ed-faq" aria-label="Questions before you visit">
      <div className="ed-faq-head">
        <p className="ed-eyebrow ed-muted">Before you visit</p>
        <h2 className="ed-serif">Questions, <em className="ed-italic">answered.</em></h2>
        <p>Something we haven&apos;t covered? Ask the desk on WhatsApp.</p>
        <a className="ed-faq-ask" href={waLink("Hi Fitness 7! I have a question before I join.")} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
      </div>
      <div className="ed-faq-list">
        {faqs.map((f, k) => (
          <details key={f.q} open={k === 0}>
            <summary>
              <span>{f.q}</span>
              <i aria-hidden />
            </summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
