# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

- **Toggle placement.** A 48 px icon button (moon in light mode, sun in dark mode) sits at the bottom of the icon rail. Like the nav icons, it has a tooltip on hover and keyboard focus, and an `aria-label`.
- **Where the choice is kept.** The browser's localStorage, frontend only, with no backend or API change. The mode is applied before the first paint, so dark mode never flashes light on load. `npm run seed` does not reset it.
- **Dark palette.** It follows the brand guide's dark mode: a `#04232E` page background, black panels and cards, Sea Mist `#CDD8DB` ink, and lightened Sea Green and Marigold text variants.
- **Revenue won tile.** It stays Midnight `#073B4C` in dark mode, which is a little lighter than the black panels around it, so it is still the one hero tile.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
