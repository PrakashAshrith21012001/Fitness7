import { contact, publishedReviews, reviews } from "@f7/content";
import { Arrow } from "./EdShell";

/**
 * Social proof, kept honest: the real Google rating and review count, and a
 * link to read the reviews in members' own words. Quotes appear only from
 * `publishedReviews` (real Google reviews the member agreed to share); while
 * that list is empty, no quotes are shown.
 */
export function EdProof() {
  const quotes = publishedReviews.filter((r) => r.permission).slice(0, 3);
  return (
    <>
    <section id="reviews" className="ed-proof" aria-label="Google reviews">
      <div className="ed-proof-score">
        <b>{reviews.rating.toFixed(1)}</b>
        <span className="stars" aria-hidden>★★★★★</span>
        <span className="sr-only">Rated {reviews.rating.toFixed(1)} out of 5</span>
      </div>
      <div className="ed-proof-copy">
        <p className="ed-eyebrow">What members say</p>
        <h2 className="ed-serif">Rated {reviews.rating.toFixed(1)} by {reviews.count} members on Google.</h2>
        <p>Two things come up again and again: equipment that&apos;s looked after, and good ventilation and AC. Read the rest in members&apos; own words.</p>
        <a className="ed-btn solid" href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" data-cursor="Read">
          Read the reviews on Google
          <span className="ed-btn-dot"><Arrow /></span>
        </a>
      </div>
    </section>
    {quotes.length > 0 ? (
      <section className="ed-quotes" aria-label="Reviews from members">
        {quotes.map((q) => (
          <figure key={q.name + q.date}>
            <span className="stars" aria-label={`${q.rating} out of 5`}>{"★".repeat(q.rating)}</span>
            <blockquote>{q.text}</blockquote>
            <figcaption><b>{q.name}</b> · Google review, {q.date}</figcaption>
          </figure>
        ))}
      </section>
    ) : null}
    </>
  );
}
