# SportsMasters — notes for Claude Code

Sports trading-card collection game (PWA), vanilla JS ES modules built with Vite. User-facing text and docs are in French.

- Run: `npm run dev`. Check everything before committing: `npm run check` (ESLint, Prettier, Vitest, build).
- Layout: `src/core` (logic, no DOM screens), `src/data` (pure data), `src/ui` (shared UI pieces), `src/features/<area>` (one folder per game area), `src/styles` (CSS split by area, cascade order set in `styles/index.css`). See LISEZMOI.md "Structure du code".
- Never add a big single file or a global variable. New feature = new module under `src/features/`, imported from `src/main.js`.
- Modules register public functions on the shared `SM` object (`src/core/sm.js`). Some modules wrap functions defined earlier (e.g. `ui.inspect`, `ui.renderShop`, `M.renderPlay`), so the import order in `src/main.js` matters.
- Save format: localStorage key `sportsmasters_v7`, `v: 7`. Never break existing saves; put format changes in `migrateSave()` (`src/core/save.js`) with a test in `tests/save.test.js`.
- Online data from other players is untrusted: escape with `U.esc()` and validate ids/finishes before rendering.
- `sw.js` is generated at build time by `vite.config.js`; do not add a hand-written one.
- Store apps (Android/iPhone) wrap the same build with Capacitor: `capacitor.config.json`, `android/`, `ios/`, app-only code in `src/features/native/`, `isNative()` in `src/app/platform.js`. Built by `.github/workflows/app.yml`; owner steps in APPLI-MOBILE.md. Capacitor CLI needs Node 24.
