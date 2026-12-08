# DC Exam Trainer – IT00FD57 Data Center Environments

Learning site for the theory exam (Thu 10 Dec 2026, 09:30): lecture summaries, practice with instant feedback,
PUE/UPS/RAID calculation trainer, 55-question / 75-minute mock exam with the real scoring rules,
mistake box (spaced repetition) and flashcards.

## Run

- **Double-click** `index.html` – works offline (uses `data/bundle.js`).
- **Dev server:** `npm run dev` → http://localhost:5173 (reads the JSON files directly; no dependencies).

## Edit content

| File | Content |
|---|---|
| `data/questions.json` | all questions (`id, lecture, type, points, question, items?, options, correct, explanation, source, fromQuiz, unsure?`) |
| `data/topics.json` | lecture summaries, tables, memory aids, traps |
| `data/flashcards.json` | term ↔ definition |
| `data/config.json` | exam date, mock-exam mix, grade bands (assumed – only the 30 % pass mark is official) |

`correct` format: `mc`/`scenario` = indices of correct options · `matching` = option index per item ·
`fill` = option index per `{{n}}` blank · `calc` = number.

After editing run `npm run build` (validates the data and regenerates `data/bundle.js`).
`npm run stats` prints questions per lecture and type.

## Deploy to Vercel

Import the repository in Vercel (framework preset: *Other*). `vercel.json` runs `npm run build` and serves the
root folder. `material/` is excluded via `.vercelignore`.

Progress is stored per browser in `localStorage`, so every visitor has their own progress. Several people on
the same device can use separate **profiles** (Profiles & data page). Export/import moves progress between devices.
