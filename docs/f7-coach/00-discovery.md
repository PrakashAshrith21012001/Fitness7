# F7 Coach — 00 Discovery

Date: 2026-11-17 · Repo: `D:\Fitness7gym` (branch `main`, clean, last commit `08c2d51`) · Status: **★ awaiting review**

This covers what exists today, what F7 Coach reuses, the gaps, the risks, the device assumptions, every conflict between the brief and the codebase, and the questions I need answered before the design spec (`01-design-spec.md`).

---

## 1. What exists

### 1.1 Repo shape
An npm-workspaces monorepo:

| Workspace | What it is | Notes |
|---|---|---|
| `shared/` (`@f7/content`) | Pure TypeScript content and maths used by both web and app | No runtime dependencies. This is where the engines go. |
| `mobile/` | Expo SDK 57, React Native 0.86, expo-router (typed routes), Reanimated 4, worklets | Portrait-locked. Built with EAS (preview APK / production AAB). No `android/` folder is committed, so Continuous Native Generation (CNG) is in use. |
| `web/` | Next.js 16 (App Router), Tailwind 4, GSAP, R3F | Website, API routes, `/admin` (staff), `/owner` (password), `/pay`, `/receipt`. Deployed on Render (Singapore). |
| `supabase/` | `schema.sql` + migrations 002–006 | Postgres + Auth. Region not recorded in the repo (see Q4). |

### 1.2 Backend and AI
- **Server-only model calls already in place.** `web/src/app/api/food/parse` (text → items, Haiku 4.5) and `api/food/photo` (vision, Sonnet 4.5). Keys stay on the server. ✔ Matches §3.
- **Tool-use JSON schemas** (`web/src/server/food-prompts.ts`) with a `sanitise()` pass in `web/src/server/food.ts`.
- **Quotas and token logging:** the `api_usage` table (member × day × kind, with input and output tokens), `bump_api_usage()` RPC, limits of 200 text and 20 photo calls per day.
- **Photos are never stored:** they are forwarded to the model in memory. ✔ Matches §6.
- `api/chat` is the **public website assistant** (IP rate-limited, Haiku, 300 tokens). It is not authenticated and not grounded in member data.
- **Auth:** Supabase Auth. `userFromRequest()` validates the bearer token on API routes.

### 1.3 App
- **Calorie tracker (keep):** `food/*` screens covering Today ring, add, search, snap, log, day, insights, water, weight, sleep, activity, recipes and meals.
  - The maths is in `shared/tracker.ts` and is tested by `shared/scripts/tracker.test.ts`.
- **Offline-first writes:** `mobile/src/lib/outbox.ts` is an AsyncStorage queue with idempotent upserts and replay on reconnect. Rows use UUIDs generated on the phone. ✔ Reuse for logged sets, form summaries and check-ins.
- **Nutrition maths:** `shared/nutrition.ts` has Mifflin–St Jeor, activity factors, goal factors and macros, with a "How this is calculated" working.
- **Food table:** `shared/foods.ts` + `shared/food-data/*`, about **1,590 rows**.
  - South Indian: about 265 rows. North Indian: about 278. Ingredients: about 280. Restaurants: about 220. Packaged: about 273. Global: about 253.
  - Each row has per-100 g macros, `servings[]` (katori, piece and so on), aliases, a `veg` flag and `src: ifct | usda | label | recipe`.
  - There is a validator (`validate-foods.ts`) and fuzzy search with perf tests (`food-search.ts`).
- **Workouts:** `shared/workouts.ts` holds class-format workouts (Back / Arms / Shoulders …), each in three blocks.
  - Exercises have `id, name, volume ("3 × 12"), muscles, cue`.
  - There is a 7-question plan questionnaire and a `buildPlan()` that only picks a weekly split.
- **Exercise page:** `app/exercise/[id].tsx` loops a single bundled placeholder `gym.mp4` for every exercise.
- **Theme:** `ThemeProvider` has dark (default) and light themes. Tokens come from `shared/brand.ts` (`colors`, `radius`, `spacing`) and `mobile/src/theme` (`type`, `font`, `shadow`).
- **Native capabilities already present:**
  - `expo-haptics`, `expo-video`, `expo-image-picker`, `expo-image-manipulator`, `expo-notifications`, NetInfo.
  - `CAMERA` permission is declared. `RECORD_AUDIO` is **explicitly blocked**.
- **Not present:** any frame-level camera library, any pose or ML runtime, text-to-speech (TTS), speech-to-text (STT), barcode scanning, OCR, a screen-orientation module, keep-awake, or a test runner with coverage.

### 1.4 Admin (web)
`/admin` has a staff table, member notes, dues, payments and an at-risk list. The **trainer view (module 12) should be built here**, not as a new app.

---

## 2. Reuse plan

| Brief module | Reuse | Build new |
|---|---|---|
| Engines (§3A, §8) | `shared/` workspace pattern, `nutrition.ts` (refactored), `tracker.ts`, `foods.ts` lookup | `shared/coach/` with `plan-engine`, `progression`, `safety`, `nutrition-engine`, `form/` (signal pipeline, rep state machine, rule engine), `units` |
| Today card | `TodayTile`, `Ring`, `WeekStrip`, Home layout | Coach states (workout / rest / missed / check-in / unfinished / unconfirmed meal) |
| Workout player | `exercise/[id].tsx` shell, `Sheet`, `Pickers` (steppers), haptics | Set logger, rest timer, RIR, next-set suggestion |
| Live form check | — | Native camera + pose module, cue system, setup assistant |
| Record and review | `expo-video` | Recorder, on-device analysis, overlay player, retention jobs |
| Snap a plate | `api/food/photo`, confirm UI (`FoodItemRow`, `PlateRow`), resize helper | Reference-object portions, cooking-style factor, low-confidence marking, table-only nutrients |
| Type or say it | `api/food/parse`, `food-search.ts` | Input-hash cache, voice (STT) |
| Barcode and label | `packaged.ts` rows | Scanner, Open Food Facts client + local cache, label OCR |
| Meal plans and other nutrition | `recipes.ts`, `food-picks.ts`, `whatsapp.ts` (share) | Plan composer + engine re-validation, swaps, grocery, eating-out, gaps, hydration, adaptive kcal |
| Ask Coach | `server/assistant.ts` patterns, `chat.tsx` screen | Authenticated, grounded endpoint, red-flag interceptor |
| Onboarding | `onboarding/` + `plan/` routes, `Pickers`, `NumbersForm` | 14 single-question screens in 3 stages, PAR-Q+, consents |
| Storage and privacy | `settings.tsx`, `delete-account` page | Storage screen, retention settings, export |
| Trainer view | `/admin` shell, `staff`, `member_notes` | Flags, shared clips + annotations, overrides, rule editor, video verification |
| AI cost | `api_usage` + `bump_api_usage` | `ai_calls` log (₹ cost, latency, hashed input), global kill switch, cost dashboard |

---

## 3. Conflicts between the brief and the codebase (please rule on each)

Per §0, the codebase wins on structure and styling and the brief wins on behaviour, safety, privacy and UX. My proposed resolution is in the last column.

| # | Area | Codebase today | Brief | Proposed resolution |
|---|---|---|---|---|
| C1 | Goal calories | Fat loss ×0.85, strength ×1.10 | Loss −300 to −500 kcal; gain +150 to +250; recomp 0 to −10% | Brief wins. The existing tracker targets move to the new engine. Members get a one-time "Your target was updated — here's why" notice. |
| C2 | Calorie floor | 1,200 for everyone | 1,200 women / 1,500 men | Brief wins. |
| C3 | Minors | Age 13–90 accepted, deficit allowed | Under 18: no deficit, guardian consent, training-only, no camera sharing | Brief wins. Applies to existing accounts too. |
| C4 | Protein | 1.6–2.0 g/kg by goal | 1.4–1.6 default (range 1.4–2.0) | Brief wins: default 1.6, range enforced. |
| C5 | Fat | 25% of kcal | 0.7–1.0 g/kg and ≥ 20% kcal | Brief wins. |
| C6 | **Food nutrients** | When no table match scores ≥ 0.9, the **model's own kcal and macros are saved** (`source: model`) | Nutrients always come from the table | Brief wins. Unmatched items show "Pick the closest match" (top 3 from search) or a manual entry. The model never supplies a number. This is the biggest behaviour change for existing users. |
| C7 | Photo upload size | ≤ 1024 px, ≤ 600 KB | ≤ 768 px, JPEG ~70% | Brief wins (it is cheaper). Re-check accuracy on 20 real thalis before shipping. |
| C8 | Microphone | `RECORD_AUDIO` blocked; image-picker mic off | Voice logging | Unblock `RECORD_AUDIO`, used only for STT and never for clips. Clips record **without audio**. This needs a Play Store data-safety update. |
| C9 | Orientation | App locked to portrait | Landscape framing guide | Unlock orientation only on camera screens (add `expo-screen-orientation`). |
| C10 | `food_logs.source` | `table / model / photo` | Adds voice, barcode, label | Migration 007 widens the check. `model` stays readable for old rows. |
| C11 | `api_usage.kind` | `food_text / food_photo` | Many AI call types + ₹ cost + kill switch | Keep `api_usage` for quotas. Add an `ai_calls` table for per-call cost/latency logging and an `app_config` flag for the kill switch. |
| C12 | Workout content | Class workouts in a branded three-block format; exercise IDs differ from the brief's library; one placeholder video | 28-exercise library seeded from the program doc with YouTube links, `verified: false` | Keep class workouts for the Classes tab. Build the coach library as a **separate** dataset (`shared/coach/exercises.ts`). Map overlapping IDs (`lat-pulldown`, `seated-row`, `lateral-raise`, `face-pull` …) so history is shared. |
| C13 | Third-party branding | Comments and some component names reference other apps' brands (39 files, e.g. `components/cult.tsx`). The block names are borrowed from another app. | No third-party brand names in F7 Coach | New code uses neutral names. Renaming the existing ones is a separate pre-release task; your earlier plan already covers that rebrand. **Not in F7 Coach scope unless you say so.** |
| C14 | Plan coach persona | `planCoach` = "Karthick, 8 years, ACE CPT, S&C L2" | AI coach must be honest about being AI (HAX) | Confirm Karthick is a real Fitness 7 trainer. If so, he can be the human reviewer. The AI is labelled "F7 Coach (AI)" and never speaks as him. |
| C15 | Design tokens | Three disagreeing sources: `design-system/MASTER.md` (orange), `shared/brand.ts` (green `#2ecc71`), `app.json` (`#C8FF1E`) | Use the existing tokens | Treat `shared/brand.ts` + `ThemeProvider` as the source of truth, because that is what renders. I'll contrast-check green on both themes in the spec. MASTER.md is stale; mark it superseded. |
| C16 | Exercise videos | Bundled MP4 | YouTube links, "next video pre-cached", side-by-side with the reference video | YouTube can't legally be downloaded or pre-cached, and side-by-side scrubbing through the embed player is limited. Proposal: embed YouTube for v1 (pre-warm the player and show a poster only); for side-by-side, show the member's clip with a still reference frame and a "watch reference" button. Long term, the gym records its own short MP4s, which also fixes the brand rule. |
| C17 | Clip lifecycle | Supabase (no object lifecycle rules) | Lifecycle "enforced by the storage provider, not just app code"; India region | Supabase Storage has no native lifecycle rules, so a scheduled delete job would be app code. Proposal: a private **AWS S3 bucket in ap-south-1 (Mumbai)** for shared clips only. Expire everything at 7 days by prefix; on "reviewed", tag the object and a tag-filtered rule expires it at 3 days (S3 lifecycle runs in whole days, so 72 h ≈ 3 days, give or take one daily run). Cost is a few rupees a month. Alternative: Supabase + `pg_cron`, which is simpler but doesn't meet the letter of the brief. |
| C18 | Ask Coach vs website chat | `api/chat` is public | Grounded, authenticated, guarded | New `api/coach/ask` endpoint. The website chat stays as it is. |
| C19 | Render free tier | `plan: free` in `render.yaml` (30 s cold start) | Doherty threshold, streaming AI | The cost doc already assumes Starter ($7). Confirm the owner is on Starter. A cold start would break every AI latency target. |

---

## 4. Device and performance assumptions (to be verified in the ★ field test)

**Target class:** 3–4 GB RAM Android with a Helio G85/G99, Snapdragon 680/685 or Dimensity 6000-series chip, running Android 11–14. The camera preview is analysed at 480p (it is never shown at analysis resolution).

| Budget | Assumption | Plan |
|---|---|---|
| Pose model | MediaPipe Pose Landmarker **lite** on the GPU delegate: about 20–30 fps at 256×256 input on this class. **Full:** about 10–18 fps. | Default to lite. Benchmark 60 frames at first launch and pick full only if it sustains ≥ 24 fps. Fall back to CPU (XNNPACK) if the GPU delegate fails. Drop to 15 fps under thermal throttling. *These are estimates, not measurements.* |
| Cue latency < 200 ms | ~35–50 ms inference + ~33 ms smoothing lag + about one frame for rep-state detection + TTS start (~80–150 ms on Android) | TTS start is the long pole. **Pre-warm the TTS engine and pre-synthesise the ~20 cue phrases** at session start where the platform allows, and fire the haptic and on-screen word at once (≈ 70 ms) so voice isn't the only signal. |
| Memory | The pose model is about 3–6 MB (lite) to 6–10 MB (full); camera buffers ~60 MB | Keep the JS thread out of the frame loop: landmarks → rule engine runs in a worklet/native thread and posts only cue events and 10 fps keypoints to JS. |
| Battery and thermal | 10 min of live check is roughly 4–6% battery and ~+6 °C | Keep the screen awake, track the thermal state, and show a "Phone is getting hot — pausing tracking" banner. |
| Storage | Clip at 720p, ~1.2 Mbps, no audio, 60 s ≈ 9 MB | Warn when free space is under 1 GB; 500 MB LRU cap. |

### Native stack proposal (needs EAS dev builds; Expo Go will not work for these screens)
- **Camera:** `react-native-vision-camera` with frame processors on `react-native-worklets`, plus video recording.
  - **Risk R1:** compatibility with RN 0.86 / Expo 57 and Reanimated 4 must be confirmed on a spike build before I commit to it.
  - **Fallback:** a small custom Expo module (Kotlin) using CameraX `ImageAnalysis` + `VideoCapture`.
- **Pose:** MediaPipe Tasks **Pose Landmarker** (33 landmarks plus world coordinates in metres) wrapped in a local Expo module (`modules/f7-pose`).
  - Chosen over ML Kit because ML Kit lacks metric world coordinates, which the size-normalised angles in §4.1 need.
  - iOS gets the same module later. Android first, because that is what members use.
- **TTS:** `expo-speech` (on-device, offline).
- **STT:** on-device recognition through a speech-recognition module.
  - Android 13+ supports on-device recognition. Older phones fall back to the network recogniser, and only with the member's consent.
  - Audio is never stored.
- **Barcode:** VisionCamera's code scanner (ML Kit, on-device).
- **Label OCR:** ML Kit Text Recognition on-device. The parsed numbers always go to a confirm screen.
- **Keep-awake:** `expo-keep-awake`.
- **Orientation:** `expo-screen-orientation`.

---

## 5. Risks

| # | Risk | Impact | Mitigation |
|---|---|---|---|
| R1 | Camera/pose native modules lag the RN 0.86 / Expo 57 release | Blocks modules 5–6 | Spike build first (1–2 days); custom-module fallback |
| R2 | Gym lighting, mirrors and other people in frame (multi-person) | False cues, wrong person tracked | Track the largest, most central person and lock onto them. Setup checks distance and light. The confidence gate is 0.6. Measure the false-cue rate in the field test (≤ 1 per 10 reps). |
| R3 | Squat knee valgus from a 45° front view is hard to judge in 2D | False positives | Use world coordinates; ship valgus as "minor" severity until field data tunes the thresholds. Trainers tune the rules in the web view. |
| R4 | Lumbar rounding can't be seen directly from landmarks | Overclaiming | Use the brief's proxy, label it "back angle changed", never say "rounded back = injury". |
| R5 | Vision portion estimates on mixed thalis | Calorie error ±30–50% | Reference objects, one-tap edits, and visible low-confidence marking. Nutrients still come from the table. |
| R6 | Removing model nutrients (C6) makes unmatched items slower to log | Logging friction | Grow aliases from logged misses (an admin "unmatched names" report) |
| R7 | AI cost growth | Owner cost | Quotas, caching, kill switch, ₹ per call logged; cost model in `02-architecture.md` |
| R8 | DPDP consent and erasure across device, Supabase and S3 | Legal | One `consents` table; revocation triggers cascade deletes; tested |
| R9 | Under-18 and existing accounts | Safety | Migration flags existing members aged < 18 and switches them to a training-only plan |
| R10 | Disordered-eating detection is undefined | Missed or false triggers | Needs a defined signal list (Q6) |
| R11 | Test coverage ≥ 90% | No coverage tool today (`run-ts.js` is a custom transpile runner) | Add Vitest + V8 coverage as a dev dependency of `shared/`; keep `run-ts.js` working |

---

## 6. Gaps the brief doesn't cover yet
- Landmark **fixtures** for the rule-engine tests (§8) need recorded sets: good reps plus each fault, for every supported exercise. I can build the recorder; someone at the gym has to perform the reps (about 13 exercises × ~6 clips).
- **Exercise rule thresholds** need an initial evidence-based value per fault. I'll draft them in the architecture doc. They must be marked "v0, untuned" until the field test.
- **The program document** (`Beginner_Womens_Gym_Program_12_Weeks.docx`) was **not attached** to this session and isn't in the repo. I need it to seed the library's cues, mistakes, substitutes and phase defaults.

---

## 7. Open questions (answers unblock the design spec)

1. **Conflict rulings:** accept the proposed resolutions in §3, especially C6 (table-only nutrients), C8 (unblock the mic) and C17 (S3 Mumbai for shared clips)?
2. **Program doc:** please attach `Beginner_Womens_Gym_Program_12_Weeks.docx`.
3. **Trainer:** is "Karthick" a real Fitness 7 trainer, and who will review shared clips and verify videos?
4. **Supabase region:** which region is the project in? Mumbai (ap-south-1) is preferred for health data.
5. **Render plan:** is the owner on Starter (always warm)?
6. **Disordered-eating signals:** OK to use a conservative list?
   - Self-reported history at onboarding (optional, private)
   - Repeated logging under ~800 kcal/day for 3+ days
   - Weight goal below BMI 18.5
   - Keyword and phrase detection in Ask Coach and logs
7. **Test phones:** which 3 Android models can be used for the field test?
8. **Rebrand (C13):** keep it separate from F7 Coach (my recommendation), or fold it in?

Once these are answered I'll write `01-design-spec.md` (★), then `02-architecture.md`, and only then start building.
