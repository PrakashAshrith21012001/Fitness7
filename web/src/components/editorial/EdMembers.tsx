import { contact, reviews } from "@f7/content";
import { members } from "./content";
import { Arrow } from "./EdShell";
import { FxImage } from "./FxImage";
import { Roll } from "./Roll";

/**
 * Social proof, straight after the hero: the real Google rating and review
 * count, what reviews keep mentioning, and a link to read them. Laid out like
 * the hero (firstgrade.in style): copy on the left, the photo in a rounded
 * frame on the right with small cards of what reviews say. No quotes are
 * written here; real ones go in only with the member's permission.
 */
export function EdMembers() {
  return (
    <section id="reviews" className="ed-members" aria-label="What members say">
      <div className="ed-members-copy">
        <div>
          <p className="ed-eyebrow" style={{ color: "var(--ed-brown)", opacity: 0.7 }}>{members.index}</p>
          <h2 className="ed-serif">
            Rated <Roll value={reviews.rating.toFixed(1)} /> by<br />
            <Roll value={String(reviews.count)} /> members.
          </h2>
        </div>
        <div>
          <p className="ed-members-stars" aria-label={`${reviews.rating.toFixed(1)} out of 5 on Google`}>★★★★★ <span>on Google</span></p>
          <p className="ed-members-body">{members.body}</p>
          <a className="ed-btn solid" href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" data-cursor="Read">
            {members.cta}
            <span className="ed-btn-dot"><Arrow /></span>
          </a>
        </div>
      </div>
      <div className="ed-members-media">
        <div className="ed-members-frame">
          <FxImage images={[{ src: members.image, alt: "A member resting by the window after training" }]} />
        </div>
        <span className="ed-members-chip m1"><b>★★★★★ {reviews.rating.toFixed(1)}</b><small>{reviews.count} reviews on Google</small></span>
        <span className="ed-members-chip m2"><b>Well-kept equipment</b><small>Mentioned again and again</small></span>
        <span className="ed-members-chip m3"><b>Good ventilation &amp; AC</b><small>From members&apos; reviews</small></span>
      </div>
    </section>
  );
}
