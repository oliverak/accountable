# Spec: the Accountable MVP

Requirements and design for the MVP described in `docs/intent.md`, using the stack in `docs/TECH_STACK.md` and the brand guidelines in `.claude/skills/brand`.

## Concerns and decisions to confirm

Each item is a gap or tension in the intent. The spec takes the position shown; change it here if you disagree.

1. **Deals whose organization is deleted.** The organization is required on a deal, yet deleting an organization leaves its deals without one. Decision: the organization is required when a deal is created, and when an orphaned deal is next edited the form asks for one. Orphaned deals show "No organization" in muted text.
2. **Six stages, five brand colors.** The brand gives five colors and the pipeline has six stages. Decision: the four open stages use Sea Green, Marigold, Coral and Cerulean, in that order. Won uses a muted Sea Green tint, Lost a muted Raspberry tint, which also covers the requirement that closed columns look muted.
3. **Fonts offline.** The brand fonts come from Google Fonts, but the app must work without internet. Decision: bundle them with the `@fontsource` packages so nothing is fetched at runtime.
4. **What a contact's timeline includes.** The intent says "everything that has happened with them". Decision: a contact's timeline shows activities logged on the contact, plus activities and stage changes on deals where they are the main contact, each labelled with the deal name.
5. **Stage-change entries are system activities.** The intent lists three activity types (note, call, email). Decision: stage changes are stored as activities of a fourth type, `stage_change`, created only by the system. They show in timelines and recent activity but cannot be edited or deleted, and they are not in the type picker.
6. **Unlinked activities need a label.** After a contact or deal is deleted, its activities stay in recent activity but have nothing to point to. Decision: each activity stores a snapshot of the name of the record it was logged on, shown as "Acme renewal (deleted)" once the link is gone.
7. **Funnel definition.** "How much value reaches each stage" is open to reading. Decision: for each stage from New to Won, the funnel shows the total value of deals currently at that stage or any later stage, Lost excluded. This needs no stage history and always narrows from left to right.
8. **Revenue won by month** uses the deal's close date. A Won deal whose close date is edited into the future counts in that future month, which falls outside the 12-month chart. This is accepted.
9. **Closing from the edit form.** The reason dialog is a drag interaction. Decision: in the edit form, choosing Won or Lost reveals a "Reason" field inline instead of a second dialog, and the close date is set to today unless the user changed it in the same edit.
10. **Sample data dates.** The data must span "the past 12 months" and include late deals and overdue follow-ups. Decision: the seed generates dates relative to the day it runs, from a fixed random seed, so the data always looks current and is reproducible.
11. **Manual probability and reordering.** Moving a card within its own column is not a stage change, so a hand-set probability is kept. Only a change of stage resets it.
12. **Won with no main contact** changes no contact. Reopening a Won deal does not demote its contact, as the intent states.
13. **Brand contrast.** Sea Green and Marigold text on light backgrounds fails contrast. Decision: darkened text variants are defined as tokens (below) and the bright colors are used only for fills, chart marks and badges with Midnight text.
14. **Marigold and Coral look alike.** A palette check shows Qualified (Marigold) and Proposal (Coral), which sit next to each other, are hard to tell apart even with normal color vision. Decision: a stage color never appears without its stage name beside it, in charts, legends, column headers and the stage strip.
15. **Icon-only navigation.** The chosen design (Mockup C) uses an icon rail with no visible labels, and the user is non-technical. Decision: each rail icon shows its name in a tooltip on hover and on keyboard focus, has an `aria-label`, and the current page's name is always the page title. Revisit if users hesitate between icons.
16. **Closed columns without an outline.** Mockup C draws the Won and Lost columns with a thin outline, which the brand rules out ("panels are rounded with no outline"). Decision: closed columns use a lighter tint of the page background and reduced-opacity cards instead.

## Design decisions from the mockup review (2026-12-05)

Three mockups of the Dashboard and Pipeline were made in `docs/mockups/`, with screenshots in `docs/mockups/screenshots/`. Decisions:

- **Mockup C, `docs/mockups/c-bento.html`, is the chosen design.** Section 7 describes it. When the spec and the mockup differ, the spec wins.
- **No stretched empty space in dashboard tiles.** In the mockups, tiles that are shorter than their row neighbor showed a blank lower half. Every tile must either fill its height with useful content (for example the per-stage breakdown under Open pipeline) or the grid must be arranged so tiles are not stretched.
- **The drop placeholder must read as a drop spot.** In the mockups the empty box in a column (where a dragged card will land) was mistaken for an empty deal card. It appears only while a card is being dragged, uses a dashed Cerulean outline on a light Cerulean tint, has the same height as the dragged card, and shows the text "Drop here". The faded "ghost" card in Mockup C is not used.
- **Mockups A and B are kept for reference only** and are not built.

## 1. Scope

In scope: the five sections (Dashboard, Organizations, Contacts, Deals, Pipeline), the four record types, the rules, sample data, the three npm commands, light mode on laptop and desktop screens.

Out of scope: everything listed as "Not in the MVP" in the intent.

## 2. Functional requirements

IDs are referenced by tests.

### 2.1 Tables (Organizations, Contacts, Deals)

- **T1** Each table has a search box that filters rows as you type, matching any text column (case-insensitive).
- **T2** Clicking a column heading sorts by it; clicking again reverses; a third click clears the sort. The active sort shows an arrow.
- **T3** An "Add" button opens a form dialog for a new record.
- **T4** Each row has Edit and Delete actions. Clicking the row elsewhere opens the record's page.
- **T5** Delete opens a confirmation that names the record and states the effect on linked records, with counts, for example: "3 contacts and 2 deals will no longer be linked to an organization. 5 activities will be kept."
- **T6** With no records, or no search matches, the table shows an empty state with a short message and, when empty, an "Add" button.
- **T7** Columns:
  - Organizations: Name, Industry, Website, Contacts (count), Open deals (count), Open value.
  - Contacts: Name, Status (badge), Organization, Job title, Email, Phone. A status filter (All, Lead, Qualified, Customer) sits beside search.
  - Deals: Name, Organization, Main contact, Stage (badge), Value, Probability, Expected revenue, Close date. Late deals show a Raspberry "Late" badge beside the close date.

### 2.2 Record pages

- **R1** Organization page: details, edit and delete, a contacts list and a deals list (each with an add button that pre-fills the organization).
- **R2** Contact page: details, status, organization link, edit and delete, deals where they are main contact, and their timeline (see concern 4).
- **R3** Deal page: details including stage, probability, expected revenue, close date, reason (when closed), links to organization and main contact, edit and delete, and its timeline. A late deal shows a "Late" badge in the header.
- **R4** Contact and deal pages have a "Log activity" form: type (note, call, email), description, date and time (defaults to now), optional follow-up date.
- **R5** Timelines are newest first. Each entry shows an icon for its type, the description, when it happened, and its follow-up date and done state if it has one. Note, call and email entries can be edited and deleted from the timeline.

### 2.3 Pipeline

- **P1** Six columns in stage order. The four open columns share the width equally; Won and Lost are narrower (about 170 px) and visually muted (lighter tint, reduced-opacity cards).
- **P2** Open-stage cards show deal name, organization, a probability ring, value, close date and the main contact's initials (full name on hover). A late deal's close date shows as a Raspberry chip. Closed-stage cards are compact: name, organization, value and close date.
- **P3** Dragging a card to another column changes its stage. Dragging within a column or to a specific spot in another column sets its position. The card stays exactly where it was dropped, including after a refresh.
- **P4** Above the board, a stage strip shows one segment per open stage (name, count, value, expected revenue) and a Midnight total segment (open value and expected revenue). Each column header shows its deal count and total value. All update immediately on drop (optimistic update, rolled back with a toast if the save fails).
- **P5** Each column has an "Add deal" button that opens the deal form with that stage set.
- **P6** Dropping on Won or Lost opens the close dialog (rule C1). Cancelling the dialog keeps the move and skips the reason. Keyboard dragging is supported (dnd-kit keyboard sensor).

### 2.4 Dashboard

- **D1** Headline figures: Revenue won, Deals won and Win rate (last 12 months, each with a comparison to the previous 12 months) in the revenue tile; Open pipeline value (with deal count, late count and a per-stage breakdown) and Expected revenue (open deals) in their own tiles.
- **D2** Line chart: revenue won per month, last 12 months including the current month.
- **D3** Bar chart: deals won and deals lost per month, same 12 months.
- **D4** Pipeline visual: a tapered funnel of value by stage (concern 7), labelled under each stage with its value and its percentage of the previous stage; plus a segmented bar of open value per open stage in the Open pipeline tile.
- **D5** Follow-ups: open follow-ups, overdue first ("7d overdue" in Raspberry), then due today and upcoming, each with its type, its contact or deal, and a "Done" button that marks it done.
- **D6** Recent activity: the 10 most recent activities of any type, including stage changes and unlinked entries.
- **D7** Every figure is computed from current data on each load. With no data, each card shows an empty state instead of a blank chart.

### 2.5 Rules

- **C1 Closing.** When a deal's stage changes to Won or Lost, by drag or by edit: the user is asked for an optional reason, `closed_reason` is saved, `close_date` is set to today, probability becomes 100 or 0. If Won and the deal has a main contact, that contact's status becomes customer.
- **C2 Reopening.** When a Won or Lost deal moves to an open stage: `closed_reason` is cleared, probability takes the new stage's default, the contact's status is unchanged, `close_date` is unchanged.
- **C3 Probability.** Stage defaults: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. A new deal takes its stage's default unless one is entered. A hand-set probability is kept until the stage changes.
- **C4 Stage log.** Every stage change creates a `stage_change` activity on the deal: "Moved from Proposal to Negotiation".
- **C5 Late.** A deal is late when its stage is open and `close_date` is before today.
- **C6 Expected revenue** = value x probability / 100, summed over open deals only.
- **C7 Deletes.** Organization: its contacts and deals have `organization_id` set to null. Contact: deals have `main_contact_id` set to null; activities have `contact_id` set to null. Deal: activities have `deal_id` set to null. All inside one transaction.

### 2.6 Validation

- **V1** Required: organization name; contact name; deal name, organization (concern 1), stage, value; activity type, description, occurred at, and a contact or deal.
- **V2** Email must be a valid address; website must be a valid http(s) URL (a bare domain like `acme.com` is accepted and saved with `https://`). Value is a non-negative number with at most 2 decimals; probability is an integer 0 to 100.
- **V3** Errors appear under the field on blur and on submit. The backend validates the same rules and returns 422 with field-level messages, which the form maps onto its fields. No unhandled error ever shows a blank screen: a top-level error boundary shows a "Something went wrong" panel with a reload button.

### 2.7 Quality

- **Q1** Every page and action responds in well under a second with the sample data.
- **Q2** Forms and dialogs: Tab moves between fields, Enter submits, Esc cancels. Focus goes to the first field on open and returns to the trigger on close.
- **Q3** No console errors or warnings in normal use.

## 3. Data model

SQLite, defined with SQLAlchemy Core `Table` objects. Foreign keys enabled (`PRAGMA foreign_keys=ON`) with `ON DELETE SET NULL`. Timestamps are UTC ISO strings; dates are `YYYY-MM-DD`. Money is stored as integer cents.

**organizations**: `id` PK, `name` text not null, `website` text, `industry` text, `notes` text, `created_at`, `updated_at`.

**contacts**: `id` PK, `name` text not null, `email`, `phone`, `job_title`, `organization_id` FK null, `status` text not null (`lead` | `qualified` | `customer`, default `lead`), `created_at`, `updated_at`.

**deals**: `id` PK, `name` text not null, `organization_id` FK null, `main_contact_id` FK null, `stage` text not null (`new` | `qualified` | `proposal` | `negotiation` | `won` | `lost`), `value_cents` int not null, `probability` int not null, `close_date` date null, `closed_reason` text null, `position` int not null (order within stage, 0-based), `created_at`, `updated_at`.

**activities**: `id` PK, `type` text not null (`note` | `call` | `email` | `stage_change`), `description` text not null, `occurred_at` datetime not null, `contact_id` FK null, `deal_id` FK null, `subject_label` text not null (snapshot of the contact or deal name, concern 6), `follow_up_date` date null, `follow_up_done` bool default false, `created_at`, `updated_at`.

Indexes on every FK, `deals(stage, position)`, `activities(occurred_at)`, `activities(follow_up_date)`.

## 4. API

FastAPI under `/api`, JSON only. Pydantic models for request and response. Money crosses the API as `value` in dollars (number); the backend converts to cents.

| Method | Path | Purpose |
|---|---|---|
| GET/POST | `/api/organizations` | list (with contact and open-deal counts and open value) / create |
| GET/PATCH/DELETE | `/api/organizations/{id}` | detail with contacts and deals / update / delete |
| GET | `/api/organizations/{id}/delete-impact` | counts for the delete dialog |
| GET/POST | `/api/contacts` | list (`?status=` optional) / create |
| GET/PATCH/DELETE | `/api/contacts/{id}` | detail with organization, deals, timeline / update / delete |
| GET | `/api/contacts/{id}/delete-impact` | counts |
| GET/POST | `/api/deals` | list / create (position = end of its column) |
| GET/PATCH/DELETE | `/api/deals/{id}` | detail with timeline / update (applies rules C1 to C4) / delete |
| GET | `/api/deals/{id}/delete-impact` | counts |
| POST | `/api/deals/{id}/move` | body `{stage, index, closed_reason?}`; sets stage and position, reindexes source and target columns, applies C1 to C4; returns the updated board |
| GET | `/api/pipeline` | deals grouped by stage in position order, with column and board totals |
| POST | `/api/activities` | create (note, call, email only) |
| PATCH/DELETE | `/api/activities/{id}` | update / delete (rejected with 400 for `stage_change`) |
| GET | `/api/dashboard` | KPIs, monthly series, funnel, open follow-ups, recent activity |
| GET | `/api/health` | liveness |

Search and sort run in the browser: the lists are small (tens of rows) and this keeps every keystroke instant. Stage-change logic lives in one backend service function used by both PATCH and move, so the rules are applied once.

## 5. Architecture

```
accountable/
  package.json          npm scripts, workspaces: ["frontend"]
  pyproject.toml uv.lock
  backend/
    accountable/
      main.py           FastAPI app, routers, serves /api
      db.py             engine, metadata, tables, connection per request
      schemas.py        Pydantic models
      services/         deals.py (stage rules), dashboard.py, deletes.py
      routers/          organizations, contacts, deals, activities, dashboard
      seed.py           sample data generator, `uv run python -m accountable.seed`
    tests/              pytest
  frontend/
    src/
      api/              typed fetch client and TanStack Query hooks
      components/       DataTable, FormDialog, ConfirmDelete, Timeline, StageBadge, Money, EmptyState
      pages/            Dashboard, Organizations, Contacts, Deals, Pipeline, *Detail
      theme/            tokens.css, fonts
    tests via Vitest
  e2e/                  Playwright Test specs and config
  data/                 accountable.db (git-ignored)
```

- **Commands.** `npm run dev` runs uvicorn on port 8000 and Vite on 5173 together via `concurrently`; Vite proxies `/api` to the backend. `npm run seed` drops and recreates the database with sample data. `npm test` runs pytest, Vitest, then Playwright. The backend creates and seeds the database on startup if the file does not exist.
- **Test isolation.** The database path comes from `ACCOUNTABLE_DB` (default `data/accountable.db`). pytest uses a temporary file per test; Playwright starts the app with `ACCOUNTABLE_DB=data/test.db`, reseeded before the run, on ports 8001 and 5174.
- **Libraries.**
  - Backend: FastAPI, Uvicorn, SQLAlchemy (Core), Pydantic, pytest, httpx.
  - Frontend: React, React Router, TanStack Query (server state, optimistic pipeline moves), TanStack Table (tables), Recharts (charts), dnd-kit (pipeline drag and drop, including keyboard), React Hook Form with Zod (forms and validation), Radix UI primitives (dialog, dropdown, checkbox, toast), date-fns, lucide-react (icons), `@fontsource` packages for the three brand fonts.
  - Root: concurrently, @playwright/test using the installed Chrome (`channel: "chrome"`).

## 6. Sample data

Generated by `seed.py` with a fixed random seed, dates relative to today (concern 10).

- 15 organizations across at least 6 industries (software, manufacturing, healthcare, retail, logistics, finance, education), realistic names, websites and short notes.
- 40 contacts: about 15 leads, 10 qualified, 15 customers; 3 or 4 without an organization.
- 40 deals: about 12 won and 6 lost with close dates spread over the past 12 months (with reasons on most), 22 open across the four open stages with close dates over the next 3 months, of which 4 are already past their close date (late). Values from $2,000 to $120,000. Every Won deal's main contact is a customer.
- About 120 activities: a mix of notes, calls and emails over the past 12 months, stage-change entries matching each deal's history, and about 10 open follow-ups (4 overdue, 2 due today, 4 upcoming) plus some done.

## 7. Design

The brand guidelines take priority over general design guidance. Light mode only, laid out for screens 1280 px and wider, usable down to 1024 px.

### 7.1 Tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | page background |
| `--panel` | `#FFFFFF` | panels, cards, tables, dialogs |
| `--ink` | `#073B4C` Midnight | body text, headings |
| `--ink-muted` | Midnight at 65% | secondary text, table headings |
| `--sea-green` | `#06D6A0` | primary buttons (Midnight text), fills, chart series 1 |
| `--sea-green-text` | `#04866A` | links and Sea Green text on light backgrounds |
| `--marigold` | `#FFC145` | fills, chart series 2 |
| `--marigold-text` | `#9A6A00` | Marigold text on light backgrounds |
| `--coral` | `#F78C6B` | fills, chart series 3 |
| `--cerulean` | `#118AB2` | information, chart series 4 (white text) |
| `--raspberry` | `#EF476F` | late, overdue, destructive actions (white text) |
| `--radius` | 16px tiles and columns, 12px cards and rail items, 10px controls, 999px badges | |
| `--shadow` | `0 1px 2px rgba(7,59,76,.06), 0 4px 16px rgba(7,59,76,.06)` | panels lift with shadow, never an outline |

Fonts: Instrument Sans for all UI text; JetBrains Mono for money, percentages, counts, dates in tables and IDs (with tabular figures so columns align); Instrument Serif italic only for the short note beside each page title and for empty-state headlines.

Stage colors: New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, Won muted Sea Green tint, Lost muted Raspberry tint (concern 2). Contact status: Lead Marigold, Qualified Cerulean, Customer Sea Green.

### 7.2 Layout

The layout follows Mockup C (`docs/mockups/c-bento.html`).

- **Icon rail.** A 76 px rail on the page background, no panel behind it. At the top, the Accountable mark (Midnight rounded square with a Sea Green "A"). Below, one 48 px icon button per section. The active item is a white rounded tile with a soft shadow and a small Sea Green dot. Each icon has a tooltip and an `aria-label` (concern 15).
- **Header row.** Page title at 26 px semibold, followed by a short Instrument Serif italic note (today's date on the dashboard, the open deal count on the pipeline). Search and the page's actions sit at the right; the primary action is a Sea Green button.
- **Tiles.** White tiles with 16 px radius and the soft shadow, no outline. A 12-column grid with 14 px gaps. Tiles never show stretched empty space (see the mockup review decisions).
- One dark tile per screen at most: the dashboard's revenue tile uses a Midnight background with Sea Mist and white text.
- No single-edge borders or stripes on panels, cards or list items, and no rule across the top of the page. State is shown with a small colored dot or a chip instead. Tables separate rows with whitespace and a very light row hover.
- Gradients used sparingly: only the soft fill under the revenue line chart.

### 7.3 Screens

- **Dashboard.** A bento grid, top to bottom:
  - Row 1: the **Revenue won** tile (8 columns, Midnight): Revenue won, Deals won and Win rate as large mono figures with their comparison in light Sea Green, then the revenue line chart in Sea Green with a soft fill and the highest month labelled. Beside it (4 columns), two stacked white tiles: **Open pipeline** (value, deal count, late count in Raspberry, a segmented stage bar and a two-column stage legend with values) and **Expected revenue** (value, a Marigold bar showing its share of open value, and a short list of the open deals closing soonest so the tile has no empty space).
  - Row 2: **Sales funnel** (7 columns): a tapered funnel with one band per stage, New to Won, and under it each stage's name, value and percentage of the previous stage. **Deals closed** (5 columns): grouped bars of won (Sea Green) and lost (Raspberry) per month with a legend.
  - Row 3: **Follow-ups** (6 columns): rows on a light tint, each with a status dot (Raspberry overdue, Marigold today, Sea Mist upcoming), the text, type and linked record, the due state, and a "Done" button. **Recent activity** (6 columns): each entry has a type icon on a small colored square (Cerulean stage change, Sea Green call, Marigold email, Coral note), the record name in bold, the text, and the time in mono.
  - Charts use light gridlines, muted mono axis labels, and a hover tooltip with month and value in currency.
- **Tables.** Toolbar with search (and status filter on Contacts), the table on a white panel, row actions shown on hover and always reachable by keyboard.
- **Record pages.** Header panel with name, badges and actions; a details panel on the left; linked records and the timeline on the right.
- **Pipeline.**
  - **Stage strip** across the top, one rounded panel split into segments: New, Qualified, Proposal and Negotiation in their stage colors (each with "Stage · count", value and "Exp." expected revenue), then a Midnight segment with open value and expected revenue. Segments are flat blocks, not chevrons.
  - **Board** filling the width: four equal open columns and two narrow closed columns. Columns are rounded tinted areas (open: a darker tint of the page background; closed: a lighter tint). Column headers show a stage-colored dot, the stage name, the count and the total value.
  - **Cards** are white, 12 px radius, with the deal name, organization, a 40 px probability ring (Cerulean arc, percentage in mono), the value in mono, the close date (a Raspberry chip when late) and the contact's initials in a small circle. Closed cards are compact and semi-transparent.
  - **Dragging:** the dragged card lifts with a stronger shadow and a slight tilt. The drop spot is a placeholder the height of the card, with a dashed Cerulean outline on a light Cerulean tint and the text "Drop here", shown only during a drag.
  - Each open column ends with an "Add deal" button on a light tint.
- **Dialogs.** Centered white panel, 520 px wide, title, fields in one column, Cancel and a primary button bottom right. Delete dialogs use a Raspberry button labelled "Delete".

### 7.4 Tone

Short labels in plain business English: "Add deal", "Log activity", "Mark done". No exclamation marks. Money always shows its currency: `$12,500` in tables, `$1.2M` allowed on KPI cards and chart axes. Empty states say what is missing and offer the action, for example "No deals yet" with "Add deal".

## 8. Testing

- **Backend (pytest):** stage rules C1 to C4 through PATCH and move, probability reset and manual override, positions after move and reorder, delete impacts and SET NULL behavior, validation errors, dashboard figures against a small known dataset, seed counts and distribution.
- **Frontend (Vitest):** money and date formatting, late and overdue logic, Zod schemas, expected-revenue sums, DataTable search and sort.
- **End-to-end (Playwright):** one spec per success criterion in the intent: start and land on the dashboard; create, search, sort, edit, delete in each table with refresh checks; contact status filter; drag across and within columns with totals and refresh checks; close dialog and customer promotion; log activity and follow-up, mark done; dashboard reacts to a won deal; validation messages; keyboard use of forms; empty states (against an empty database); no console errors on any page.
- **Manual pass:** before calling the MVP done, a person uses every section and action in Chrome, checks each screen by eye and confirms a clean console, as success criterion 12 requires.
