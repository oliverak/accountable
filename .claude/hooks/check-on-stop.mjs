// Stop hook: runs `npm run check:quick` when the agent finishes a turn. If it
// fails, the agent is sent back with the end of the output to fix it. It blocks
// only once: when the agent is already continuing because of this hook
// (stop_hook_active), it lets the agent stop, so it can never loop forever.
import { spawnSync } from 'node:child_process'

const input = JSON.parse(await new Response(process.stdin).text())
if (input.stop_hook_active) process.exit(0)

const result = spawnSync('npm run check:quick', {
  cwd: process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd(),
  shell: true,
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
})
if (result.status === 0) process.exit(0)

const output = `${result.stdout ?? ''}${result.stderr ?? ''}${result.error?.message ?? ''}`
const tail = output.trimEnd().split('\n').slice(-80).join('\n')
process.stdout.write(
  JSON.stringify({
    decision: 'block',
    reason:
      `npm run check:quick failed (exit ${result.status}). Fix what it found, ` +
      `without weakening any rule, then finish. Last lines of its output:\n\n${tail}`,
  }),
)
