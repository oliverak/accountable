# Spec: Accountable

This is the description of Accountable as it stands today: what it is for, how it behaves and how it looks. It is the authority on the product. The stack is in `docs/TECH_STACK.md` and the look follows the brand guidelines in `.claude/skills/brand`.

A change that alters what the product does or how it looks edits this file on its own branch, so that once the change merges this file still describes the whole product. Each change's reasons and build steps live in its own folder, `docs/changes/<branch name>/`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

It has five sections (Dashboard, Organizations, Contacts, Deals, Pipeline) and four kinds of record:

- **Organization**: a company we do business with. Name, website, industry and notes. Has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, organization (optional, for example for a freelancer or an early lead) and a status: lead, qualified or customer. A lead is a contact with the lead status; there is no separate list of leads.
- **Deal**: a potential sale. Name, organization, main contact (optional), stage (New, Qualified, Proposal, Negotiation, Won or Lost), value in US dollars, probability of close, expected or actual close date and, once closed, an optional reason it was won or lost.
- **Activity**: something that happened, or needs to happen, with a contact or deal: a note, call or email with a description and a time, and optionally a follow-up date and whether it's done. Stage changes are logged as activities by the system.

## Users and systems

- One salesperson, using Accountable on their own computer every day.
- No other systems are involved.

## Constraints

- It runs locally with one documented command on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.
- Light mode by default, with a dark mode the user can switch to; designed for laptop and desktop screens.

## Not in the product

Sign-in, user accounts or several users; following the device's own light or dark setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; making Accountable available beyond the computer it runs on.

## Design decisions

These settle points the requirements below rely on.

1. **Deals whose organization is deleted.** The organization is required when a deal is created, yet deleting an organization leaves its deals without one. When such a deal is next edited, the form asks for an organization. Orphaned deals show "No organization" in muted text.
2. **Six stages, five brand colors.** The four open stages use Sea Green, Marigold, Coral and Cerulean, in that order. Won uses a muted Sea Green tint, Lost a muted Raspberry tint, which also makes the closed columns look muted.
3. **Fonts offline.** The brand fonts are bundled with the `@fontsource` packages so nothing is fetched at runtime.
4. **A contact's timeline** shows activities logged on the contact, plus activities and stage changes on deals where they are the main contact, each labelled with the deal name.
5. **Stage-change entries are system activities** of a fourth type, `stage_change`, created only by the system. They show in timelines and recent activity but cannot be edited or deleted, and they are not in the type picker.
6. **Unlinked activities keep a label.** Each activity stores a snapshot of the name of the record it was logged on, shown as "Acme renewal (deleted)" once the link is gone.
7. **Funnel.** For each stage from New to Won, the funnel shows the total value of deals currently at that stage or any later stage, Lost excluded. This needs no stage history and always narrows from left to right.
8. **Revenue won by month** uses the deal's close date. A Won deal whose close date is edited into the future counts in that future month, outside the 12-month chart.
9. **Closing from the edit form.** In the edit form, choosing Won or Lost reveals a "Reason" field inline instead of a second dialog, and the close date is set to today unless the user changed it in the same edit.
10. **Sample data dates** are generated relative to the day the seed runs, from a fixed random seed, so the data always looks current and is reproducible.
11. **Manual probability and reordering.** Moving a card within its own column is not a stage change, so a hand-set probability is kept. Only a change of stage resets it.
12. **Won with no main contact** changes no contact. Reopening a Won deal does not demote its contact.
13. **Brand contrast.** Sea Green and Marigold text on light backgrounds fails contrast, so darkened text variants are defined as tokens (below) and the bright colors are used only for fills, chart marks and badges with Midnight text. In dark mode the same text tokens take lightened values. Body text and labels meet WCAG AA (4.5:1) in both modes; chart marks, focus rings and large figures meet 3:1.
14. **Marigold and Coral look alike.** Qualified (Marigold) and Proposal (Coral) sit next to each other and are hard to tell apart, so a stage color never appears without its stage name beside it, in charts, legends, column headers and the stage strip.
15. **Icon-only navigation.** Each rail icon shows its name in a tooltip on hover and on keyboard focus, has an `aria-label`, and the current page's name is always the page title.
16. **Closed columns without an outline.** The brand rules out outlines on panels, so closed columns use a lighter tint of the page background and reduced-opacity cards instead.
17. **Chosen design.** Three mockups of the Dashboard and Pipeline are in `docs/mockups/`, with screenshots in `docs/mockups/screenshots/`. Mockup C, `docs/mockups/c-bento.html`, is the design Accountable follows; section 7 describes it, and where this file and the mockup differ, this file wins. Mockups A and B are kept for reference only.
18. **No stretched empty space in dashboard tiles.** Every tile either fills its height with useful content (for example the per-stage breakdown under Open pipeline) or the grid is arranged so tiles are not stretched.
19. **The drop placeholder reads as a drop spot.** It appears only while a card is being dragged, uses a dashed Cerulean outline on a light Cerulean tint, has the same height as the dragged card, and shows the text "Drop here". Mockup C's faded "ghost" card is not used.
20. **Mode toggle.** A 48 px icon button at the bottom of the icon rail switches between light and dark mode. It shows a moon in light mode and a sun in dark mode. Like the nav icons, it has a tooltip on hover and keyboard focus and an `aria-label` ("Switch to dark mode" or "Switch to light mode"). Being in the rail puts it on every page.
21. **The mode is kept in the browser.** The choice is saved in the browser's localStorage, not in the database, so it needs no API and `npm run seed` does not reset it. The saved mode is applied before the first paint, so a dark page never flashes light on load. Light mode is used when nothing is saved.
22. **Dark palette.** Dark mode follows the brand's dark surfaces: a `#04232E` page background, black panels and cards, and Sea Mist ink. Lightened text variants replace the darkened ones (design decision 13). Brand fills (stage colors, buttons, badges, chart series) keep the same colors in both modes.
23. **Revenue won tile in dark mode.** It stays Midnight `#073B4C`, a little lighter than the black panels around it, so it is still the one hero tile on the dashboard.
24. **Colors only from tokens.** Every color in the UI, charts included, comes from a token in `theme/tokens.css`. Dark mode only changes token values; components carry no mode-specific colors.

## 1. Scope

The five sections (Dashboard, Organizations, Contacts, Deals, Pipeline), the four record types, the rules, sample data, the three npm commands (`dev`, `seed`, `test`), light and dark modes on laptop and desktop screens. Everything under "Not in the product" is out of scope.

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
- **R2** Contact page: details, status, organization link, edit and delete, deals where they are main contact, and their timeline (see design decision 4).
- **R3** Deal page: details including stage, probability, expected revenue, close date, reason (when closed), links to organization and main contact, edit and delete, and its timeline. A late deal shows a "Late" badge in the header.
- **R4** Contact and deal pages have a "Log activity" form: type (note, call, email), description, date and time (defaults to now), optional follow-up date.
- **R5** Timelines are newest first. Each entry shows an icon for its type, the description, when it happened, and its follow-up date and done state if it has one. Note, call and email entries can be edited and deleted from the timeline.

### 2.3 Pipeline

- **P1** Six columns in stage order. The four open columns share the width equally; Won and Lost are narrower (about 170 px) and visually muted (lighter tint, reduced-opacity cards).
- **P2** Open-stage cards show deal name, organization, a probability ring, value, close date and the main contact's initials (full name on hover). A late deal's close date shows as a Raspberry chip. Closed-stage cards are compact: name, organization, value and close date.
- **P3** Dragging a card to another column changes its stage. Dragging within a column or to a specific spot in another column sets its position. The card stays exactly where it was dropped, including after a refresh.
- **P4** Above the board, a stage strip shows one segment per open stage (name, count, value, expected revenue) and a Midnight total segment (open value and expected revenue). Each column header shows its deal count and total value. All update immediately on drop (optimistic update, rolled back with a toast if the save fails).
- **P5** Each column has an "Add deal" button that opens the deal form with that stage set.
- **P6** Dropping on Won or Lost opens the close dialog (rule C1) once the move is saved; if the move fails, the card returns and no dialog opens. Cancelling the dialog keeps the move and skips the reason. Keyboard dragging is supported (dnd-kit keyboard sensor).

### 2.4 Dashboard

- **D1** Headline figures: Revenue won, Deals won and Win rate (last 12 months, each with a comparison to the previous 12 months, or "No earlier data to compare" when there is none) in the revenue tile; Open pipeline value (with deal count, late count and a per-stage breakdown) and Expected revenue (open deals) in their own tiles.
- **D2** Line chart: revenue won per month, last 12 months including the current month.
- **D3** Bar chart: deals won and deals lost per month, same 12 months.
- **D4** Pipeline visual: a tapered funnel of value by stage (design decision 7), labelled under each stage with its value and its percentage of the previous stage; plus a segmented bar of open value per open stage in the Open pipeline tile.
- **D5** Follow-ups: open follow-ups, overdue first ("7d overdue" in Raspberry), then due today and upcoming, each with its type, its contact or deal, and a "Done" button that marks it done.
- **D6** Recent activity: the 10 most recent activities of any type, including stage changes and unlinked entries.
- **D7** Every figure is computed from current data on each load. With no data, each card shows an empty state instead of a blank chart.

### 2.5 Rules

- **C1 Closing.** When a deal's stage changes to Won or Lost, by drag or by edit: the user is asked for an optional reason, `closed_reason` is saved, `close_date` is set to today, probability becomes 100 or 0. A closed deal's probability stays 100 or 0: the edit form shows it read-only. If Won and the deal has a main contact, that contact's status becomes customer; the same happens when a deal is created at Won or a Won deal's main contact is changed.
- **C2 Reopening.** When a Won or Lost deal moves to an open stage: `closed_reason` is cleared, probability takes the new stage's default, the contact's status is unchanged, `close_date` is unchanged.
- **C3 Probability.** Stage defaults: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. A new deal takes its stage's default unless one is entered. A hand-set probability is kept until the stage changes. Clearing the probability in the edit form returns it to the stage default.
- **C4 Stage log.** Every stage change creates a `stage_change` activity on the deal: "Moved from Proposal to Negotiation".
- **C5 Late.** A deal is late when its stage is open and `close_date` is before today.
- **C6 Expected revenue** = value x probability / 100, summed over open deals only.
- **C7 Deletes.** Organization: its contacts and deals have `organization_id` set to null. Contact: deals have `main_contact_id` set to null; activities have `contact_id` set to null. Deal: activities have `deal_id` set to null. All inside one transaction.

### 2.6 Validation

- **V1** Required: organization name; contact name; deal name, organization (design decision 1), stage, value; activity type, description, occurred at, and a contact or deal. When there are no organizations, the deal form says one is needed first.
- **V2** Email must be a valid address; website must be a valid http(s) URL (a bare domain like `acme.com` is accepted and saved with `https://`). Value is a non-negative number with at most 2 decimals; probability is an integer 0 to 100.
- **V3** Errors appear under the field on blur and on submit. The backend validates the same rules and returns 422 with field-level messages, which the form maps onto its fields. No unhandled error ever shows a blank screen: a top-level error boundary shows a "Something went wrong" panel with a reload button.

### 2.7 Quality

- **Q1** Every page and action responds in well under a second with the sample data.
- **Q2** Forms and dialogs: Tab moves between fields, Enter submits, Esc cancels. Focus goes to the first field on open and returns to the trigger on close.
- **Q3** No console errors or warnings in normal use.
- **Q4** Every table and the dashboard look intentional with no data: a clear empty state and a way to add the first record (T6, D7).
- **Q5** Every screen is usable down to 1024 px wide without the page scrolling sideways; the pipeline board scrolls on its own when narrow.

### 2.8 Light and dark mode

- **M1** The rail's mode toggle switches every section between light and dark mode at once, with no reload (design decision 20).
- **M2** The choice is remembered after a refresh and a restart (design decision 21). The app opens in light mode until the user picks dark.
- **M3** Everything follows the mode: pages, tiles, tables, the pipeline board and cards, charts and their tooltips, dialogs, toasts, the error panel and empty states.
- **M4** Light mode looks exactly as it did before dark mode was added, apart from the toggle.

## 3. Data model

SQLite, defined with SQLAlchemy Core `Table` objects. Foreign keys enabled (`PRAGMA foreign_keys=ON`) with `ON DELETE SET NULL`. Timestamps are UTC ISO strings; dates are `YYYY-MM-DD`. Money is stored as integer cents.

**organizations**: `id` PK, `name` text not null, `website` text, `industry` text, `notes` text, `created_at`, `updated_at`.

**contacts**: `id` PK, `name` text not null, `email`, `phone`, `job_title`, `organization_id` FK null, `status` text not null (`lead` | `qualified` | `customer`, default `lead`), `created_at`, `updated_at`.

**deals**: `id` PK, `name` text not null, `organization_id` FK null, `main_contact_id` FK null, `stage` text not null (`new` | `qualified` | `proposal` | `negotiation` | `won` | `lost`), `value_cents` int not null, `probability` int not null, `close_date` date null, `closed_reason` text null, `position` int not null (order within stage, 0-based), `created_at`, `updated_at`.

**activities**: `id` PK, `type` text not null (`note` | `call` | `email` | `stage_change`), `description` text not null, `occurred_at` datetime not null, `contact_id` FK null, `deal_id` FK null, `subject_label` text not null (snapshot of the contact or deal name, design decision 6), `follow_up_date` date null, `follow_up_done` bool default false, `created_at`, `updated_at`.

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
      main.py           FastAPI app, routers, serves /api, creates and seeds a new database
      config.py         ACCOUNTABLE_DB and ACCOUNTABLE_TODAY settings
      db.py             engine, metadata, tables, connection per request
      errors.py         field-level 422 error format
      schemas.py        Pydantic models
      services/         stages.py (stage rules), records.py, money.py, dashboard.py, deletes.py
      routers/          organizations, contacts, deals, activities, pipeline, dashboard
      seed.py           sample data generator, `uv run python -m accountable.seed [--empty]`
    tests/              pytest
  frontend/
    src/
      api/              typed fetch client and TanStack Query hooks
      components/       DataTable, FormDialog, ConfirmDelete, Timeline, StageBadge, Money, EmptyState, layout
      features/         dashboard, organizations, contacts, deals, pipeline (list pages, record pages, dialogs)
      lib/              formatting, dates, deal rules, Zod schemas
      theme/            tokens.css (light and dark values), global.css, fonts, mode (read, apply and save the mode)
    tests via Vitest
  e2e/                  Playwright Test specs and config
  data/                 accountable.db (git-ignored)
```

- **Commands.** `npm run dev` runs uvicorn on port 8000 and Vite on 5173 together via `concurrently`; Vite proxies `/api` to the backend. `npm run seed` drops and recreates the database with sample data (`npm run seed -- --empty` leaves the tables empty). `npm test` runs pytest, Vitest, then Playwright. The backend creates and seeds the database on startup if the file does not exist.
- **Test isolation.** The database path comes from `ACCOUNTABLE_DB` (default `data/accountable.db`); `ACCOUNTABLE_TODAY` fixes "today" for tests. pytest uses a temporary file per test; Playwright starts the app with `ACCOUNTABLE_DB=data/test.db`, reseeded before the run, on ports 8001 and 5174.
- **Libraries.**
  - Backend: FastAPI, Uvicorn, SQLAlchemy (Core), Pydantic, pytest, httpx.
  - Frontend: React, React Router, TanStack Query (server state, optimistic pipeline moves), TanStack Table (tables), Recharts (charts), dnd-kit (pipeline drag and drop, including keyboard), React Hook Form with Zod (forms and validation), Radix UI primitives (dialog, dropdown, checkbox, toast), date-fns, lucide-react (icons), `@fontsource` packages for the three brand fonts.
  - Root: concurrently, @playwright/test using the installed Chrome (`channel: "chrome"`).

## 6. Sample data

Generated by `seed.py` with a fixed random seed, dates relative to today (design decision 10).

- 15 organizations across at least 6 industries (software, manufacturing, healthcare, retail, logistics, finance, education), realistic names, websites and short notes.
- 40 contacts: about 15 leads, 10 qualified, 15 customers; 3 or 4 without an organization.
- 40 deals: about 12 won and 6 lost with close dates spread over the past 12 months (with reasons on most), 22 open across the four open stages with close dates over the next 3 months, of which 4 are already past their close date (late). Values from $2,000 to $120,000. Every Won deal's main contact is a customer.
- About 120 activities: a mix of notes, calls and emails over the past 12 months, stage-change entries matching each deal's history, and about 10 open follow-ups (4 overdue, 2 due today, 4 upcoming) plus some done.

## 7. Design

The brand guidelines take priority over general design guidance. Light mode by default, with a dark mode (section 2.8). Laid out for screens 1280 px and wider, usable down to 1024 px.

### 7.1 Tokens

All colors live in `theme/tokens.css` (design decision 24). The light values sit on `:root`. The dark values override the same token names under `[data-mode="dark"]` on the root element. `frontend/src/theme/tokens.test.ts` checks the contrast of every text pairing in both modes. Dark mode meets the rule in design decision 13 throughout. In light mode, `--ink-muted`, `--chart-axis` and `--cerulean-text`, and `--sea-green-text` and `--marigold-text` on the page background or `--tint`, reach 3:1 to 4.5:1. That gap predates dark mode and is left for a change of its own, since dark mode must not change light mode (M4).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F0F4F5` | `#04232E` | page background |
| `--panel` | `#FFFFFF` | `#000000` | panels, cards, tables, dialogs |
| `--ink` | `#073B4C` Midnight | `#CDD8DB` Sea Mist | body text, headings |
| `--ink-muted` | Midnight at 65% | Sea Mist at 70% | secondary text, table headings, closed column headers |
| `--ink-faint` | Midnight at 40% | Sea Mist at 40% | placeholders and decoration only, never text that must be read |
| `--ink-closed` | Midnight at 75% | Sea Mist at 80% | text on closed pipeline cards |
| `--midnight` | `#073B4C` | `#073B4C` | the rail mark, rail tooltips, the stage strip total, and text on Sea Green, Marigold and Coral fills |
| `--mist` | `#CDD8DB` | `#CDD8DB` | text on the Midnight revenue tile, upcoming dot |
| `--on-fill` | `#FFFFFF` | `#FFFFFF` | white text on Cerulean, Raspberry, Midnight and tooltips |
| `--sea-green` | `#06D6A0` | `#06D6A0` | primary buttons (Midnight text), fills, chart series 1 |
| `--sea-green-text` | `#04866A` | `#5EE6BF` | links and Sea Green text |
| `--marigold` | `#FFC145` | `#FFC145` | fills, chart series 2 |
| `--marigold-text` | `#9A6A00` | `#FFD47F` | Marigold text |
| `--coral` | `#F78C6B` | `#F78C6B` | fills, chart series 3 |
| `--cerulean` | `#118AB2` | `#118AB2` | information, focus rings, probability arc, chart series 4 (white text) |
| `--cerulean-text` | `#118AB2` | `#4FB3D9` | Cerulean text, such as "Drop here" |
| `--cerulean-tint` | Cerulean at 8% | Cerulean at 16% | drop placeholder fill |
| `--raspberry` | `#EF476F` | `#EF476F` | late, overdue, destructive actions (white text) |
| `--raspberry-text` | `#C8284E` | `#F47C98` | Raspberry text, such as "7d overdue" |
| `--danger-tint` | Raspberry at 8% | Raspberry at 16% | form error background |
| `--won-tint` | `#9EE9D2` | `#1E5446` | Won stage color (Midnight text in light, Sea Mist in dark) |
| `--lost-tint` | `#F6A9BB` | `#5A2534` | Lost stage color (Midnight text in light, Sea Mist in dark) |
| `--tint` | `#F6F9F9` | `#0B2730` | row hover, follow-up rows, inputs |
| `--column` | `#E6EDEF` | `#021A22` | open pipeline columns (darker than the page) |
| `--column-closed` | `#EAF0F1` | `#082E3B` | closed pipeline columns (lighter than the open ones) |
| `--card-closed` | white at 60% | black at 55% | semi-transparent closed cards |
| `--add-card` | white at 55% | black at 35% | "Add deal" buttons at the foot of open columns |
| `--track` | `#EEF3F4` | `#12323D` | unfilled part of the probability ring and the dashboard meters, initials circles |
| `--hero` | `#073B4C` | `#073B4C` | the revenue tile, Midnight in both modes (design decision 23) |
| `--hero-label`, `--hero-muted` | Sea Mist at 75% and 70% | same | figure labels, subtitle, comparisons and axis labels on the revenue tile |
| `--hero-accent` | `#6FEBC6` | `#6FEBC6` | the light Sea Green comparison on the revenue tile |
| `--hero-grid`, `--hero-cursor` | Sea Mist at 12% and 35% | same | revenue chart gridlines and hover line |
| `--chart-axis` | Midnight at 60% | Sea Mist at 70% | chart axis labels on white tiles |
| `--chart-grid` | Midnight at 8% | Sea Mist at 12% | chart gridlines |
| `--chart-hover` | Midnight at 4% | Sea Mist at 6% | the bar chart's hover band |
| `--tooltip` | `#04232E`, white text | `#073B4C`, white text | chart tooltips |
| `--toast` | `#073B4C`, white text | `#000000`, white text | toasts (error toasts are Raspberry) |
| `--overlay` | `rgba(4,35,46,.35)` | `rgba(4,35,46,.85)` | dialog backdrop; in dark mode it turns the page behind into one page-colored field, so the black dialog stands out |
| `--hairline`, `--hairline-faint` | Midnight at 12% and 8% | Sea Mist at 16% and 10% | the inset ring on inputs and badges |
| `--shadow` | `0 1px 2px rgba(7,59,76,.06), 0 4px 16px rgba(7,59,76,.06)` | `0 1px 2px rgba(0,0,0,.4), 0 4px 16px rgba(0,0,0,.35)` | panels lift with shadow, never an outline |
| `--shadow-card`, `--shadow-lift`, `--shadow-dialog`, `--shadow-toast`, `--shadow-tooltip` | Midnight-based | black-based | pipeline cards, the dragged card, dialogs, toasts, chart tooltips |
| `--radius` | 16px tiles and columns, 12px cards and rail items, 10px controls, 999px badges | same | |

Fonts: Instrument Sans for all UI text; JetBrains Mono for money, percentages, counts, dates in tables and IDs (with tabular figures so columns align); Instrument Serif italic only for the short note beside each page title and for empty-state headlines.

Stage colors: New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, Won muted Sea Green tint, Lost muted Raspberry tint (design decision 2). Contact status: Lead Marigold, Qualified Cerulean, Customer Sea Green.

### 7.2 Layout

The layout follows Mockup C (`docs/mockups/c-bento.html`).

- **Icon rail.** A 76 px rail on the page background, no panel behind it. At the top, the Accountable mark (Midnight rounded square with a Sea Green "A"). Below, one 48 px icon button per section. The active item is a panel-colored rounded tile with a soft shadow and a small Sea Green dot. Each icon has a tooltip and an `aria-label` (design decision 15). The mode toggle sits at the bottom of the rail, styled like the nav icons (design decision 20). The rail is one screen tall, so the toggle shows without scrolling.
- **Header row.** Page title at 26 px semibold, followed by a short Instrument Serif italic note (today's date on the dashboard, the open deal count on the pipeline). Search and the page's actions sit at the right; the primary action is a Sea Green button.
- **Tiles.** Panel-colored tiles (white in light mode, black in dark mode) with 16 px radius and the soft shadow, no outline. A 12-column grid with 14 px gaps. Tiles never show stretched empty space (see the mockup review decisions).
- One dark tile per screen at most: the dashboard's revenue tile uses a Midnight background with Sea Mist and white text, in both modes (design decision 23).
- No single-edge borders or stripes on panels, cards or list items, and no rule across the top of the page. State is shown with a small colored dot or a chip instead. Tables separate rows with whitespace and a very light row hover.
- Gradients used sparingly: only the soft fill under the revenue line chart.

### 7.3 Screens

- **Dashboard.** A bento grid, top to bottom:
  - Row 1: the **Revenue won** tile (8 columns, Midnight): Revenue won, Deals won and Win rate as large mono figures with their comparison in light Sea Green, then the revenue line chart in Sea Green with a soft fill and the highest month labelled. Beside it (4 columns), two stacked white tiles: **Open pipeline** (value, deal count, late count in Raspberry, a segmented stage bar and a two-column stage legend with values) and **Expected revenue** (value, a Marigold bar showing its share of open value, and a short list of the open deals closing soonest so the tile has no empty space).
  - Row 2: **Sales funnel** (7 columns): a tapered funnel with one band per stage, New to Won, and under it each stage's name, value and percentage of the previous stage. **Deals closed** (5 columns): grouped bars of won (Sea Green) and lost (Raspberry) per month with a legend.
  - Row 3: **Follow-ups** (6 columns): rows on the `--tint` color, each with a status dot (Raspberry overdue, Marigold today, Sea Mist upcoming), the text, type and linked record, the due state, and a "Done" button. **Recent activity** (6 columns): each entry has a type icon on a small colored square (Cerulean stage change, Sea Green call, Marigold email, Coral note), the record name in bold, the text, and the time in mono.
  - Charts use light gridlines, muted mono axis labels, and a hover tooltip with month and value in currency.
- **Tables.** Toolbar with search (and status filter on Contacts), the table on a panel, row actions shown on hover and always reachable by keyboard.
- **Record pages.** Header panel with name, badges and actions; a details panel on the left; linked records and the timeline on the right.
- **Pipeline.**
  - **Stage strip** across the top, one rounded panel split into segments: New, Qualified, Proposal and Negotiation in their stage colors (each with "Stage · count", value and "Exp." expected revenue), then a Midnight segment with open value and expected revenue. Segments are flat blocks, not chevrons.
  - **Board** filling the width: four equal open columns and two narrow closed columns. Columns are rounded tinted areas (open: a darker tint of the page background; closed: a lighter tint). Column headers show a stage-colored dot, the stage name, the count and the total value.
  - **Cards** use the panel color, 12 px radius, with the deal name, organization, a 40 px probability ring (Cerulean arc, percentage in mono), the value in mono, the close date (a Raspberry chip when late) and the contact's initials in a small circle. Closed cards are compact and semi-transparent.
  - **Dragging:** the dragged card lifts with a stronger shadow and a slight tilt. The drop spot is a placeholder the height of the card, with a dashed Cerulean outline on a light Cerulean tint and the text "Drop here", shown only during a drag.
  - Each open column ends with an "Add deal" button on the `--add-card` color.
- **Dialogs.** Centered panel, 520 px wide, title, fields in one column, Cancel and a primary button bottom right. Delete dialogs use a Raspberry button labelled "Delete".

### 7.4 Tone

Short labels in plain business English: "Add deal", "Log activity", "Mark done". No exclamation marks. Money always shows its currency: `$12,500` in tables, `$1.2M` allowed on KPI cards and chart axes. Empty states say what is missing and offer the action, for example "No deals yet" with "Add deal".

## 8. Testing

- **Backend (pytest):** stage rules C1 to C4 through PATCH and move, probability reset and manual override, positions after move and reorder, delete impacts and SET NULL behavior, validation errors, dashboard figures against a small known dataset, seed counts and distribution.
- **Frontend (Vitest):** money and date formatting, late and overdue logic, Zod schemas, expected-revenue sums, DataTable search and sort, reading and saving the mode, the rail toggle, text contrast of the tokens in both modes, and no color outside `tokens.css`.
- **End-to-end (Playwright):** one spec per area: start and land on the dashboard; switch to dark mode, check it holds across sections and after a reload, and switch back (M1, M2); create, search, sort, edit, delete in each table with refresh checks; contact status filter; drag across and within columns with totals and refresh checks; close dialog and customer promotion; log activity and follow-up, mark done; dashboard reacts to a won deal; validation messages; keyboard use of forms; empty states (against an empty database); no console errors on any page.
- **Manual pass:** before a change is called done, a person uses what it touches in Chrome, the way a salesperson would, checks each screen by eye in both light and dark mode and confirms a clean console. Passing tests is necessary, but it isn't enough.
