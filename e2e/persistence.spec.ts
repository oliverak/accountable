import { execSync, spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { expect, reseed, row, test, TODAY } from './fixtures'

// SC2: changes are written to the database file, so a newly started server sees them;
// `npm run seed` puts the sample data back.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())
test.afterAll(() => reseed())

const env = { ...process.env, ACCOUNTABLE_DB: 'data/test.db', ACCOUNTABLE_TODAY: TODAY }
const SECOND_PORT = 8002

async function waitForHealth(url: string) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`server at ${url} did not start`)
}

function stop(server: ChildProcess) {
  if (process.platform === 'win32')
    execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' })
  else server.kill()
}

test('changes survive a server restart', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Persistent Partners')
  await page.getByRole('dialog').getByLabel('Name').press('Enter')
  await expect(row(page, 'Persistent Partners')).toBeVisible()

  // A second, freshly started server process reads the same database file.
  const server = spawn(
    'uv',
    ['run', 'uvicorn', 'accountable.main:app', '--port', String(SECOND_PORT)],
    { env },
  )
  try {
    await waitForHealth(`http://127.0.0.1:${SECOND_PORT}/api/health`)
    const orgs = await (await fetch(`http://127.0.0.1:${SECOND_PORT}/api/organizations`)).json()
    expect(orgs.map((o: { name: string }) => o.name)).toContain('Persistent Partners')
  } finally {
    stop(server)
  }

  await page.reload()
  await expect(row(page, 'Persistent Partners')).toBeVisible()
})

test('npm run seed restores the sample data', async ({ page }) => {
  execSync('npm run seed', { env, stdio: 'pipe' })
  await page.goto('/organizations')
  await expect(page.locator('.data-table tbody tr')).toHaveCount(15)
  await expect(row(page, 'Persistent Partners')).toHaveCount(0)
})
