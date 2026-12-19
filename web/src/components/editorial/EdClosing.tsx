import { contact, reviews, telLink, wa } from "@f7/content";
import { closing } from "./content";
import { Arrow } from "./EdShell";

/**
 * The last ask: the free session or a phone call, with the three facts that
 * settle it (rating, hours, where), beside a framed photo of the real floor.
 */
export function EdClosing() {
  return (
    <section className="ed-closing" aria-label="Book a free session">
      <div className="ed-closing-copy">
        <p className="ed-eyebrow">{closing.kicker}</p>
        <h2 className="ed-serif">{closing.title[0]}<br /><em className="ed-italic">{closing.title[1]}</em></h2>
        <p className="ed-closing-body">{closing.body}</p>
        <div className="ed-closing-actions">
          <a className="ed-btn lime" href={wa.trial()} target="_blank" rel="noopener noreferrer" data-cursor="Book">
            {closing.cta}
            <span className="ed-btn-dot"><Arrow /></span>
          </a>
          <a className="ed-closing-call" href={telLink()}>or call {contact.phoneDisplay}</a>
        </div>
        <ul className="ed-closing-facts">
          <li><b>★ {reviews.rating.toFixed(1)}</b> on Google, {reviews.count} reviews</li>
          <li><b>5 AM</b> open daily</li>
          <li><b>Opp.</b> Govt Hospital</li>
        </ul>
      </div>
      <figure className="ed-closing-photo">
        <img src={closing.image} alt="The Fitness 7 gym floor" loading="lazy" />
      </figure>
    </section>
  );
}
