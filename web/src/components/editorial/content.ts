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
  title: ["Get stronger and fitter,", "with a coach beside you."],
  body: "No guessing, no feeling lost on day one. Strength, conditioning and a hill trek every month. Your first session is free.",
  cta: "Book a free session",
  image: `${ED}/hero.webp`,
  imageMobile: `${ED}/hero-mobile.webp`,
};

export const story = {
  index: "Why most people quit",
  lead: "Most people quit the gym by week six. Not from laziness: nobody shows them what to do, nobody notices when they stop coming, and the plan never fits real life. Months of fees, nothing to show.",
  note: "Fitness 7 is built the other way round. Here is what that looks like.",
  cards: [
    { id: "floor", label: "01 · The floor", title: "Iron and intent", sub: "Everything you need, open daily from 5 AM", more: "Come and look around first. Nobody will ask you to pay.", image: `${ED}/story-floor.webp`, href: "/#visit" },
    { id: "object", label: "The signature", title: "Strength", sub: "A written plan, so you watch the numbers move", more: "Barbell and kettlebell work with a coach beside you.", image: `${ED}/story-object.webp`, hero: true, href: "#programmes" },
    { id: "coach", label: "02 · Coaching", title: "Kept honest", sub: "A coach checks your form and keeps you on track", more: "Your technique, a simple plan and a diet you can keep, set in the first month.", image: `${ED}/story-coach.webp`, href: "/#plans" },
    { id: "trek", label: "03 · Treks", title: "A climb a month", sub: "A goal outside the gym that keeps you coming back", more: "A guided sunrise walk into the hills, with a coach at the back.", image: `${ED}/story-trek.webp`, href: "#programmes" },
    { id: "recovery", label: "04 · Recovery", title: "The quiet after", sub: "Food and progress tracked in the app", more: "Log a plate, a glass of water or your weight in a few seconds.", image: `${ED}/story-recovery.webp`, href: "/#app" },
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
    image: `${ED}/program-strength.webp`,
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
    bg: "#1C201D",
    ink: "#F3F4EF",
    image: `${ED}/program-strength.webp`,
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
    bg: "#1C201D",
    ink: "#F3F4EF",
    image: `${ED}/program-strength.webp`,
    classId: "treks",
  },
];

export const marquee = ["Strength", "Hill treks", "Conditioning", "Personal training", "Ladies' batch", "Yoga & mobility"];

export const steps = {
  index: "How it works",
  title: ["A plan, in", "three steps."],
  items: [
    { n: "01", name: "Free session", line: "Walk in, train a full session with a coach, decide after.", detail: "No card, no sign-up", image: `${ED}/step-1.webp` },
    { n: "02", name: "The first month", line: "A coach sets your base: technique, a simple plan and a diet you can keep.", detail: "Induction and diet guidance", image: `${ED}/step-2.webp` },
    { n: "03", name: "Every month after", line: "Heavier, fitter, steadier. Check-ins and body composition keep it honest.", detail: "Progress you can see", image: `${ED}/step-3.webp` },
  ],
};

export const moments = {
  index: "A day at Fitness 7",
  title: ["Find your", "hour."],
  body: "Real times from our timetable. Pick the one that fits your day and book it on WhatsApp.",
  items: [
    { n: "5:00 AM", title: "Doors open", by: "Mon – Sat · the floor is yours", image: `${ED}/moment-1.webp`, arch: false, book: "the early morning floor (5 AM)" },
    { n: "6:00 AM", title: "Yoga & mobility", by: "Tue / Thu / Sat", image: `${ED}/moment-7.webp`, arch: true, book: "Yoga & mobility (6 AM)" },
    { n: "11:00 AM", title: "Ladies-only hours", by: "Mon – Sat · 11 AM – 1 PM", image: `${ED}/moment-2.webp`, arch: false, book: "the ladies-only hours (11 AM – 1 PM)" },
    { n: "6:00 PM", title: "Strength block", by: "Mon / Wed / Fri · also 6 AM", image: `${ED}/moment-3.webp`, arch: false, book: "the Strength block (6 PM)" },
    { n: "7:00 PM", title: "Conditioning", by: "Tue / Thu · also 6:30 AM", image: `${ED}/moment-5.webp`, arch: true, book: "Conditioning (7 PM)" },
    { n: "Any time", title: "Personal training", by: "One coach, by appointment", image: `${ED}/moment-6.webp`, arch: false, book: "personal training" },
    { n: "Sunday", title: "The monthly trek", by: "Once a month · 5 AM start", image: `${ED}/moment-4.webp`, arch: false, book: "trek" },
  ],
};

export const members = {
  index: "What members say",
  title: ["Rated 5.0 by", "119 members."],
  body: "Two things come up again and again in our Google reviews: equipment that is looked after, and good ventilation and AC. Read the rest in members' own words.",
  cta: "Read the reviews on Google",
  image: `${ED}/member.webp`,
};

export const journal = {
  index: "05 / Journal",
  items: [
    { kicker: "01 · Treks", title: "The 5 a.m. climb", cta: "See the next trek", href: "#plans", image: `${ED}/journal-trek.webp` },
    { kicker: "02 · Food", title: "What to eat before a morning session", cta: "Track it in the app", href: "#plans", image: `${ED}/journal-food.webp` },
  ],
};

export const closing = {
  kicker: "Fitness 7 · Dharmapuri",
  title: ["Your first session", "is on us."],
  cta: "Book your free session",
  image: `${ED}/closing.webp`,
};

/**
 * What someone can pick on the booking screen, from the same timetable the
 * rest of the site uses (days: 0 = Sunday). CONFIRM the times with the owner.
 */
export type Bookable = { id: string; name: string; line: string; image: string; slots: { days: number[]; times: string[] }[] };
export const bookable: Bookable[] = [
  { id: "strength", name: "Strength", line: "Barbell and kettlebell work with a coach beside you.", image: `${ED}/moment-3.webp`, slots: [{ days: [1, 3, 5], times: ["6:00 AM", "6:00 PM"] }] },
  { id: "conditioning", name: "Conditioning", line: "Forty minutes of ropes, kettlebells and the rower.", image: `${ED}/moment-5.webp`, slots: [{ days: [2, 4], times: ["6:30 AM", "7:00 PM"] }] },
  { id: "yoga", name: "Yoga & mobility", line: "Loosen up, breathe, and move better all week.", image: `${ED}/moment-7.webp`, slots: [{ days: [2, 4, 6], times: ["6:00 AM"] }] },
  { id: "ladies", name: "Ladies-only hours", line: "The floor, reserved. Mon to Sat, 11 AM to 1 PM.", image: `${ED}/moment-2.webp`, slots: [{ days: [1, 2, 3, 4, 5, 6], times: ["11:00 AM", "12:00 PM"] }] },
  { id: "floor", name: "Look around first", line: "See the floor, meet a coach, ask anything.", image: `${ED}/moment-1.webp`, slots: [{ days: [1, 2, 3, 4, 5, 6], times: ["7:00 AM", "9:00 AM", "5:00 PM", "8:00 PM"] }, { days: [0], times: ["7:00 AM", "9:00 AM"] }] },
];
