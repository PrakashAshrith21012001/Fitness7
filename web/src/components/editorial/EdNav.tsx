"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { contact, telLink } from "@f7/content";
import { programmes } from "./content";
import { IconSwap, PopNumber } from "./craft";
import { useEd } from "./EdShell";
import { F7Mark } from "./F7Mark";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`ed-wordmark ${className}`}>
      <F7Mark title="Fitness 7" />
      <small>Dharmapuri</small>
    </span>
  );
}

/** "Programmes" in the bar: the menu grows out of the word itself. */
function ProgrammeMenu({ here }: { here: boolean }) {
  const [open, setOpen] = useState(false);
  const go = (k: number) => {
    setOpen(false);
    if (here) window.dispatchEvent(new CustomEvent("f7:programme", { detail: k }));
    else window.location.assign(`/programmes#${programmes[k].id}`);
  };
  return (
    <div
      className={`ed-dd${open ? " open" : ""}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button type="button" aria-expanded={open} onClick={(e) => (e.detail === 0 ? setOpen((o) => !o) : go(0))}>
        Programmes
        <svg viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M1 1l4 4 4-4" /></svg>
      </button>
      <div className="panel">
        {programmes.map((p, k) => (
          <button key={p.id} type="button" tabIndex={open ? 0 : -1} style={{ "--i": k } as CSSProperties} onClick={() => go(k)}>
            <b>{p.pill}</b>
            <small>{p.spec}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Dark bar with the wordmark in the middle, as in the reference. Hides on the way down, returns on the way up. */
export function EdNav() {
  const { openDrawer, selection } = useEd();
  const home = usePathname() === "/";
  const [hide, setHide] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHide(y > 140 && y > last);
      setAtTop(y < 40);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The menu closes with Escape, or by touching anywhere else.
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    const away = (e: PointerEvent) => !(e.target as HTMLElement).closest(".ed-menu, .ed-nav") && setMenu(false);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", away);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", away);
    };
  }, [menu]);

  // Section links work from the programmes page too.
  const at = home ? "" : "/";
  const links = [
    ["Programmes", "/programmes"],
    ["Plans", `${at}#plans`],
    ["FAQ", `${at}#faq`],
    ["Visit", `${at}#visit`],
  ] as const;

  return (
    <>
      <header className={`ed-nav${hide && !menu ? " hide" : ""}${menu ? " menu-on" : atTop ? " at-top" : ""}`}>
        <nav className="ed-nav-links left" aria-label="Main">
          <ProgrammeMenu here={!home} />
          {links.slice(1, 2).map(([l, h]) => (
            <a key={h} href={h}>{l}</a>
          ))}
        </nav>
        <button type="button" className="ed-burger" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu">
          <IconSwap
            on={menu}
            a={<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 8h16M3 14h16" /></svg>}
            b={<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 5l12 12M17 5L5 17" /></svg>}
          />
        </button>
        <a href={home ? "#top" : "/"} aria-label="Fitness 7 home" style={{ justifySelf: "center" }}>
          <Wordmark />
        </a>
        <div className="ed-nav-right">
          <nav className="ed-nav-links" aria-label="More">
            {links.slice(2).map(([l, h]) => (
              <a key={h} href={h}>{l}</a>
            ))}
          </nav>
          <button type="button" className="ed-bag" onClick={openDrawer} aria-label="Your selection">
            <span className="ed-bag-label">Selection</span>
            <span className="count"><PopNumber value={selection ? "1" : "0"} /></span>
          </button>
        </div>
      </header>
      {/* The bar and the menu are one piece of dark glass: it grows out of the button, across first, then down. */}
      <div className={`ed-menu${menu ? " open" : ""}`} aria-hidden={!menu}>
        <nav aria-label="Menu">
          {links.map(([l, h], k) => (
            <a key={h} href={h} style={{ "--i": k } as CSSProperties} onClick={() => setMenu(false)}><i aria-hidden />{l}</a>
          ))}
        </nav>
        <a className="call" href={telLink()} style={{ "--i": links.length } as CSSProperties}>Call {contact.phoneDisplay}</a>
      </div>
    </>
  );
}
