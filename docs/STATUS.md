# Status

## How to run

Needs Node.js 24 or later, [uv](https://docs.astral.sh/uv/), Google Chrome (for the end-to-end tests) and [gitleaks](https://github.com/gitleaks/gitleaks) on the PATH (for `npm run check`; `winget install gitleaks` or `brew install gitleaks`).

```
npm install        # frontend and test tooling
uv sync            # backend
npm run dev        # API on http://localhost:8000, app on http://localhost:5173
npm test           # pytest, Vitest, then Playwright (own ports 8001/5174, own database)
npm run check      # format, lint, types, secrets, then npm test with coverage; check:quick skips e2e
npm run format     # fix formatting (Prettier, ruff format)
npm run seed       # reset data/accountable.db to the sample data (add -- --empty for empty tables)
```

The app creates and seeds `data/accountable.db` on first start. Sample dates are relative to today.

If Playwright reports a missing browser, run `npx playwright install chrome`.

## Progress

- 2026-11-22: `docs/intent.md` refined after an interview: required fields, stage probabilities, close and reopen rules, delete rules, sample data scale, and quality criteria (validation, speed, keyboard, empty states).
- 2026-12-05: `docs/spec.md` written: requirements, data model, API, architecture and brand-based design for the MVP, with open concerns listed at the top.
- 2026-12-05: Three dashboard and pipeline mockups in `docs/mockups/` (A classic sidebar, B top navigation, C icon rail and bento grid), with Playwright screenshots in `docs/mockups/screenshots/`.
- 2026-12-05: Mockup C (`docs/mockups/c-bento.html`) chosen. `docs/spec.md` updated: mockup review decisions, concerns 14 to 16, dashboard and pipeline requirements, and design section 7 now follow Mockup C.
- 2026-12-05: `docs/plan.md` written: files that change, work in 8 phases (0 to 7), risks, and the unit and end-to-end tests that prove it.
- 2026-12-05: Phase 0 (skeleton): uv project with FastAPI `/api/health`; Vite React app with the icon rail and empty pages per section; `npm run dev` starts both; `npm test` runs pytest, Vitest and a Playwright smoke test. All pass on Windows.
- 2026-12-05: Phase 1 (data layer and sample data): SQLite schema with indexes and `ON DELETE SET NULL` foreign keys (pragma on every connection); `ACCOUNTABLE_DB` and `ACCOUNTABLE_TODAY` settings; deterministic sample data per spec section 6 (15 organizations, 40 contacts, 40 deals, 115 activities); `npm run seed` and auto-seed of a new database. 26 backend tests pass.
- 2026-12-05: Phase 2 (API and business rules): full JSON API from spec section 4; field-level 422 errors (`{"detail", "errors": {field: message}}`); one stage-change function for edit and move (rules C1 to C4) with column reindexing; delete impacts and deletes (C7); pipeline board with totals; dashboard figures (D1 to D6). 139 backend tests pass.
- 2026-12-05: Phase 3 (frontend foundation): brand tokens and component styles; typed API client with field errors and TanStack Query hooks; error boundary and toasts; shared DataTable (TanStack Table v9: search, three-state sort, row actions, empty and no-match states), FormDialog with fields (focus, Enter, Esc, focus return, server errors under fields), ConfirmDelete with impact text, badges, money, probability ring, initials, empty state; Zod schemas mirroring the backend rules and messages; money and date helpers. 69 Vitest tests pass.
- 2026-12-05: Phase 4 (Organizations, Contacts, Deals): list pages with search, sort, add, edit, delete and empty states (contact status filter); forms with validation and server errors under fields; record pages with linked records; activity logging, editing, deleting and mark-done on contact and deal timelines (contact timelines include their deals); Won or Lost in the deal form reveals a Reason field. End-to-end specs for start, organizations, contacts, deals, activities and validation (25 tests) pass.
- 2026-12-05: Phase 5 (Pipeline): stage strip and board (four open columns, narrow muted Won and Lost columns), cards with probability ring, initials and late chip; dnd-kit drag within and across columns by mouse and keyboard (Space, arrows, Space; Escape cancels; Enter opens the deal), "Drop here" placeholder, lifted card; optimistic moves with rollback and a toast, totals from the cache; close dialog after a drop on Won or Lost saves only the reason; Add deal in each open column. Vitest 79 and Playwright 35 pass.
- 2026-12-05: Phase 6 (Dashboard): Revenue won tile (dark, three headline figures, line chart with soft fill, peak labelled, hover tooltip; "No earlier data to compare" since the sample data covers only 12 months), Open pipeline (value, deals, late, stage bar and legend), Expected revenue (share of open value, closing soonest), tapered sales funnel with stage labels, deals closed bar chart, follow-ups with Done, recent activity with "(deleted)" entries; an empty state for every tile; hidden data tables for screen readers. Seed: this month's won deal now closes before today. Vitest 91 and Playwright 41 pass.
- 2026-12-05: Phase 7 (finish), automated part: every page checked for console errors and warnings; end-to-end specs for keyboard use, persistence (a newly started server reads the saved data; `npm run seed` restores the sample), empty database and speed (pages 215-507 ms, main actions 120-485 ms). Visual pass at 1280 and 1024 px: removed a sideways scroll at 1024 px, the pipeline board scrolls on its own when narrow, stage legend reflows; the deal form explains that an organization is needed when there is none. pytest 139, Vitest 91, Playwright 68 pass.
- 2026-12-05: `npm test` confirmed to run pytest, Vitest and Playwright and to exit non-zero when any test fails; documented in `AGENTS.md`. pytest 139, Vitest 91, Playwright 68 pass.
- 2026-12-05: Review fixes (see the review section below): close dialog waits for a saved move, closed deals keep 100 or 0 probability, a deal added as Won promotes its contact, a cleared probability returns to the default, activity edits keep seconds. pytest 144, Vitest 91, Playwright 69 pass.
- 2026-12-05: Docs reorganized for future changes: `intent.md` and `plan.md` moved to `docs/changes/mvp/`; `docs/spec.md` rewritten to describe the whole product as it stands (problem, product, constraints, design decisions, review fixes); `AGENTS.md` points to the spec first and to one folder per change; `docs/review.md` flags code the spec doesn't describe. No code changed.
- 2026-12-06: Quality checks: `npm run check` (Prettier, ESLint with TypeScript, React Hooks and jsx-a11y rules, ruff format and check, complexity at most 15, tsc, ty, gitleaks, then `npm test` with at least 80% coverage), `npm run check:quick` (no e2e) and `npm run format`. Fixed what they found: `seed.build` and `DealDialog` split up, typed `Required*` schema fields, inserts use RETURNING, Ctrl+Enter moved onto the text area, mypy-only ignores removed, e2e browser clock follows the server's time of day. New page tests against an in-memory fake API. pytest 144 (98% coverage), Vitest 146 (lines 89.8%, branches 82.1%). Full `npm run check` with e2e confirmed passing in CI (see the CI entry below).
- 2026-12-06: Hooks: lefthook pre-commit (formats the staged files and stages the fix, then lint, types and a gitleaks scan of the staged changes; no tests), installed by `npm install` through the `prepare` script. Claude Code hooks: `check:quick` when a turn ends, sending a failure back once (it lets the agent stop when `stop_hook_active` is set); `.env` changes blocked for Edit and Write by path and for any shell command that names `.env`. Each tested with passing and failing cases.
- 2026-12-06: CI: `.github/workflows/ci.yml`, one `check` job on every push to any branch: gitleaks 8.30.1 (checksum verified) over the history and working tree first, then Node 24 and uv (setup-uv v10.4.2, latest uv), `npm ci`, `uv sync --locked` and `npm run check` with the runner's Google Chrome; on failure it uploads `playwright-report/` and `test-results/`. Playwright also writes an HTML report when `CI` is set. No secrets used. First run on GitHub (commit `acac12b`, branch `harness`) passed: gitleaks scan, then the full `npm run check` including Playwright.
- 2026-12-06: `docs/IMPROVE.md`: steps to improve the harness at Deploy, after the review fixes and before the merge; `AGENTS.md` points to it.
- 2026-12-06: Dark mode (`docs/changes/dark-mode/`), all four phases, commit `6aac14d`. Every color now comes from a token in `theme/tokens.css` (a unit test fails on any color written elsewhere); dark values under `:root[data-mode='dark']`. The moon or sun toggle at the bottom of the rail saves the mode in localStorage, and a script in `index.html` applies it before the first paint. Light mode is pixel-identical to before on 14 screens (toggle hidden). Contrast checked in both modes by `tokens.test.ts`; light mode has pre-existing gaps below 4.5:1 (see the plan), dark mode has none. Screenshots in `docs/changes/dark-mode/`. `npm run check` passes: pytest 144, Vitest 252, Playwright 76. Manual check in both modes still to do (checklist below).
- 2026-12-06: Dark mode reviewed with `docs/REVIEW.md`: no Important findings (see the review section below).
- 2026-12-06: Harness improved after the dark-mode review (`docs/IMPROVE.md`). `AGENTS.md` now says how to record commits the person makes, and asks for a manual checklist per change; both were flagged in two reviews in a row. `docs/REVIEW.md` gains a Standards pass. `docs/review.md` was renamed to `docs/REVIEW.md`, the name every reference uses (Linux is case-sensitive). The `docs/STANDARDS.md` pointer in `AGENTS.md` now says what the file is. `docs/IMPROVE.md` now has the agent compare with earlier reviews and record each round here.

## Review of `mvp` against `main` (2026-12-05)

Reviewed with `docs/REVIEW.md`. No Important findings. Found (status after the fixes in brackets):

1. Pipeline close dialog opens before the move is saved. If the move fails, the dialog stays open and saving a reason shows "Reason saved" although the server drops it (the deal is still open). Same loss if the reason is saved before the move request finishes. [Fixed: the dialog opens only after the move is saved; e2e test for a failed drop.]
2. Editing a Won or Lost deal without changing its stage saves any probability typed (rule C1 says 100 or 0). [Fixed: the server keeps 100 or 0; the form shows the probability read-only for Won and Lost.]
3. Creating a deal straight into Won does not make its main contact a customer; changing the main contact of a Won deal does not either. [Fixed: both now make the contact a customer.]
4. Clearing the probability field on an edit keeps the old hand-set value instead of returning to the stage default the placeholder shows. [Fixed: a cleared probability returns to the stage default.]
5. Manual check (success criterion 12) not done yet. [Open: needs a person, see the checklist below.]
6. `docs/plan.md` progress table says "(not committed)" for every phase; all phases are in commit `7df91d8`. [Fixed: the table names `7df91d8`.]
7. Nit: `AGENTS.md`, `docs/STATUS.md` and `docs/review.md` changes not committed. [Fixed: committed.]
8. Nit: editing an activity drops the seconds from its time, so entries in the same minute can swap order. [Fixed: an unchanged time keeps its seconds.]

## Review of `dark-mode` against `main` (2026-12-06)

Reviewed with `docs/REVIEW.md`. No Important findings. Found (status in brackets):

1. Dark-mode Won and Lost stage colors are faint: `--won-tint` 2.41:1 and `--lost-tint` 1.75:1 on black tiles, 1.65:1 and 1.19:1 on the closed columns. Spec design decision 13 says chart marks meet 3:1 in both modes. Light-mode stage fills don't meet that either (Sea Green 1.89:1, Won 1.40:1 on white). `tokens.test.ts` checks marks only for Cerulean, and for Sea Green on the revenue tile. [Open: brighten the dark tints and test them, or narrow decision 13.]
2. Manual check in both modes not done (spec section 8). [Open: needs a person, see the dark-mode checklist below.] Same finding as in the `mvp` review.
3. Nit: the plan's progress table said "not committed" for every phase. [Fixed: it names `6aac14d`.] Same finding as in the `mvp` review.
4. Nit: the dark-mode entry above said "not yet committed". [Fixed.]

## Manual check: dark mode

Not done yet. A person runs `npm run seed`, then `npm run dev`, opens http://localhost:5173 in Chrome with the developer console open, and checks each item. Record the date and findings below.

- [ ] The app opens in light mode and looks as before, apart from the moon at the bottom of the rail
- [ ] The toggle switches every section at once, with no reload; the moon becomes a sun
- [ ] Tab reaches the toggle, its tooltip names it, and Enter switches the mode
- [ ] A refresh, a new tab and a restart of `npm run dev` all keep the mode; a dark page never flashes light on load
- [ ] `npm run seed` does not reset the mode
- [ ] In dark mode every screen is readable: dashboard tiles and chart tooltips, tables, record pages, the pipeline board and cards, a drag with its "Drop here" spot, dialogs, toasts, form errors, empty states
- [ ] In dark mode the revenue tile stays Midnight and still stands out as the one dark tile
- [ ] The console stays free of errors and warnings throughout

Findings:

## Manual check (success criterion 12)

Not done yet. A person runs `npm run seed`, then `npm run dev`, opens http://localhost:5173 in Chrome with the developer console open, and checks each item. Record the date and findings below.

- [ ] Dashboard: figures look right, charts show tooltips on hover, Done clears a follow-up
- [ ] Organizations: add, search, sort, edit, delete (read the impact message), open a record page
- [ ] Contacts: add at each status, status filter, edit, delete, log a note, call and email with a follow-up
- [ ] Deals: add, edit, set Won in the form (Reason field appears), Late badges, record page
- [ ] Pipeline: drag across and within columns with the mouse and with the keyboard, drop on Won and Lost, reopen, Add deal in a column; reload and check the order
- [ ] Keyboard only: Tab through the rail and a form, Enter saves, Esc cancels
- [ ] Every screen matches Mockup C and the brand (fonts, colors, no outlines); readable at 1024 px wide
- [ ] Console stays free of errors and warnings throughout

Findings:
