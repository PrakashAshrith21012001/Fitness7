import { contact, reviews } from "@f7/content";
import { ED, members } from "./content";
import { Arrow } from "./EdShell";
import { FxImage } from "./FxImage";
import { Roll } from "./Roll";

/**
 * Social proof, straight after the hero: the real Google rating and review
 * count, what reviews keep mentioning, and a link to read them. The photos are
 * the gym itself, not stock or generated pictures, and the two things reviews
 * mention most are pinned to where you can see them. No quotes are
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
        <div className="ed-members-frame floor">
          <FxImage images={[{ src: `${ED}/real-floor.webp`, alt: "The training floor at Fitness 7 in Dharmapuri: machines, green turf and LED ceiling lights" }]} />
          <span className="ed-members-real"><i />Our real floor, TS Square</span>
        </div>
        <div className="ed-members-close">
          <div className="ed-members-frame">
            <FxImage images={[{ src: `${ED}/real-weights.webp`, alt: "Rows of racked dumbbells, a bench and the air conditioner at Fitness 7" }]} delay={0.22} />
          </div>
          <span className="ed-pinned" style={{ left: "77%", top: "22%" }}><span><b>Good ventilation &amp; AC</b><small>Often praised in our reviews</small></span></span>
          <span className="ed-pinned" style={{ left: "66%", top: "56%" }}><span><b>Well-kept equipment</b><small>Racked, clean, ready</small></span></span>
        </div>
      </div>
    </section>
  );
}
