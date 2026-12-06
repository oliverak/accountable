# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught (`npm run check`, the hooks, CI).
2. Record the review's findings in `docs/STATUS.md`, in a review section for this change, with each one's status. A finding that only lives in the chat can't be counted next time.
3. Compare with the review sections of earlier changes in `docs/STATUS.md`. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Say which earlier finding each correction answers.
4. Remove anything out of date, including names and paths that don't match the files: Linux, where CI runs, is case-sensitive.
5. Add a line to `docs/STATUS.md` saying what changed in the harness.
6. Improve this file, so that the next round makes a better change. Keep this as the last step.
