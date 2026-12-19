import { contact, reviews } from "@f7/content";
import { members } from "./content";
import { Arrow } from "./EdShell";
import { ParallaxImg } from "./Parallax";

/**
 * Social proof, straight after the hero: the real Google rating and review
 * count, what reviews keep mentioning, and a link to read them. No quotes are
 * written here; real ones go in only with the member's permission.
 */
export function EdMembers() {
  return (
    <section id="reviews" className="ed-members" aria-label="What members say">
      <div className="ed-members-copy">
        <div>
          <p className="ed-eyebrow" style={{ color: "var(--ed-brown)", opacity: 0.7 }}>{members.index}</p>
          <h2 className="ed-serif">
            Rated {reviews.rating.toFixed(1)} by<br />
            {reviews.count} members.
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
        <ParallaxImg src={members.image} alt="A member resting by the window after training" amount={14} />
      </div>
    </section>
  );
}
