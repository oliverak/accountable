# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` from the repo root before you call work done. It runs, in order, the backend unit tests (pytest), the frontend unit tests (Vitest) and the end-to-end tests (Playwright, which start the app on ports 8001/5174 with their own database). It stops at the first failing suite and exits non-zero if any test fails. It must pass.
