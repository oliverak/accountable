# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today and is the authority on what it does and how it looks
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: what's done so far
- `docs/REVIEW.md`: check changes against it
- `docs/changes/<branch name>/`: one folder per change, named after its branch, holding that change's `intent.md` (why and what) and `plan.md` (how it gets built)

Read only the current change's folder, the one named after the branch you're on. The other folders are history: what they say may since have been changed, and `docs/spec.md` wins. A change that alters the product also updates `docs/spec.md`, so it still describes the whole product once the change merges.

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` from the repo root before you call work done. It runs, in order, the backend unit tests (pytest), the frontend unit tests (Vitest) and the end-to-end tests (Playwright, which start the app on ports 8001/5174 with their own database). It stops at the first failing suite and exits non-zero if any test fails. It must pass.
