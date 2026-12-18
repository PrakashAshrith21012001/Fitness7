import { wa, type Trek } from "@f7/content";
import { journal } from "./content";

/** Two stories, set off-grid like the reference's journal: the next trek and food before training. */
export function EdJournal({ nextTrek }: { nextTrek: Trek | null }) {
  const [trek, food] = journal.items;
  return (
    <section id="journal" className="ed-journal" aria-label="Journal">
      <article>
        <a href={nextTrek ? wa.trek(nextTrek) : wa.general()} target="_blank" rel="noopener noreferrer" data-cursor="Read">
          <div className="ph"><img src={trek.image} alt="" loading="lazy" /></div>
          <p className="k">{trek.kicker}{nextTrek ? ` · next: ${nextTrek.title}, ${nextTrek.month}` : ""}</p>
          <h3>{trek.title}</h3>
          <span className="more">{nextTrek ? `Book a slot · ${nextTrek.slotsLeft} left` : trek.cta}</span>
        </a>
      </article>
      <article>
        <a href="#plans" data-cursor="Read">
          <div className="ph"><img src={food.image} alt="" loading="lazy" /></div>
          <p className="k">{food.kicker}</p>
          <h3>{food.title}</h3>
          <span className="more">Idli, banana and a coach&apos;s plan. Ask at the desk</span>
        </a>
      </article>
    </section>
  );
}
