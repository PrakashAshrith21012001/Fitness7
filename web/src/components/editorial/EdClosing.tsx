import { wa } from "@f7/content";
import { closing } from "./content";
import { Arrow } from "./EdShell";
import { ParallaxImg } from "./Parallax";

/** "Leave a little of yourself" → "Start where you are." Full-width photo, one action. */
export function EdClosing() {
  return (
    <section className="ed-closing" aria-label="Book a free session">
      <ParallaxImg src={closing.image} alt="Trekkers on a summit above the clouds at sunrise" amount={16} />
      <div className="ed-closing-copy">
        <p className="ed-eyebrow" style={{ opacity: 0.8 }}>{closing.kicker}</p>
        <h2 className="ed-serif">{closing.title[0]}<br />{closing.title[1]}</h2>
        <a className="ed-btn light" href={wa.trial()} target="_blank" rel="noopener noreferrer" data-cursor="Book">
          {closing.cta}
          <span className="ed-btn-dot" style={{ background: "var(--ed-cream)" }}><Arrow /></span>
        </a>
      </div>
    </section>
  );
}
