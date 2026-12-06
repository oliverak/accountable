# Plan: dark mode

How to build what `docs/changes/dark-mode/intent.md` asks for. `docs/spec.md` already describes the result (design decisions 20 to 24, section 2.8 M1 to M4, the light and dark token table in 7.1); requirement IDs below refer to it. Frontend only: no backend, API or database change, and no new dependency (the icons come from `lucide-react`, the tooltip from `@radix-ui/react-tooltip`, both already installed).

## Progress

| Phase | Status | Commit | Notes |
|---|---|---|---|
| 1. Every color from a token (light only) | Waiting for review | not committed | 44 literals moved into tokens; 14 light screenshots identical to the baseline |
| 2. Mode switch and toggle | Waiting for review | not committed | `mode.ts`, pre-paint script, rail toggle, dark values |
| 3. Dark values on every screen | Waiting for review | not committed | Contrast tests in both modes; every screen checked in dark; dialog overlay retuned |
| 4. End-to-end proof, screenshots, docs | Waiting for review | not committed | `e2e/dark-mode.spec.ts` (7 tests); `npm run check` passes: pytest 144, Vitest 252, Playwright 76 |

Status is one of: Not started, In progress, Waiting for review, Done.

On 2026-12-06 the user asked for all four phases in one go, without stopping between them, and to leave the commits to them.

### Differences from the plan

- **Token names.** `--ring-track` became `--track`, because it also colors the dashboard meters and the initials circles. `--midnight` was added for the Midnight fills that are not the hero tile (rail mark, rail tooltip, stage strip total) and for text on Sea Green, Marigold and Coral fills, since `--ink` turns Sea Mist in dark mode. Also added: `--ink-closed`, `--card-closed`, `--add-card`, `--toast`, `--hero-label`, `--hero-muted`, `--hero-grid`, `--hero-cursor`, `--chart-axis` and `--chart-hover`, each holding an exact light value from before, so light mode is unchanged. Spec 7.1 lists them all.
- **Dialog overlay in dark mode** is `rgba(4,35,46,.85)` instead of the spec's `rgba(0,0,0,.6)`. With the black overlay, the black dialog merged into the black panels behind it.
- **Toasts** are Midnight in light mode, as before; spec 7.1 had said `--panel`. In dark mode they are black.
- **The rail is not sticky.** A sticky rail changed text antialiasing in the revenue chart's peak label in light mode (M4). The rail is one screen tall instead, so the toggle shows at the bottom of the first screen.
- **Vitest reads the theme CSS.** Vitest hands CSS over as empty text, so `vitest.config.ts` now processes `src/theme/*.css` (the color and contrast tests need it); the test checks the CSS is not empty.
- **Known light-mode contrast gaps.** In light mode, `--ink-muted`, `--chart-axis`, `--cerulean-text`, and `--sea-green-text` and `--marigold-text` on the page background or `--tint`, measure 3.1 to 4.5:1. This predates dark mode, and M4 forbids changing light mode here, so `tokens.test.ts` lists these pairs and holds them at 3:1. A test checks that each listed pair really is below 4.5:1, so the list shrinks when one is fixed. Dark mode passes 4.5:1 on every pair. This deserves a change of its own.
- **Screenshot comparison** used a Playwright setup in the session's scratch folder, with the toggle hidden. It is not part of the suite, as planned.

### Working agreement

- Work one phase at a time. Set its status to In progress when starting.
- At the end of a phase: run `npm run check:quick` (and the full `npm run check` in phase 4), commit, set the status to Waiting for review, fill in the commit hash and a one-line note, and add a line to `docs/STATUS.md`.
- Then **stop**. Report what was built, test results, anything that differs from the plan, and what the next phase contains. Wait for an explicit "continue".
- Feedback that changes the plan is written into this file before work resumes.

## 1. Files that change

### Frontend

| File | Change |
|---|---|
| `frontend/index.html` | A small inline script in `<head>` reads the saved mode from localStorage and sets `data-mode="dark"` on `<html>` before anything paints (decision 21). It does nothing when nothing is saved or localStorage is unavailable. |
| `frontend/src/theme/tokens.css` | Gains every color still written as a literal elsewhere (see below) and a `[data-mode="dark"]` block that overrides the same token names with the dark values from spec 7.1. Light values stay exactly as they are. The two separate `:root` blocks are merged into one. |
| `frontend/src/theme/mode.ts` (new) | `Mode` type, the storage key, `readMode()`, `applyMode()`, `saveMode()` and a `useMode()` hook returning the current mode and a `toggleMode()`. The one place that knows about localStorage and the `data-mode` attribute. |
| `frontend/src/theme/global.css` | Every literal color (about 30: `#fff`, `#eef3f4`, `#6febc6`, `#04232e` and the `rgba(...)` shadows, overlays, closed-card and danger tints) replaced by a token. New rule for the toggle at the bottom of the rail (`margin-top: auto`), reusing the `.rail-item` look. |
| `frontend/src/components/layout/IconRail.tsx` | Adds the mode toggle: a 48 px `<button>` with Moon or Sun, an `aria-label` of "Switch to dark mode" or "Switch to light mode", and the same Radix tooltip as the nav icons (decision 20). |
| `frontend/src/components/ProbabilityRing.tsx` | Track stroke `#EEF3F4` becomes `var(--ring-track)`. |
| `frontend/src/features/dashboard/RevenueTile.tsx` | Axis, grid, cursor, line, gradient stops, active dot and peak label colors become token references. The tile's background moves from `--ink` to a new `--hero` token, Midnight in both modes (decision 23). |
| `frontend/src/features/dashboard/DealsClosedTile.tsx` | Axis, grid, hover band and the Won and Lost series colors become token references (`--ink-muted`, `--chart-grid`, `--sea-green`, `--raspberry`). |
| `frontend/src/lib/activities.ts` | The `#fff` icon color becomes `var(--on-fill)`. |

New tokens beyond the spec 7.1 table, needed so that no literal is left in the code (decision 24). Their light values are today's literals, so light mode does not change:

| Token | Light | Dark | Replaces |
|---|---|---|---|
| `--hero` | `#073B4C` | `#073B4C` | revenue tile background (today `--ink`, which becomes Sea Mist in dark) |
| `--on-fill` | `#FFFFFF` | `#FFFFFF` | white text on Cerulean, Raspberry, tooltips, the revenue tile |
| `--hero-accent` | `#6FEBC6` | `#6FEBC6` | the light Sea Green comparison text on the revenue tile |
| `--hero-muted` | Sea Mist at 70% | same | revenue tile labels and axis |
| `--hero-grid` | Sea Mist at 12% | same | revenue chart gridlines |
| `--card-closed` | white at 60% / 55% | black at 60% / 55% | semi-transparent closed cards and their header |
| `--danger-tint` | Raspberry at 8% | Raspberry at 16% | form error background |
| `--hairline` | Midnight at 12% / 8% | Sea Mist at 16% / 10% | the inset rings on inputs and initials |
| `--shadow-lift` | `0 18px 38px rgba(7,59,76,.24)` and the dialog and toast shadows | black-based equivalents | dragged card, dialogs, toasts |
| `--ring-track`, `--chart-grid`, `--tooltip`, `--overlay`, `--cerulean-text` | as in spec 7.1 | as in spec 7.1 | already in the spec table, not yet in `tokens.css` |

### Tests

| File | Change |
|---|---|
| `frontend/src/theme/mode.test.ts` (new) | Unit tests for `mode.ts` (see Proof). |
| `frontend/src/theme/tokens.test.ts` (new) | Parses `tokens.css` and checks contrast in both modes, and that no color literal appears outside `tokens.css` (see Proof). |
| `frontend/src/components/layout/IconRail.test.tsx` (new) | The toggle's label, icon, tooltip and click behaviour. |
| `frontend/src/test/setup.ts` | Clears localStorage and the `data-mode` attribute after each test so tests stay independent. |
| `e2e/dark-mode.spec.ts` (new) | End-to-end proof of M1 to M4 (see Proof). |

### Docs

| File | Change |
|---|---|
| `docs/spec.md` | Section 7.1 table gains the extra tokens above. Nothing else: the behaviour is already specified. |
| `docs/changes/dark-mode/*.png` (new) | Dashboard and pipeline, light and dark (success criterion 3). |
| `docs/STATUS.md` | One line per phase. |

## 2. Order of work

### Phase 1. Every color from a token, light mode only

The refactor that makes dark mode a matter of token values. Nothing should look different afterwards.

1. Before touching anything, capture full-page light-mode screenshots of every section, a record page, an open dialog and a toast with the Playwright MCP into the scratchpad. These are the baseline for "looks exactly as it does today" (M4).
2. Write `tokens.test.ts` with the no-literal check first; it fails and lists every literal.
3. Move each literal into `tokens.css` under the token names in section 1, with today's value, and replace it with `var(--token)`. Charts pass `var(--token)` strings to Recharts' `fill` and `stroke`.
4. Rerun the screenshots and compare with the baseline pixel by pixel. Any difference is a bug in this phase.
5. `npm run check:quick`.

### Phase 2. Mode switch and toggle

1. `mode.ts` with its unit tests.
2. The inline pre-paint script in `index.html`, using the same storage key (`accountable-mode`); a unit test reads `index.html` and checks the key matches `mode.ts`.
3. The toggle in `IconRail.tsx`, its CSS and `IconRail.test.tsx`.
4. The `[data-mode="dark"]` block in `tokens.css` with every dark value from spec 7.1 and section 1 above. Setting the attribute on `<html>` (not `#root`) means Radix portals (dialogs, tooltips, toasts) follow it too.
5. `npm run check:quick`. At this point dark mode works, but is not yet checked screen by screen.

### Phase 3. Dark values on every screen

1. Add the contrast checks to `tokens.test.ts`; adjust any dark value that fails, and record the change in spec 7.1.
2. In Chrome via the Playwright MCP, in dark mode, walk every screen in M3: dashboard (all six tiles, both chart tooltips, the revenue tile still the one hero tile), the three tables with row hover, the record pages and timelines, the pipeline (open and closed columns, cards, probability ring, late chip, a drag with the "Drop here" placeholder), every dialog including delete and close, a toast, the error panel, the empty states (against `npm run seed -- --empty`), and the 404 pages. Fix by changing token values only; a component that needs a mode-specific color means a token is missing.
3. Repeat the phase 1 screenshot comparison in light mode, so light mode is still unchanged.
4. `npm run check:quick`.

### Phase 4. End-to-end proof, screenshots, docs

1. `e2e/dark-mode.spec.ts`.
2. Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` in `docs/changes/dark-mode/` at 1440 px wide, against freshly seeded sample data.
3. Update spec 7.1 with the extra tokens, and `docs/STATUS.md`.
4. Full `npm run check`, then the manual pass from spec section 8 in both modes.

## 3. Risks

| Risk | What could go wrong | Mitigation |
|---|---|---|
| Light mode drifts | Moving 30-odd literals into tokens changes a shade or an alpha by accident, breaking M4. | Light token values are copied from today's literals; phase 1 and phase 3 each compare full-page screenshots against a baseline taken before any change. The e2e spec also checks key computed colors in light mode. |
| Flash of light on load | If the mode is applied from React, a dark user sees a light page first. | The inline script in `<head>` runs before the body is parsed. The e2e test blocks the app's JavaScript and still sees `data-mode="dark"`. |
| Two copies of the storage key | The inline script cannot import `mode.ts`, so the key is written twice. | A unit test checks both copies match. |
| `var()` in chart attributes | Recharts writes `fill` and `stroke` as SVG attributes; if a value were not resolved the chart would draw black. | Chrome resolves `var()` in SVG presentation attributes. Phase 1's screenshot comparison would show any failure at once; the fallback is to pass colors through `style` instead. |
| Revenue tile loses its hero look | It uses `--ink`, which becomes Sea Mist in dark mode, so it would turn pale. | A separate `--hero` token stays Midnight in both modes (decision 23); checked in phase 3. |
| Semi-transparent whites on black | Closed cards, column headers and the error tint use white or Midnight with alpha, which glow or vanish on dark panels. | Each becomes a token with its own dark value (section 1). |
| Contrast in dark mode | Muted text, stage tints or lightened brand text fall below 4.5:1 on black or `#04232E`. | The contrast unit test covers every text pairing in both modes; it fails the build. |
| Portals miss the mode | Radix renders dialogs, tooltips and toasts under `<body>`, outside `#root`. | The attribute goes on `<html>`; the e2e test checks a dialog's computed background in dark mode. |
| localStorage unavailable or holds junk | A blocked or edited value could throw or apply an unknown mode. | `readMode()` catches errors and treats anything but `"dark"` as light; unit tested. |
| Tests leak the mode | A Vitest test that switches to dark leaves the attribute or storage set for the next one; an e2e test that ends in dark affects later specs. | `setup.ts` resets both after each test; each Playwright test gets a fresh browser context, so localStorage does not carry over. |
| Console noise | A new warning (for example a button inside a Radix tooltip trigger) would fail every e2e spec through the fixture. | The fixture already catches it; fix the cause rather than relax the fixture. |

## 4. Proof

### Unit tests (Vitest)

`theme/mode.test.ts`
- `readMode()` returns `"light"` when nothing is saved, `"dark"` when `"dark"` is saved, `"light"` for any other value, and `"light"` when localStorage throws.
- `applyMode("dark")` sets `data-mode="dark"` on `<html>`; `applyMode("light")` removes it.
- `saveMode()` writes the key; a failing localStorage does not throw.
- `useMode()` starts from the saved mode, and `toggleMode()` flips it, applies it and saves it.
- The storage key in `index.html`'s inline script equals the one in `mode.ts`.

`theme/tokens.test.ts`
- No hex, `rgb()` or `rgba()` color, and no named color such as `white`, in any `.ts`, `.tsx` or `.css` file under `src/` except `tokens.css` (decision 24).
- Every token defined under `[data-mode="dark"]` is also defined on `:root`, so dark mode never introduces a name light mode lacks.
- Contrast, computed from the parsed token values (alpha colors composited over the surface they sit on), in both modes: `--ink` and `--ink-muted` on `--bg`, `--panel` and `--tint`; `--sea-green-text`, `--marigold-text`, `--cerulean-text` and `--raspberry-text` on `--panel`; the stage-tint text on `--won-tint` and `--lost-tint`; `--mist` and `--on-fill` on `--hero`; `--on-fill` on `--tooltip`. All at least 4.5:1. `--cerulean` focus ring and probability arc on `--panel` and `--column` at least 3:1 (decision 13).

`components/layout/IconRail.test.tsx`
- In light mode the toggle is a button named "Switch to dark mode" showing the moon; after a click it is named "Switch to light mode", shows the sun, `<html>` has `data-mode="dark"` and localStorage holds `"dark"`.
- Focusing the toggle with the keyboard shows the tooltip with the same text.
- The five nav links are unchanged and the toggle comes after them.

Coverage stays at or above 80% for lines, statements, functions and branches.

### End-to-end tests (Playwright), `e2e/dark-mode.spec.ts`

1. **Light by default (M2).** A fresh page opens with no `data-mode` on `<html>`, the toggle named "Switch to dark mode", and the body background `rgb(240, 244, 245)`.
2. **Toggle switches every section and is remembered (M1, M2, success criterion 2).** Click the toggle on the dashboard: the page background becomes `rgb(4, 35, 46)` with no reload (a marker set on `window` survives). Visit Organizations, Contacts, Deals, Pipeline and a record page through the rail: each is dark, with panels and cards `rgb(0, 0, 0)`. Reload: still dark. Open a new tab in the same context: dark. Toggle back, reload: light.
3. **No flash on load (decision 21).** With `"dark"` saved, block the app's JavaScript bundle and load the page: `<html>` already has `data-mode="dark"`.
4. **Seed does not reset the mode.** In dark mode, reseed the test database and reload: still dark.
5. **Dialogs, toasts, tooltips and charts follow (M3).** In dark mode: the "Add organization" dialog panel is black and the overlay is the dark overlay; saving it shows a toast on a black panel; hovering a revenue chart point shows the tooltip in the dark tooltip color; the revenue tile background is still `rgb(7, 59, 76)`.
6. **Keyboard.** Tab to the toggle: its tooltip appears; Enter switches the mode.
7. **Light mode unchanged (M4).** In light mode, the computed page, panel, ink, revenue tile, column and tooltip colors equal today's values.

The existing fixture fails every one of these on any console error or warning (Q3), and all existing specs keep passing, which covers light mode behaviour across the app.

### Other evidence

- Phase 1 and phase 3 light-mode screenshot comparisons against the baseline show no pixel difference.
- The four screenshots in `docs/changes/dark-mode/` (success criterion 3).
- `npm run check` passes (success criterion 1).
- The manual pass in both modes from spec section 8.
