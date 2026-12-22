# StudyNest

**Your time. Your studies. Your progress.**

StudyNest is a personal academic management website designed around a calm blue and milk-white aesthetic. It combines a permanent 24-hour daily routine, a Saturday-first weekly planner, a 12-subject syllabus and chapter database, a distraction-free focus timer, and real-data academic analytics.

## Key Features

- **Weekly Planner (Default landing view)**: Starts on Saturday (`Sat → Sun → Mon → Tue → Wed → Thu → Fri`), integrates directly with your permanent daily routine, validates against overlapping sessions and non-study blocks, shows chapter names directly on session cards, includes an **Unscheduled Chapters** queue sorted by priority and deadlines, and supports saving/reusing weekly templates without auto-completing copied sessions.
- **Today Live Dashboard**: Greets you, highlights the currently active routine block and next upcoming activity based on your local device clock (strictly in 12-hour AM/PM format), and expands into a live 24-hour timeline.
- **Permanent 24-Hour Daily Routine**: Preloaded with your exact timetable:
  - **Every day**: Sleep (`12:00 AM–6:00 AM`), Study Session 1 (`6:00 AM–9:00 AM`), Breakfast (`9:00 AM–9:30 AM`), Study Session 2 (`9:30 AM–12:30 PM`), Lunch / Shower / Prayer (`12:30 PM–2:30 PM`), Sleep / Rest (`2:30 PM–5:00 PM`), Prayer / Snacks (`5:00 PM–6:00 PM`), Model Test (`6:00 PM–7:00 PM`), Free Time (`11:00 PM–12:00 AM`).
  - **Teacher Days (Sat, Mon, Tue)**: `7:00 PM–7:30 PM` Free, `7:30 PM–8:30 PM` Teacher Session, `8:30 PM–9:00 PM` Free, `9:00 PM–11:00 PM` Online Class (10h total academic: 7h independent + model test, 1h teacher, 2h online).
  - **Regular Study Days (Sun, Wed, Thu, Fri)**: `7:00 PM–11:00 PM` Flexible Evening Study (11h total academic).
- **12 Preloaded Subjects & Verified Chapters**: General Mathematics, Higher Mathematics, Physics, Chemistry, Biology, Bangla 1st Paper, Bangla 2nd Paper, English 1st Paper, English 2nd Paper, Bangladesh and Global Studies, Religion, and ICT — all initialized with empty chapter collections so no placeholder textbook chapters are ever invented. Includes JSON and CSV import with preview, subject matching, validation, and duplicate detection.
- **Focus Timer**: Pomodoro (`25/5/15m` customizable), Stopwatch, and Countdown with circular progress ring, timestamp accuracy across refreshes and backgrounded tabs, and strict exclusion of paused/break time.
- **Progress & Analytics**: Daily, weekly, and monthly statistics and six Recharts visualizations calculated strictly from real database records, with a toggle between **Pure Self-Study** and **Total Academic** engagement.
- **Offline-First & Backup**: All data persists locally in IndexedDB (Dexie.js). Full JSON backup/restore (merge or replace with preview), CSV exports, and Progressive Web App (PWA) installation are built in.
- **Optional Deep Study Strategist**: When running with the Node/Express server and a `GEMINI_API_KEY`, an optional planning assistant uses high-depth reasoning (`gemini-4-carbon`, `ThinkingLevel.HIGH`) to answer complex scheduling questions. Static GitHub Pages builds continue working 100% offline without any server or API key.

## Local Development

```bash
npm install
npm run dev
```

Run unit tests for pure time, schedule, and import/export logic:

```bash
npx --yes tsx --test src/utils/timeUtils.test.ts src/utils/scheduleUtils.test.ts src/utils/importExportUtils.test.ts
```

## Deploying to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. In your repository on GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. The included workflow `.github/workflows/deploy.yml` automatically sets `VITE_BASE_PATH=/<your-repo-name>/`, builds `dist/`, and publishes your static site.
5. StudyNest uses `HashRouter` and relative asset paths, so refreshing routes or opening subpaths like `https://<user>.github.io/studynest/` never produces a 404 error.
6. To deploy under a custom subpath manually, run:
   ```bash
   VITE_BASE_PATH=/studynest/ npm run build
   ```
