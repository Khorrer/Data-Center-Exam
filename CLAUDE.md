# CLAUDE.md – DC Exam Trainer

Learning website for the theory exam of **IT00FD57 Data Center Environments (Xamk)**.
Exam: **Thursday 10 Dec 2026, 09:30 (Finnish time)**, classroom D207-D208, 55 questions, 75 minutes,
no calculator, pass mark 30/100. Goal: top grade. The site is for learning, not for show.

## Ground rules (from the user)

- **Everything on the site is in English** (UI, questions, explanations). The user talks to Claude in German.
- **No invented facts.** Every question, explanation and number comes from the PDFs in `material/`
  (11 lecture slide decks, 7 quiz attempt reviews, exam rules). If a solution is unclear, set
  `"unsure": true` instead of guessing.
- **Design:** calm, focused, black and white. Only marking colors: red = wrong, green = correct,
  gray = skipped/partial. Feedback must also work without color (symbols ✓ ✗ ○, strikethrough,
  dashed/double borders). Light/dark switch plus a separate black-white ("B/W") switch for the marks.
  Technical, precise look; no hero section, no marketing, no stock photos.
- **Navigation:** left sidebar on desktop (≥ 921 px), top bar on smaller screens.
- On the calc trainer page the formulas are hidden behind a "Show formulas" button.
- Do not commit, push or deploy without the user's explicit OK.

## Stack and run

- Static vanilla HTML/CSS/JS, no framework, no dependencies, classic `<script>` tags (global `window.DCE`),
  so the site works by **double-clicking `index.html`** (`file://`).
- `npm run dev` → `node scripts/serve.mjs` on http://localhost:5173 (reads the JSON files directly).
- `npm run build` → `scripts/build-data.mjs` validates `data/*.json` and writes `data/bundle.js`
  (fallback for `file://`, where `fetch` of JSON is blocked). **Run it after every data edit.**
- `npm run stats` → questions per lecture and type, plus the `unsure` list.

## Files

| Path | Purpose |
|---|---|
| `index.html` | shell: sidebar nav, theme/B-W switches, countdown chip, profile chip |
| `css/app.css` | all styles; tokens on `:root`, `[data-theme="dark"]`, `[data-marks="mono"]` |
| `js/core.js` | DOM helper `h()`, data loading, profiles/progress in localStorage, exam scoring, mistake box |
| `js/question.js` | renderer for the 5 question types + feedback panel |
| `js/calc.js` | calc trainer generators (PUE/DCiE, UPS, RAID) |
| `js/views.js` | all pages + hash router (`#/`, `#/topics`, `#/topic/n`, `#/topic/n/slides`, `#/practice`, `#/run`, `#/calc`, `#/exam`, `#/exam/summary`, `#/exam/result/n`, `#/review`, `#/cards`, `#/abbr`, `#/settings`) |
| `js/app.js` | startup, theme switches, header chrome |
| `data/questions.json` | question pool (source of truth) |
| `data/topics.json` | lecture summaries, comparison tables, "remember", "traps" |
| `data/slides.json` | slide-by-slide notes per lecture (357 slides; `{lecture, file, slides:[{slide, title, points}]}`), shown on the "Slide notes" tab of each lecture |
| `data/abbreviations.json` | 172 abbreviations `{abbr, full, def, cat, lectures}` for the "Abbreviations" page (search + lecture filter); `lectures` = decks whose text contains the abbreviation |
| `data/flashcards.json` | term ↔ definition (145 cards) |
| `data/config.json` | exam date, exam size/time/pass %, mock-exam mix, grade bands |
| `data/bundle.js` | GENERATED – do not edit by hand |
| `vercel.json`, `.vercelignore` | Vercel deploy (build = `npm run build`, output = root, `material/` excluded) |
| `material/` | source PDFs – local only, never in the repo |

## Question format

Fields: `id, lecture (1-11), type, points, question, items? (matching), options, correct, tolerance? (calc),
explanation, source, fromQuiz, choose? (mc/scenario), unsure?, note?`

- `type`: `mc` (1 p) · `matching` (2 p) · `fill` (2 p, blanks as `{{1}}`, `{{2}}` …) · `calc` (2 p) · `scenario` (2 p)
- `correct`: mc/scenario = array of correct option indices · matching = option index per item ·
  fill = option index per blank · calc = number.
- IDs: quiz questions `Q-<quiz>-NN` (pow, cool, ee, stor, raid, fire, net); own questions `LNN-<type>-NN`.
- `source`: `"Quiz … .pdf, Question N | PowerPoint-X.pdf, slide S"` or `"PowerPoint-X.pdf, slide S"`.

## Exam scoring rules (implemented in `D.score`)

- MC/scenario: each correct choice = points/#correct; each wrong choice cancels one correct; minimum 0.
- Matching/fill: points × correct pairs (blanks) / total.
- Calc: all or nothing, tolerance 0.01. A decimal comma is accepted but the user gets a warning
  (the exam wants a decimal point).
- Mock exam: 5 questions per lecture, slots `mc, mc, scenario, matching|fill, calc|mc`, shuffled, 75-min timer,
  autosubmit at 0:00, draft survives reloads.
- Grade: only the 30 % pass mark is official; the 0-5 bands in `config.json` are an **assumption** (shown as "est.").

## Mistake box (simple spaced repetition)

A question that is not fully correct goes into the box (`box: true`, `streak: 0`). It leaves after
**3 correct answers in a row**; after each correct answer it is due again after 10 min, then 1 h.
Wrong answers are also re-inserted later in the same practice session.

## Progress storage

- `localStorage` per browser and origin (not cookies, no server): keys `dce:profiles`, `dce:p:<profileId>`, `dce:prefs`.
- Profiles allow several users on one device; export/import JSON moves progress between devices.
- On Vercel every visitor automatically has separate progress. Real cross-device accounts would need a
  backend (e.g. Supabase) – deliberately not built.

## Content status (as of 2026-12-08)

- Slide notes: every content slide of the 11 decks has 1-6 bullet points (text extracted from the PDFs; diagram-only
  slides were read from rendered images). Title, end and pure photo slides are skipped. "Read" ticks are stored in
  `progress.slides["<lecture>-<slide>"]`. The Key points/tables/traps on the Overview tab stay unchanged.

- 543 questions: 231 quiz questions (verbatim) + 312 from the slides. Per lecture:
  L1 41 · L2 58 · L3 41 · L4 50 · L5 71 · L6 34 · L7 42 · L8 74 · L9 48 · L10 54 · L11 30. Every type in every lecture.
- No quiz exists for L1, L3, L6, L11 → those questions are written from the slides only.
- Weakest quiz was Energy Efficiency (70 %) → L5 has the most questions incl. 16 PUE calculations.
- Quiz PDFs contain no "The correct answer is …" text, only ✓ (U+F058) / ✗ (U+F057) marks on chosen answers.
  Correct answers = selected options of fully correct questions; partially correct and unanswered ones were
  resolved from the Moodle score arithmetic + slides (explained in each question's `note`).
- `unsure: true`: Q-ee-25, Q-ee-27, Q-ee-28, Q-ee-29 (topics not covered explicitly in the slides).
- Known slide/quiz differences (kept quiz answers, noted under "traps"): inlet air 18-27 °C (quiz) vs. 24-27 °C
  (slides); RH 40-60 % (quiz) vs. 40-55 % (slides); QSFP-DD 400 G (quiz) vs. 800 G (slide table);
  SAS 128 devices/16 384 (L3) vs. 65 536 via expanders (L6); RAID 60 capacity only appears in the RAID quiz.
- Spot check: 22 questions verified against the PDFs, all correct.

## Testing

Tested in headless Chrome (Playwright from a scratch folder, not part of the repo): all routes, practice with
keyboard, feedback in color/B-W/dark, calc trainer (60 generated tasks), flashcards, profiles, 390 px phone
width, `file://` mode, and a full mock exam whose score matched an independent scorer exactly
(per-question diffs: 0, incl. partial points and MC cancellation).
