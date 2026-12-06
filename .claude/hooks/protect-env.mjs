// PreToolUse hook: blocks any change to .env. It holds the real secrets and is
// git-ignored, so a change there can't be reviewed or undone from git.
// Edit and Write tools are blocked by path. Shell commands can't be parsed
// reliably, so any shell command that names .env is blocked.
// Exit code 2 blocks the tool call and shows stderr to the agent.
import path from 'node:path'

const input = JSON.parse(await new Response(process.stdin).text())
const tool = input.tool_name ?? ''
const args = input.tool_input ?? {}

const isEnvFile = (file) => typeof file === 'string' && path.basename(file.trim()) === '.env'
// ".env" as a whole path segment: not .env.example or settings.env
const namesEnv = (command) => /(^|[\s'"`/\\=<>|;&(:])\.env(?![\w.-])/.test(command ?? '')

let blocked = false
if (tool === 'Bash' || tool === 'PowerShell') {
  blocked = namesEnv(args.command)
} else {
  blocked = [args.file_path, args.notebook_path, args.path].some(isEnvFile)
}

if (blocked) {
  process.stderr.write(
    '.env is protected: it holds the real secrets and must not be changed by the agent. ' +
      'Ask the user to make the change themselves.\n',
  )
  process.exit(2)
}
