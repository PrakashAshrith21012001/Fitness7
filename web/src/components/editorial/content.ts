/**
 * Copy and pictures for the editorial homepage (v32).
 *
 * Pictures are kept to the ones that do a job: the hero training shot, the
 * gym's real floor (/public/gym, from its Google listing), and the coach and
 * progress shots in the three steps.
 */

export const ED = "/ed";

export const hero = {
  kicker: "Unisex gym · Nethaji Bypass, Dharmapuri",
  title: ["Train with coaches", "who know your name."],
  body: "Strength, conditioning, ladies-only hours and a hill trek every month. Open daily from 5 AM. Your first session is free.",
  cta: "Book your free session",
  image: `${ED}/hero.jpg`,
  imageMobile: `${ED}/hero-mobile.jpg`,
};

export type Programme = {
  id: string;
  pill: string;
  word: string;
  kicker: string;
  title: [string, string];
  body: string;
  tag: string;
  spec: string;
  bg: string;
  /** text colour on that background */
  ink: string;
};

export const programmes: Programme[] = [
  {
    id: "strength",
    pill: "Strength",
    word: "Strength",
    kicker: "The signature programme",
    title: ["Strength.", "Built daily."],
    body: "Progressive barbell and kettlebell work in planned blocks, so you can watch the numbers move. Coached technique from your first rep.",
    tag: "Coach-led",
    spec: "Mon / Wed / Fri · 6:00 AM & 6:00 PM · 60 min",
    bg: "#1C201D",
    ink: "#F3F4EF",
  },
  {
    id: "conditioning",
    pill: "Conditioning",
    word: "Engine",
    kicker: "Forty minutes, nothing wasted",
    title: ["Breath.", "Then more."],
    body: "Short intervals at full effort with strict rest. Ropes, kettlebells and the rower push your fitness up fast without taking your whole evening.",
    tag: "All levels",
    spec: "Tue / Thu · 6:30 AM & 7:00 PM · 40 min",
    bg: "#8CBA3D",
    ink: "#141614",
  },
  {
    id: "treks",
    pill: "Treks",
    word: "Summit",
    kicker: "One hill, every month",
    title: ["The floor is", "base camp."],
    body: "Once a month the training leaves the building. A guided sunrise trek into the hills, with members, friends and a coach at the back.",
    tag: "Monthly",
    spec: "One weekend a month · 5:00 AM start · members' price",
    bg: "#3E5A2A",
    ink: "#F3F4EF",
  },
];

export const steps = {
  index: "How it begins",
  title: ["A plan, in", "three steps."],
  items: [
    { n: "01", name: "Free session", line: "Walk in, train a full session with a coach, decide after.", detail: "No card, no sign-up", image: "/gym/floor-wide.jpg" },
    { n: "02", name: "The first month", line: "A coach sets your base: technique, a simple plan and a diet you can keep.", detail: "Induction and diet guidance", image: `${ED}/coach.jpg` },
    { n: "03", name: "Every month after", line: "Heavier, fitter, steadier. Check-ins and body composition keep it honest.", detail: "Progress you can see", image: `${ED}/progress.jpg` },
  ],
};

export const closing = {
  kicker: "TS Square, 3rd floor · Dharmapuri",
  title: ["Your first session", "is on us."],
  body: "Walk in, train a full session with a coach, decide after. No card, no sign-up.",
  cta: "Book your free session",
  image: "/gym/floor-wide.jpg",
};
