import { contact, reviews } from "@f7/content";
import { Arrow } from "./EdShell";

/**
 * Social proof, kept honest: the real Google rating and review count, and a
 * link to read the reviews in members' own words. No quotes are written
 * here; real ones go in only with the member's permission.
 */
export function EdProof() {
  return (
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
  );
}
