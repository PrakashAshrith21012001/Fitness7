import { marquee } from "./content";

/** "Golden hour · Eau de parfum · Sun-warmed peach" — upright and italic serif in turn, drifting left. */
export function EdMarquee() {
  const items = [...marquee, ...marquee];
  return (
    <div className="ed-marquee" aria-hidden>
      <div className="ed-marquee-track">
        {[...items, ...items].map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}
