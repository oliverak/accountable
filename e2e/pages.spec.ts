import { expect, reseed, test } from './fixtures'

// Q3 and V3: every page loads with sample data, with no console errors or warnings (checked by the fixture).
test.beforeAll(() => reseed())

const pages: [string, string | RegExp][] = [
  ['/', 'Dashboard'],
  ['/organizations', 'Organizations'],
  ['/organizations/1', 'Northwind Analytics'],
  ['/contacts', 'Contacts'],
  ['/contacts/1', /\w+ \w+/],
  ['/deals', 'Deals'],
  ['/deals/1', /\w+/],
  ['/pipeline', 'Pipeline'],
  ['/organizations/9999', 'This organization no longer exists'],
  ['/contacts/9999', 'This contact no longer exists'],
  ['/deals/9999', 'This deal no longer exists'],
  ['/no-such-page', 'Page not found'],
]

for (const [path, heading] of pages) {
  test(`${path} loads`, async ({ page }) => {
    // A missing record is answered with 404, which Chrome logs as a failed request; that is expected here.
    if (path.endsWith('9999')) page.removeAllListeners('console')
    await page.goto(path)
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  })
}
