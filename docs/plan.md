# Plan: building the Accountable MVP

How to build what `docs/intent.md` asks for and `docs/spec.md` specifies. Requirement IDs (T1, P3, C1 and so on) refer to the spec. The chosen design is Mockup C, `docs/mockups/c-bento.html`.

## Progress

| Phase | Status | Commit | Notes |
|---|---|---|---|
| 0. Skeleton | Done | (not committed) | Skeleton runs; pytest 1, Vitest 2, Playwright 2 passing |
| 1. Data layer and sample data | Done | (not committed) | Schema, settings, seed; pytest 26 passing |
| 2. API and business rules | Done | (not committed) | Full API and rules; pytest 139 passing |
| 3. Frontend foundation | Done | (not committed) | Shared UI, API layer, schemas; Vitest 69 passing |
| 4. Organizations, Contacts, Deals | Done | (not committed) | Lists, forms, record pages, timelines; Playwright 25 passing |
| 5. Pipeline | Done | (not committed) | Board, drag and drop, close dialog; Playwright 35 passing |
| 6. Dashboard | Done | (not committed) | All tiles, charts and empty states; Playwright 41 passing |
| 7. Finish and manual check | Waiting for review | (not committed) | Automated checks and visual pass done; manual check by a person pending (checklist in STATUS.md) |

Status is one of: Not started, In progress, Waiting for review, Done.

### Working agreement

- Work one phase at a time. Set its status to In progress when starting.
- At the end of a phase: run its tests, commit, set the status to Waiting for review, fill in the commit hash and a one-line note, and add a line to `docs/STATUS.md`.
- Then **stop**. Report briefly: what was built, test results, anything that differs from the plan, and what the next phase contains. Ask for feedback and wait for an explicit "continue" before starting the next phase.
- Feedback that changes the plan is written into this file before work resumes. The phase is marked Done once the user says continue.
- If a phase is interrupted (for example by running out of tokens), its status stays In progress and the Notes column says which step was reached, so the next session can pick it up from this file.

## 1. Files that change

Everything is new except `.gitignore` and `docs/STATUS.md`. `README.md` stays as it is.

### Root

| File | Purpose |
|---|---|
| `package.json` | npm workspaces (`frontend`), scripts `dev`, `test`, `seed`, plus `test:backend`, `test:frontend`, `test:e2e`; dev dependencies `concurrently`, `@playwright/test` |
| `package-lock.json` | lock file |
| `pyproject.toml`, `uv.lock` | Python 3.12 project: `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`, `email-validator`; dev: `pytest`, `httpx` |
| `playwright.config.ts` | Chrome channel, starts backend and frontend on ports 8001 and 5174 against `data/test.db` |
| `.gitignore` | add `data/` |
| `data/` | created at runtime, holds `accountable.db` (git-ignored) |

### Backend, `backend/accountable/`

| File | Purpose |
|---|---|
| `__init__.py` | package marker |
| `main.py` | FastAPI app, routers, 422 error format, creates and seeds the database on first start |
| `config.py` | `ACCOUNTABLE_DB` path and `ACCOUNTABLE_TODAY` override for tests |
| `db.py` | engine, `PRAGMA foreign_keys=ON` on every connection, `MetaData`, the four `Table` definitions and indexes, `create_all`, connection dependency |
| `schemas.py` | Pydantic request and response models, field validation (V1, V2) |
| `services/stages.py` | stage defaults, the single stage-change function (C1 to C4), position reindexing |
| `services/deletes.py` | delete-impact counts and deletes in one transaction (C7) |
| `services/dashboard.py` | KPIs, monthly series, funnel, follow-ups, recent activity (D1 to D6) |
| `services/money.py` | dollars to cents and back, expected revenue (C6) |
| `routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `pipeline.py`, `dashboard.py` | endpoints from spec section 4 |
| `seed.py` | sample data relative to today with a fixed random seed; `--empty` option for empty-state tests; entry point for `npm run seed` |

### Backend tests, `backend/tests/`

`conftest.py` (temporary database per test, fixed today, test client), and the test files listed under Proof.

### Frontend, `frontend/`

| File | Purpose |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `vitest.config.ts` | Vite React TypeScript app; `/api` proxied to the backend; dependencies: `react-router`, `@tanstack/react-query`, `@tanstack/react-table`, `recharts`, `@dnd-kit/core`, `@dnd-kit/sortable`, `react-hook-form`, `zod`, `@hookform/resolvers`, `@radix-ui/*` (dialog, tooltip, toast, select, checkbox), `date-fns`, `lucide-react`, `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |
| `src/main.tsx`, `src/App.tsx` | providers, router, error boundary (V3) |
| `src/theme/tokens.css`, `src/theme/fonts.ts`, `src/theme/global.css` | brand tokens (spec 7.1), bundled fonts |
| `src/api/client.ts`, `src/api/types.ts`, `src/api/hooks.ts` | typed fetch, field-error mapping, TanStack Query hooks and cache invalidation |
| `src/lib/format.ts`, `src/lib/deals.ts`, `src/lib/dates.ts`, `src/lib/schemas.ts` | money and date formatting, late and overdue logic, expected revenue, Zod schemas matching V1 and V2 |
| `src/components/layout/IconRail.tsx`, `PageHeader.tsx`, `Tile.tsx` | Mockup C layout |
| `src/components/DataTable.tsx` | TanStack Table with search, three-state sort, row actions, empty state (T1 to T6) |
| `src/components/FormDialog.tsx`, `ConfirmDelete.tsx`, `CloseDealDialog.tsx` | dialogs (T3, T5, C1) with keyboard behavior (Q2) |
| `src/components/EmptyState.tsx`, `Money.tsx`, `StageBadge.tsx`, `StatusBadge.tsx`, `ProbabilityRing.tsx`, `Initials.tsx`, `Toast.tsx` | shared pieces |
| `src/components/Timeline.tsx`, `ActivityForm.tsx` | timelines and activity logging (R4, R5) |
| `src/features/organizations/*`, `contacts/*`, `deals/*` | list page, form, detail page for each |
| `src/features/pipeline/PipelinePage.tsx`, `StageStrip.tsx`, `Column.tsx`, `DealCard.tsx`, `DropPlaceholder.tsx`, `useMoveDeal.ts` | board (P1 to P6) with optimistic moves |
| `src/features/dashboard/DashboardPage.tsx`, `RevenueTile.tsx`, `OpenPipelineTile.tsx`, `ExpectedRevenueTile.tsx`, `FunnelTile.tsx`, `DealsClosedTile.tsx`, `FollowUpsTile.tsx`, `RecentActivityTile.tsx` | dashboard (D1 to D7) |
| `src/**/*.test.ts(x)` | Vitest tests listed under Proof |

### End-to-end, `e2e/`

`fixtures.ts` (reseed before each spec file, console-error guard, fixed browser clock) and the spec files listed under Proof.

### Docs

`docs/STATUS.md`: how to run the app, and progress after each phase.

## 2. Order of work

Each phase ends with its tests passing and a commit. Later phases build on earlier ones; nothing in a phase depends on a later one.

### Phase 0: Skeleton
1. Root `package.json` with workspaces and the three scripts; `pyproject.toml` via `uv init` and `uv add`.
2. Empty FastAPI app with `/api/health`; Vite React app showing the icon rail and an empty page.
3. `npm run dev` starts both with `concurrently`; Vite proxies `/api`.
4. `npm test` runs pytest, Vitest and one Playwright smoke test against the test ports.
5. `docs/STATUS.md`: how to install and run.

Done when: `npm run dev` and `npm test` work on Windows from a clean checkout.

### Phase 1: Data layer and sample data
1. `db.py` tables, indexes, foreign keys with `ON DELETE SET NULL`.
2. `config.py` with `ACCOUNTABLE_DB` and `ACCOUNTABLE_TODAY`.
3. `seed.py` matching spec section 6, dates relative to today; `npm run seed`; auto-seed when the file is new.

Done when: seed tests pass and a fresh start creates a populated database.

### Phase 2: API and business rules
1. Schemas with validation and the 422 field-error format.
2. CRUD routers for organizations, contacts, deals, activities, including list counts and detail payloads.
3. `services/stages.py`: one function for every stage change, used by PATCH and move; reindexing of source and target columns.
4. `services/deletes.py` and the delete-impact endpoints.
5. `/api/pipeline` and `/api/dashboard`.

Done when: all backend tests pass. The API is complete before any screen is built, so the screens never wait on missing endpoints.

### Phase 3: Frontend foundation
1. Tokens, bundled fonts, global styles, icon rail with tooltips, page header, tiles.
2. API client, query hooks, error boundary, toasts.
3. Shared components: DataTable, FormDialog, ConfirmDelete, EmptyState, badges, Money.
4. Zod schemas and formatting helpers.

Done when: the shared component and helper unit tests pass.

### Phase 4: Organizations, Contacts, Deals
1. List pages with search, sort, add, edit, delete, empty states; contact status filter.
2. Forms with validation, server errors mapped onto fields, keyboard behavior.
3. Detail pages with linked records.
4. Activity form and timelines on contact and deal pages; edit and delete of activities.
5. Edit-form closing (Won or Lost reveals the Reason field, concern 9).

Done when: the tables, records, activities and validation end-to-end specs pass.

### Phase 5: Pipeline
1. Board layout, stage strip, column headers, cards (ring, initials, late chip).
2. dnd-kit sortable across and within columns, keyboard sensor, "Drop here" placeholder.
3. Optimistic move with rollback and toast; totals recomputed from the cache.
4. Close dialog after a drop on Won or Lost; add deal in a column.

Done when: the pipeline end-to-end specs pass, including order after refresh.

### Phase 6: Dashboard
1. Revenue tile with line chart, Open pipeline and Expected revenue tiles.
2. Funnel and Deals closed tiles.
3. Follow-ups with Done; Recent activity.
4. Empty states for every tile.

Done when: the dashboard end-to-end specs pass and figures match the seed.

### Phase 7: Finish and manual check
1. Console-error guard over every page; speed check (Q1).
2. Visual pass against Mockup C and the brand guidelines, screen by screen.
3. A person uses every section and action in Chrome end to end (success criterion 12) and records the result in `docs/STATUS.md`.

## 3. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Card order after drag (P3) is the hardest behavior: dnd-kit's indexes, optimistic cache updates and server reindexing must agree | Cards jump or end up in the wrong spot after refresh | The server is the source of truth: `move` returns the whole board and replaces the cache. Backend tests cover moves within a column, across columns, to the top and to the end. End-to-end tests reload after each drag |
| Drag and drop is flaky in Playwright | Unreliable tests | Use dnd-kit's keyboard sensor in most end-to-end drags (Space, arrows, Space), plus one mouse drag with stepped `mouse.move` calls |
| Close dialog after a drop: the move is saved before the reason is known | A reason is lost, or two stage-change entries are logged | The move saves the stage at once; the dialog then saves only `closed_reason` via PATCH, which does not count as a stage change. Tested on both drop and cancel |
| "Today" drives late deals, overdue follow-ups, close dates and the 12-month window | Tests pass or fail by date; off-by-one at midnight | `ACCOUNTABLE_TODAY` fixes the date for the backend in tests; Playwright fixes the browser clock. The server's local date is used everywhere, never UTC |
| SQLite enforces foreign keys only when told on each connection | Deletes leave dangling ids instead of nulls | Enable the pragma in an engine `connect` event; a delete test fails if it is missing |
| Money rounding | Totals off by a cent | Store integer cents; convert only at the API edge; unit tests on totals |
| Recharts has no tapered horizontal funnel | Hand-drawn chart code | Draw the funnel as a small SVG component from computed figures (as in the mockup). Recharts covers the line and bar charts |
| `npm run dev` on Windows, Mac and Linux | The single-command start fails on one platform | Only npm scripts, `concurrently` and `uv run`; no shell syntax. Check on Windows in each phase |
| Ports 8000 or 5173 already in use | The app does not start | Fixed ports with a clear error message; tests use separate ports 8001 and 5174 |
| Brand colors: Marigold and Coral look alike; Sea Green text fails contrast | Hard-to-read stages and links | Stage names always shown with colors; darkened text tokens (spec concerns 13 and 14) |
| Icon-only navigation for a non-technical user | Users lose their way | Tooltips, `aria-label`s and clear page titles (concern 15); checked in the manual pass |
| Scope creep from the mockups (filters, ranges, extra controls) | Time spent on unrequested features | Build only what the spec lists; mockup extras such as "Any contact" are out unless the spec names them |

## 4. Proof

`npm test` runs all three layers and fails if any test fails. Tests use their own database and a fixed today (2026-12-05), so they never touch your data.

### Backend unit tests (pytest, `backend/tests/`)

| File | What it proves |
|---|---|
| `test_db.py` | tables create; foreign keys on; deleting a parent sets children to null |
| `test_seed.py` | 15 organizations, 40 contacts, 40 deals; every stage and status present; won and lost deals spread over 12 months; 4 late deals; overdue, today and upcoming follow-ups; every Won deal's contact is a customer; same output on every run; `--empty` gives an empty database |
| `test_validation.py` | required fields per record (V1); email and website formats, bare domain saved with `https://`, value and probability ranges (V2); 422 body names the field |
| `test_organizations.py`, `test_contacts.py`, `test_deals_crud.py` | create, list, detail, update, delete; list counts and open value; status filter; new deal goes to the end of its column with its stage's probability |
| `test_stage_rules.py` | C1: Won sets close date to today, probability 100, saves the reason, makes the main contact a customer; Lost sets probability 0; no contact means no change. C2: reopening clears the reason, keeps the contact's status and the close date, resets probability. C3: manual probability kept on edit and reorder, reset on stage change. C4: one `stage_change` entry per change with the right text, none for reorder or reason-only edits. Same results through PATCH and move |
| `test_move.py` | move within a column up and down, across columns, to top and end; positions stay 0..n-1 in both columns; result survives a new request |
| `test_deletes.py` | delete-impact counts for each record type; C7 for organization, contact and deal; unlinked activities keep their `subject_label` |
| `test_activities.py` | create on contact and on deal; must link to one; edit and delete; `stage_change` cannot be created, edited or deleted; follow-up mark done |
| `test_dashboard.py` | against a small known dataset: revenue and deals won by month, win rate, open value, expected revenue (open only), late count, funnel (at stage or later, Lost excluded), follow-ups sorted overdue first, 10 most recent activities including unlinked ones; empty database gives zeros, not errors |
| `test_contact_timeline.py` | a contact's timeline includes their own activities and those on deals where they are the main contact, newest first (concern 4) |

### Frontend unit tests (Vitest, next to the code)

| File | What it proves |
|---|---|
| `lib/format.test.ts` | `$12,500`, `$1.2M`, `$0`; short dates; "7d overdue" |
| `lib/deals.test.ts` | late rule (C5), expected revenue (C6), column and board totals, stage defaults |
| `lib/dates.test.ts` | overdue, today and upcoming split around a fixed today |
| `lib/schemas.test.ts` | Zod schemas accept and reject the same inputs as the backend (V1, V2) |
| `components/DataTable.test.tsx` | search filters as you type; sort cycles ascending, descending, none; empty and no-match states |
| `components/FormDialog.test.tsx` | focus on first field; Enter submits; Esc cancels; server field errors appear under the right field |
| `components/ConfirmDelete.test.tsx` | shows the record name and impact counts |
| `features/pipeline/useMoveDeal.test.ts` | optimistic update moves the card and recomputes totals; failure rolls back and shows a toast |
| `features/pipeline/DealCard.test.tsx` | late chip only for open past-due deals; initials and ring |
| `features/dashboard/*.test.tsx` | each tile renders its empty state with no data |
| `App.test.tsx` | error boundary shows "Something went wrong" instead of a blank screen |

### End-to-end tests (Playwright, `e2e/`, installed Chrome)

Each spec maps to the intent's success criteria (SC). Every spec fails on any browser console error.

| File | What it proves |
|---|---|
| `start.spec.ts` | SC1: app opens on the dashboard with sample data; every section in the rail loads with data |
| `organizations.spec.ts` | SC2, SC3: add, search, sort, edit, delete with the impact message; contacts and deals unlinked, not deleted; changes survive reload; detail page shows linked contacts and deals |
| `contacts.spec.ts` | SC2, SC3: add a lead, a qualified contact and a customer; status filter; edit; delete keeps their deals; detail shows organization and timeline |
| `deals.spec.ts` | SC2, SC3, SC4: add, search, sort, edit, delete; late badge; closing in the edit form asks for the reason |
| `persistence.spec.ts` | SC2: changes survive a server restart; `npm run seed` restores the sample data |
| `pipeline.spec.ts` | SC4: drag to another column changes stage and probability and the deals list shows both; drop higher and lower in the same column keeps the spot after reload; totals change at once; add deal in a column starts at that stage; late cards stand out; drop on Won asks for a reason, sets close date to today and makes the contact a customer; drop on Lost; reopening; keyboard drag |
| `activities.spec.ts` | SC5: log a note, call and email with follow-up on a contact and a deal; timeline newest first; stage changes appear by themselves; edit and delete an activity; mark a follow-up done and it leaves the dashboard |
| `dashboard.spec.ts` | SC6, SC7: headline figures match the seed; line chart, bar chart and funnel present; winning a deal raises revenue won and deals won; a new follow-up appears; deleted-record activity shows "(deleted)" |
| `validation.spec.ts` | SC8: missing required fields, bad email and bad website show errors under the field; no crash or blank screen |
| `keyboard.spec.ts` | SC10: Tab, Enter and Esc in every form and dialog; focus returns to the trigger |
| `empty.spec.ts` | SC11: with `--empty`, every table and dashboard tile shows its empty state and a way to add the first record |
| `speed.spec.ts` | SC9: each page and main action finishes well under a second with the sample data |

### Manual check (SC12)

Before the MVP is called done, a person uses every section and action in Chrome the way a salesperson would, checks each screen by eye against Mockup C and the brand guidelines, confirms the console is clean, and records the date and findings in `docs/STATUS.md`. Passing tests are necessary but not enough.
