import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDue,
  formatMoney,
  formatMoneyShort,
  formatPercent,
  formatShortDate,
  initials,
  plural,
} from './format'

describe('money', () => {
  it('shows whole dollars with the currency', () => {
    expect(formatMoney(12500)).toBe('$12,500')
    expect(formatMoney(0)).toBe('$0')
  })

  it('shows cents only when there are some', () => {
    expect(formatMoney(12500.5)).toBe('$12,500.50')
    expect(formatMoney(0.05)).toBe('$0.05')
  })

  it('shortens large amounts', () => {
    expect(formatMoneyShort(1_234_000)).toBe('$1.2M')
    expect(formatMoneyShort(45_000)).toBe('$45K')
    expect(formatMoneyShort(0)).toBe('$0')
  })
})

describe('dates and labels', () => {
  it('formats dates', () => {
    expect(formatDate('2026-12-05')).toBe('Dec 5, 2026')
    expect(formatShortDate('2026-01-09')).toBe('Jan 9')
    expect(formatDate(null)).toBe('')
  })

  it('describes due dates', () => {
    expect(formatDue(-7)).toBe('7d overdue')
    expect(formatDue(0)).toBe('Due today')
    expect(formatDue(3)).toBe('Due in 3d')
  })

  it('formats percentages and plurals', () => {
    expect(formatPercent(2 / 3)).toBe('67%')
    expect(formatPercent(null)).toBe('-')
    expect(plural(1, 'deal')).toBe('1 deal')
    expect(plural(3, 'activity', 'activities')).toBe('3 activities')
  })

  it('takes initials from first and last name', () => {
    expect(initials('Ann Marie Lee')).toBe('AL')
    expect(initials('cher')).toBe('C')
    expect(initials('  ')).toBe('')
  })
})

describe('dashboard labels', () => {
  it('names months', async () => {
    const { monthShort, monthLong, formatLongDate } = await import('./format')
    expect(monthShort('2026-01')).toBe('Jan')
    expect(monthLong('2026-12')).toBe('December 2026')
    expect(formatLongDate('2026-12-05')).toBe('Saturday, December 5')
  })

  it('says how long ago something happened', async () => {
    const { formatAgo } = await import('./format')
    const now = new Date('2026-12-05T12:00:00Z')
    expect(formatAgo('2026-12-05T11:59:40Z', now)).toBe('Just now')
    expect(formatAgo('2026-12-05T11:15:00Z', now)).toBe('45m ago')
    expect(formatAgo('2026-12-05T09:00:00Z', now)).toBe('3h ago')
    expect(formatAgo('2026-12-02T12:00:00Z', now)).toBe('3d ago')
    expect(formatAgo('2026-11-20T12:00:00Z', now)).toBe('Nov 20')
  })

  it('describes change against the previous period', async () => {
    const { formatChange } = await import('./format')
    expect(formatChange(120, 100)).toBe('+20%')
    expect(formatChange(90, 100)).toBe('-10%')
    expect(formatChange(50, 0)).toBeNull()
  })
})
