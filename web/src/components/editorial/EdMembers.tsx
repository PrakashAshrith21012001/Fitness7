import { reviews } from "@f7/content";
import { members } from "./content";
import { ParallaxImg } from "./Parallax";

/** "For moments that stay" → "For people who stay": a member's words beside a quiet portrait. */
export function EdMembers() {
  return (
    <section className="ed-members" aria-label="Members">
      <div className="ed-members-copy">
        <div>
          <p className="ed-eyebrow" style={{ color: "var(--ed-brown)", opacity: 0.7 }}>{members.index}</p>
          <h2 className="ed-serif">{members.title[0]}<br />{members.title[1]}</h2>
        </div>
        <div>
          <blockquote>&ldquo;{members.quote}&rdquo;</blockquote>
          <p style={{ marginTop: 18, fontSize: 12 }}>
            <span className="ed-stars">★★★★★</span>
            <span style={{ marginLeft: 10 }}>{members.who} · {reviews.rating.toFixed(1)} from {reviews.count} reviews</span>
          </p>
        </div>
      </div>
      <div className="ed-members-media">
        <ParallaxImg src={members.image} alt="A member resting by the window after training" amount={14} />
      </div>
    </section>
  );
}
