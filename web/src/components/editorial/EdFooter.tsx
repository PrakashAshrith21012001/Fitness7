import { addressLine, contact, hours, telLink, wa } from "@f7/content";
import { Wordmark } from "./EdNav";
import { HeatMark } from "./HeatMark";

/** Cream footer with the address, hours and links, and the giant wordmark sitting on the bottom edge. */
export function EdFooter() {
  const weekday = hours[0];
  const sunday = hours.find((h) => h.day === "Sunday");
  return (
    <footer id="contact" className="ed-foot">
      <div className="ed-foot-top">
        <div>
          <Wordmark className="wm" />
          <p style={{ marginTop: 18, maxWidth: 280, color: "var(--ed-muted)" }}>Strength, conditioning and a hill trek every month. A unisex gym in Dharmapuri.</p>
        </div>
        <div>
          <h4>Visit</h4>
          <p>{addressLine}</p>
          <a href={contact.mapsUrl} target="_blank" rel="noopener noreferrer">Get directions</a>
        </div>
        <div>
          <h4>Hours</h4>
          <p>Mon–Sat · {weekday.morning}</p>
          <p>and {weekday.evening}</p>
          {sunday ? <p>Sunday · {sunday.morning}</p> : null}
        </div>
        <div>
          <h4>Talk to us</h4>
          <a href={telLink()}>{contact.phoneDisplay}</a>
          <a href={wa.general()} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a href={contact.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="/programmes">Programmes</a>
          <a href="/privacy">Privacy</a>
        </div>
      </div>
      <HeatMark />
      <div className="ed-foot-base">
        <span>© {new Date().getFullYear()} Fitness 7 Gym Unisex · Dharmapuri</span>
        <span>Built by <span className="credit">Team FirstGrade</span></span>
      </div>
    </footer>
  );
}
