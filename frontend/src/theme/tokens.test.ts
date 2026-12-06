import { describe, expect, it } from 'vitest'

// Every source file's text, keyed by its path relative to this folder.
const sources = import.meta.glob<string>(['../**/*.{ts,tsx,css}', '!../**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

function withoutComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1')
}

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(|(?<![\w-])(?:white|black)(?![\w-])/

describe('colors come only from tokens (design decision 24)', () => {
  it('finds the source files to check', () => {
    expect(Object.keys(sources)).toContain('./global.css')
    expect(Object.keys(sources)).toContain('../features/dashboard/RevenueTile.tsx')
    // Vitest hands CSS over as empty text unless vitest.config.ts includes it.
    expect(sources['./global.css']).toContain('.rail')
  })

  it('has no color literal outside tokens.css', () => {
    const offenders = Object.entries(sources)
      .filter(([path]) => path !== './tokens.css')
      .flatMap(([path, code]) =>
        withoutComments(code)
          .split('\n')
          .flatMap((line, i) =>
            COLOR_LITERAL.test(line) ? [`${path}:${i + 1}: ${line.trim()}`] : [],
          ),
      )
    expect(offenders).toEqual([])
  })
})

// ---------- contrast (design decision 13) ----------

type Rgba = [number, number, number, number]

function tokenBlock(selector: string): Record<string, string> {
  const css = sources['./tokens.css']
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  )
}

const LIGHT = tokenBlock(':root')
const DARK = { ...LIGHT, ...tokenBlock(":root[data-mode='dark']") }

function parseColor(value: string): Rgba {
  const hex = value.match(/^#([0-9a-f]{6})$/i)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return [n >> 16, (n >> 8) & 255, n & 255, 1]
  }
  const rgba = value.match(/^rgba?\(([^)]+)\)$/)
  if (!rgba) throw new Error(`not a color: ${value}`)
  const [r, g, b, a = 1] = rgba[1].split(',').map(Number)
  return [r, g, b, a]
}

/** Paint the layers bottom first, the way the browser composites them. */
function composite(layers: Rgba[]): Rgba {
  return layers.reduce(([r, g, b], [r2, g2, b2, a]) => [
    r2 * a + r * (1 - a),
    g2 * a + g * (1 - a),
    b2 * a + b * (1 - a),
    1,
  ])
}

function luminance([r, g, b]: Rgba): number {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Text over a stack of surfaces, bottom first; every name is a token. */
function ratio(tokens: Record<string, string>, text: string, surfaces: string[]): number {
  const ground = composite(surfaces.map((name) => parseColor(tokens[name])))
  return contrast(composite([ground, parseColor(tokens[text])]), ground)
}

const PLAIN_SURFACES = [['--bg'], ['--panel'], ['--panel', '--tint']]

// Text and the surfaces it is read on, from the components (spec 7.1 and 7.3).
const TEXT_PAIRS: [string, string[]][] = [
  ...['--ink', '--ink-muted'].flatMap((text) =>
    [...PLAIN_SURFACES, ['--column'], ['--column-closed']].map(
      (surface) => [text, surface] as [string, string[]],
    ),
  ),
  ...['--sea-green-text', '--marigold-text', '--raspberry-text'].flatMap((text) =>
    PLAIN_SURFACES.map((surface) => [text, surface] as [string, string[]]),
  ),
  ['--ink', ['--panel', '--won-tint']],
  ['--ink', ['--panel', '--lost-tint']],
  ['--ink-closed', ['--column-closed', '--card-closed']],
  ['--ink-muted', ['--column', '--add-card']],
  ['--raspberry-text', ['--panel', '--danger-tint']],
  ['--chart-axis', ['--panel']],
  ['--on-fill', ['--tooltip']],
  ['--mist', ['--tooltip']],
  ['--on-fill', ['--toast']],
  ['--on-fill', ['--midnight']],
  ['--mist', ['--hero']],
  ['--on-fill', ['--hero']],
  ['--hero-muted', ['--hero']],
  ['--hero-label', ['--hero']],
  ['--hero-accent', ['--hero']],
  ['--midnight', ['--sea-green']],
  ['--midnight', ['--marigold']],
  ['--midnight', ['--coral']],
  ['--cerulean-text', ['--panel']],
  ['--cerulean-text', ['--column', '--cerulean-tint']],
]

/**
 * Light-mode pairs that were already below 4.5:1 before dark mode was added. Light mode must
 * not change in this change (M4), so they are held where they are and listed here to be fixed
 * on their own. Dark mode has no such exceptions.
 */
const KNOWN_LIGHT_GAPS = new Set([
  '--ink-muted on --bg',
  '--ink-muted on --panel',
  '--ink-muted on --panel + --tint',
  '--ink-muted on --column',
  '--ink-muted on --column-closed',
  '--ink-muted on --column + --add-card',
  '--sea-green-text on --bg',
  '--sea-green-text on --panel + --tint',
  '--marigold-text on --bg',
  '--marigold-text on --panel + --tint',
  '--chart-axis on --panel',
  '--cerulean-text on --panel',
  '--cerulean-text on --column + --cerulean-tint',
])
const KNOWN_GAP_FLOOR = 3

// Focus rings, the probability arc and chart marks (3:1).
const MARK_PAIRS: [string, string[]][] = [
  ['--cerulean', ['--panel']],
  ['--cerulean', ['--bg']],
  ['--cerulean', ['--column']],
  ['--sea-green', ['--hero']],
]

const label = ([text, surfaces]: [string, string[]]) => `${text} on ${surfaces.join(' + ')}`

function minimumFor(mode: string, pair: [string, string[]]): number {
  return mode === 'light' && KNOWN_LIGHT_GAPS.has(label(pair)) ? KNOWN_GAP_FLOOR : 4.5
}

describe('dark tokens', () => {
  it('only override names light mode also defines', () => {
    const dark = Object.keys(tokenBlock(":root[data-mode='dark']"))
    expect(dark.length).toBeGreaterThan(20)
    expect(dark.filter((name) => !(name in LIGHT))).toEqual([])
  })

  it('lists only light gaps that are real', () => {
    const pairs = TEXT_PAIRS.filter((pair) => KNOWN_LIGHT_GAPS.has(label(pair)))
    expect(pairs).toHaveLength(KNOWN_LIGHT_GAPS.size)
    for (const [text, surfaces] of pairs) expect(ratio(LIGHT, text, surfaces)).toBeLessThan(4.5)
  })
})

describe.each([
  ['light', LIGHT],
  ['dark', DARK],
])('contrast in %s mode', (mode, tokens) => {
  it.each(TEXT_PAIRS.map((pair) => [label(pair), pair] as const))(
    'text %s meets its minimum',
    (_, pair) => {
      expect(ratio(tokens, pair[0], pair[1])).toBeGreaterThanOrEqual(minimumFor(mode, pair))
    },
  )

  it.each(MARK_PAIRS.map((pair) => [label(pair), pair] as const))(
    'mark %s is at least 3:1',
    (_, [mark, surfaces]) => {
      expect(ratio(tokens, mark, surfaces)).toBeGreaterThanOrEqual(3)
    },
  )
})
