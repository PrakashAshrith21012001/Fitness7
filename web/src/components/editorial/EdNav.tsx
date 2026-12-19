"use client";

import { useEffect, useState } from "react";
import { contact, telLink, wa } from "@f7/content";
import { F7Mark } from "./F7Mark";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`ed-wordmark ${className}`}>
      <F7Mark title="Fitness 7" />
      <small>Dharmapuri</small>
    </span>
  );
}

/** Dark bar with the wordmark in the middle and the free-session button top right, where people look for it. Hides on the way down, returns on the way up. */
export function EdNav() {
  const [hide, setHide] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHide(y > 140 && y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    ["Programmes", "#programmes"],
    ["The floor", "#floor"],
    ["Plans", "#plans"],
    ["FAQ", "#faq"],
    ["Visit", "#visit"],
  ] as const;

  return (
    <>
      <header className={`ed-nav${hide && !menu ? " hide" : ""}`}>
        <nav className="ed-nav-links left" aria-label="Main">
          {links.slice(0, 3).map(([l, h]) => (
            <a key={h} href={h}>{l}</a>
          ))}
        </nav>
        <button type="button" className="ed-burger" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5">
            {menu ? <path d="M5 5l12 12M17 5L5 17" /> : <path d="M3 8h16M3 14h16" />}
          </svg>
        </button>
        <a href="#top" aria-label="Fitness 7 home" style={{ justifySelf: "center" }}>
          <Wordmark />
        </a>
        <div className="ed-nav-right">
          <nav className="ed-nav-links" aria-label="More">
            {links.slice(3).map(([l, h]) => (
              <a key={h} href={h}>{l}</a>
            ))}
          </nav>
          <a className="ed-nav-cta" href={wa.trial()} target="_blank" rel="noopener noreferrer">
            Free session
          </a>
        </div>
      </header>
      <div className={`ed-menu${menu ? " open" : ""}`} aria-hidden={!menu}>
        {links.map(([l, h]) => (
          <a key={h} href={h} onClick={() => setMenu(false)}>{l}</a>
        ))}
        <a className="ed-btn lime" href={wa.trial()} target="_blank" rel="noopener noreferrer" onClick={() => setMenu(false)} style={{ marginTop: 10, alignSelf: "flex-start" }}>
          Book your free session
        </a>
        <div className="ed-menu-foot">
          <p>Nethaji Bypass, Dharmapuri</p>
          <a href={telLink()} style={{ fontFamily: "inherit", fontSize: 13 }}>{contact.phoneDisplay}</a>
        </div>
      </div>
    </>
  );
}
