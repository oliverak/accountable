# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today and is the authority on what it does and how it looks
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: how code is written here (the person writes it; suggest changes, don't make them)
- `docs/REVIEW.md`: check changes against it
- `docs/IMPROVE.md`: follow it at Deploy, after the review fixes and before the merge
- `docs/changes/<branch name>/`: one folder per change, named after its branch, holding that change's `intent.md` (why and what) and `plan.md` (how it gets built)

Read only the current change's folder, the one named after the branch you're on. The other folders are history: what they say may since have been changed, and `docs/spec.md` wins. A change that alters the product also updates `docs/spec.md`, so it still describes the whole product once the change merges.

Update `docs/STATUS.md` when you finish a piece of work.

When the person makes the commits, don't write "not committed" in a plan's progress table or in `docs/STATUS.md`: it goes stale as soon as they commit. Write "left to the person", and fill in the hashes from `git log main..HEAD` at the next step that touches the docs (the review fixes or `docs/IMPROVE.md`).

When you finish building a change, add its own manual checklist to the "Manual check" section of `docs/STATUS.md` (spec section 8): what a person should try in Chrome, taken from the intent's success criteria and the spec requirements the change touches. The manual pass needs a person, so the checklist is how they know what to try.

## Checks and testing

Run `npm run check` from the repo root before you call work done. It must pass. It runs, stopping at the first failure:

- formatting: Prettier (frontend, e2e) and `ruff format` (backend)
- linting: ESLint with the recommended TypeScript, React Hooks and jsx-a11y rules, and `ruff check`; both cap cyclomatic complexity at 15 per function
- types: `tsc` (frontend) and `ty` (backend)
- secrets: gitleaks over the git history and the working tree (the git-ignored `.env` is allowed)
- `npm test`: pytest and Vitest, each with at least 80% coverage, then Playwright end to end (ports 8001/5174, own database)

`npm run check:quick` runs the same without the end-to-end tests, for fast feedback while working. Claude Code runs it when you finish a turn (`.claude/hooks/check-on-stop.mjs`) and sends a failure back once to fix. A lefthook pre-commit hook (`lefthook.yml`) formats the staged files, then runs lint, types and gitleaks; never skip it with `--no-verify`. Never change `.env`: a Claude Code hook blocks it (also any shell command that names it), so ask the user. `npm run format` fixes formatting. Fix what the checks find; never weaken a rule, threshold or test to make them pass, and ask first if a rule doesn't suit.
