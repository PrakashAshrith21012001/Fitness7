/**
 * Copy and pictures for the editorial homepage (v31).
 *
 * Every picture lives in /public/ed under the file name the image-prompt doc
 * gives it, so a new photo from the owner is a straight file swap: same name,
 * same place, nothing in the code changes. Until then the files there are
 * placeholders cut from the gym's current photos.
 */

export const ED = "/ed";

export const hero = {
  kicker: "Fitness 7 Gym Unisex · Dharmapuri",
  title: ["The quiet strength", "of early mornings."],
  body: "Strength, conditioning and a hill trek every month, coached by people who know your name. Your first session is on us.",
  cta: "Book a free session",
  image: `${ED}/hero.jpg`,
  imageMobile: `${ED}/hero-mobile.jpg`,
};

export const story = {
  index: "01 / The art of showing up",
  lead: "A heavy pull at six. A coach who knows your name. The long climb before sunrise, and the quiet after the last set. Fitness 7 is a little discipline, made into a habit.",
  note: "An invitation to slow down, train with intent and keep the promise you made to yourself.",
  cards: [
    { id: "floor", label: "01 · The floor", title: "Iron and intent", sub: "Free weights, racks and room to lift", image: `${ED}/story-floor.jpg` },
    { id: "object", label: "The signature", title: "Strength", sub: "Coached, programmed, measured", image: `${ED}/story-object.jpg`, hero: true },
    { id: "coach", label: "02 · Coaching", title: "Kept honest", sub: "Form checked on every rep", image: `${ED}/story-coach.jpg` },
    { id: "trek", label: "03 · Treks", title: "A climb a month", sub: "The hills around Dharmapuri", image: `${ED}/story-trek.jpg` },
    { id: "recovery", label: "04 · Recovery", title: "The quiet after", sub: "Mobility, rest and good food", image: `${ED}/story-recovery.jpg` },
  ],
  footLeft: "Strength · Conditioning · Treks",
  footRight: "Nethaji Bypass, Dharmapuri",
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
  image: string;
  classId: string;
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
    image: `${ED}/program-strength.png`,
    classId: "strength",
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
    image: `${ED}/program-conditioning.png`,
    classId: "hiit",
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
    image: `${ED}/program-treks.png`,
    classId: "treks",
  },
];

export const marquee = ["Strength", "Hill treks", "Conditioning", "Personal training", "Ladies' batch", "Yoga & mobility"];

export const steps = {
  index: "02 / How it begins",
  title: ["A plan, in", "three steps."],
  items: [
    { n: "01", name: "Free session", line: "Walk in, train a full session with a coach, decide after.", detail: "No card, no sign-up", image: `${ED}/step-1.jpg` },
    { n: "02", name: "The first month", line: "A coach sets your base: technique, a simple plan and a diet you can keep.", detail: "Induction and diet guidance", image: `${ED}/step-2.jpg` },
    { n: "03", name: "Every month after", line: "Heavier, fitter, steadier. Check-ins and body composition keep it honest.", detail: "Progress you can see", image: `${ED}/step-3.jpg` },
  ],
};

export const moments = {
  index: "03 / Moments from the floor",
  title: ["Collected in", "golden light."],
  body: "Seven small scenes from the gym and the hills. Drag, scroll or use the arrows.",
  items: [
    { n: "01", title: "First light on the floor", by: "5:00 AM, Nethaji Bypass", image: `${ED}/moment-1.jpg`, arch: false },
    { n: "02", title: "The lift", by: "Ladies' batch", image: `${ED}/moment-2.jpg`, arch: true },
    { n: "03", title: "Chalk", by: "Strength block, week six", image: `${ED}/moment-3.jpg`, arch: false },
    { n: "04", title: "Summit, before sunrise", by: "Monthly trek", image: `${ED}/moment-4.jpg`, arch: false },
    { n: "05", title: "The class", by: "Conditioning, 7 PM", image: `${ED}/moment-5.jpg`, arch: true },
    { n: "06", title: "Coach's eye", by: "Personal training", image: `${ED}/moment-6.jpg`, arch: false },
    { n: "07", title: "After", by: "Steps outside, sunset", image: `${ED}/moment-7.jpg`, arch: false },
  ],
};

export const members = {
  index: "04 / For people who stay",
  title: ["For people", "who stay."],
  quote: "I came for a month and stayed for the people. The coaches remember what I lifted last week, and the treks are the best Sundays of my year.",
  who: "Member review on Google",
  image: `${ED}/member.jpg`,
};

export const journal = {
  index: "05 / Journal",
  items: [
    { kicker: "01 · Treks", title: "The 5 a.m. climb", cta: "See the next trek", href: "#plans", image: `${ED}/journal-trek.jpg` },
    { kicker: "02 · Food", title: "What to eat before a morning session", cta: "Track it in the app", href: "#plans", image: `${ED}/journal-food.jpg` },
  ],
};

export const closing = {
  kicker: "Fitness 7 · Dharmapuri",
  title: ["Start", "where you are."],
  cta: "Book your free session",
  image: `${ED}/closing.jpg`,
};
