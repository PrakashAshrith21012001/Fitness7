"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LMap, Polyline } from "leaflet";
import { addressLine, contact, hours, telLink, wa } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { CopyButton, TextSwap } from "./craft";
import { Arrow } from "./EdShell";

const GYM: [number, number] = [contact.geo.lat, contact.geo.lng];
const DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${contact.geo.lat},${contact.geo.lng}&destination_place_id=${contact.placeId}`;

/** Straight-line distance in km. */
function km(a: [number, number], b: [number, number]) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b[0] - a[0]);
  const dLng = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/**
 * "Find us": a full-bleed map of Dharmapuri with the gym's pin, and a lime card
 * with the address, hours and directions laid over it. Visitors can ask how far
 * they are; their location stays in the browser and is never sent anywhere.
 */
export function EdVisit() {
  const root = useRef<HTMLElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const lineRef = useRef<Polyline | null>(null);
  const [ready, setReady] = useState(false);
  const [far, setFar] = useState<{ state: "idle" | "busy" | "done" | "error"; text?: string }>({ state: "idle" });

  useEffect(() => {
    let cancelled = false;
    let map: LMap | null = null;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapEl.current) return;
      const wide = window.matchMedia("(min-width: 861px)").matches;
      map = L.map(mapEl.current, {
        center: GYM,
        zoom: 16,
        zoomControl: false,
        scrollWheelZoom: false,
        dragging: wide,
        tapHold: false,
        attributionControl: false,
      });
      mapRef.current = map;
      // Whatever happens with the map tiles, never leave the placeholder up.
      window.setTimeout(() => !cancelled && setReady(true), 6000);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).on("load", () => !cancelled && setReady(true)).addTo(map);
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.control.attribution({ prefix: false, position: "bottomright" }).addTo(map);

      const pin = L.divIcon({
        className: "ed-pin",
        html: '<span class="ed-pin-pulse"></span><span class="ed-pin-head"><b>7</b></span><span class="ed-pin-tag">Fitness 7 · 3rd floor</span>',
        iconSize: [46, 58],
        iconAnchor: [23, 56],
      });
      L.marker(GYM, { icon: pin, keyboard: false, title: "Fitness 7 Gym Unisex" })
        .addTo(map)
        .on("click", () => window.open(DIRECTIONS, "_blank", "noopener"));

      // Keep the pin clear of the card: on wide screens the card covers the left side.
      if (wide) map.panBy([-Math.min(260, window.innerWidth * 0.18), 0], { animate: false });
      else map.panBy([0, 40], { animate: false });
    })();
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(
        q(".ed-visit-card"),
        { y: 70, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 70%" } },
      );
      gsap.fromTo(
        q(".ed-visit-card .rise"),
        { y: 22, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 1, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 62%" } },
      );
    },
    { scope: root },
  );

  async function howFar() {
    if (!("geolocation" in navigator)) {
      setFar({ state: "error", text: "Your browser can't share a location." });
      return;
    }
    setFar({ state: "busy" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const me: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        const d = km(me, GYM);
        const L = (await import("leaflet")).default;
        const map = mapRef.current;
        if (map) {
          lineRef.current?.remove();
          lineRef.current = L.polyline([me, GYM], { color: "#141614", weight: 2, dashArray: "6 8" }).addTo(map);
          L.circleMarker(me, { radius: 7, color: "#141614", weight: 3, fillColor: "#f3f4ef", fillOpacity: 1 }).addTo(map);
          if (d < 60) {
            const wide = window.matchMedia("(min-width: 861px)").matches;
            map.fitBounds(L.latLngBounds([me, GYM]), {
              paddingTopLeft: [wide ? Math.min(520, window.innerWidth * 0.4) : 40, 80],
              paddingBottomRight: [60, 80],
              maxZoom: 16,
            });
          }
        }
        const mins = Math.max(2, Math.round((d * 1.3 * 60) / 25));
        setFar({
          state: "done",
          text: d < 0.2 ? "You're right here. Third floor, take the stairs up." : d < 60 ? `About ${d < 10 ? d.toFixed(1) : Math.round(d)} km away, roughly ${mins} min by road.` : `About ${Math.round(d)} km away. Planning a visit to Dharmapuri?`,
        });
      },
      () => setFar({ state: "error", text: "We couldn't get your location. Directions still work." }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  const weekday = hours[0];
  const sunday = hours.find((h) => h.day === "Sunday");

  return (
    <section ref={root} id="visit" className="ed-visit" aria-label="Find Fitness 7">
      <div ref={mapEl} className={`ed-visit-map${ready ? "" : " wait"}`} role="region" aria-label="Map of Dharmapuri showing Fitness 7" />
      <div className={`ed-visit-skel cr-organic${ready ? " gone" : ""}`} aria-hidden>
        <i style={{ left: "52%", top: 0, width: 18, height: "100%", rotate: "14deg" }} />
        <i style={{ left: "38%", top: "38%", width: "70%", height: 12, rotate: "-9deg" }} />
        <i style={{ left: "66%", top: "14%", width: "15%", height: "15%" }} />
        <i style={{ left: "72%", top: "56%", width: "19%", height: "20%" }} />
        <i style={{ left: "44%", top: "66%", width: "11%", height: "17%" }} />
      </div>

      <div className="ed-visit-card">
        <p className="ed-eyebrow rise">Find us</p>
        <h2 className="ed-serif rise">Three floors up, <em className="ed-italic">opposite the hospital.</em></h2>

        <div className="ed-visit-rows">
          <div className="rise">
            <span>Address</span>
            <div>
              <p>{addressLine}</p>
              <CopyButton text={`Fitness 7 Gym Unisex, ${addressLine}`} label="Copy address" />
            </div>
          </div>
          <div className="rise">
            <span>Hours</span>
            <p>Mon–Sat · {weekday.morning}<br />and {weekday.evening}{sunday ? <><br />Sunday · {sunday.morning}</> : null}</p>
          </div>
          <div className="rise">
            <span>Call</span>
            <p><a href={telLink()}>{contact.phoneDisplay}</a></p>
          </div>
        </div>

        <div className="ed-visit-actions rise">
          <a className="ed-btn solid" href={DIRECTIONS} target="_blank" rel="noopener noreferrer" data-cursor="Go">
            Get directions
            <span className="ed-btn-dot"><Arrow /></span>
          </a>
          <a className="ed-visit-link" href={wa.general()} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
        </div>

        <div className="ed-visit-far rise">
          <button type="button" onClick={howFar} disabled={far.state === "busy"}>
            <TextSwap text={far.state === "busy" ? "Finding you…" : far.state === "done" ? "Check again" : "How far am I?"} shimmer={far.state === "busy"} />
          </button>
          <p aria-live="polite">{far.text}</p>
        </div>
      </div>
    </section>
  );
}
