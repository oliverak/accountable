import { describe, expect, it } from 'vitest'
import {
  daysFrom,
  dueState,
  isoToLocalInput,
  localInputToISO,
  todayISO,
  toLocalInput,
} from './dates'

const TODAY = '2026-12-05'

describe('dates', () => {
  it('formats today as a local date', () => {
    expect(todayISO(new Date(2026, 11, 5, 23, 59))).toBe('2026-12-05')
    expect(todayISO(new Date(2026, 11, 6, 0, 1))).toBe('2026-12-06')
  })

  it('counts calendar days', () => {
    expect(daysFrom(TODAY, '2026-11-28')).toBe(-7)
    expect(daysFrom(TODAY, '2026-12-05')).toBe(0)
    expect(daysFrom(TODAY, '2027-01-04')).toBe(30)
  })

  it('splits follow-ups into overdue, today and upcoming', () => {
    expect(dueState('2026-12-04', TODAY)).toBe('overdue')
    expect(dueState('2026-12-05', TODAY)).toBe('today')
    expect(dueState('2026-12-06', TODAY)).toBe('upcoming')
  })

  it('round-trips datetime-local values', () => {
    const local = toLocalInput(new Date(2026, 11, 5, 14, 30))
    expect(local).toBe('2026-12-05T14:30')
    expect(isoToLocalInput(localInputToISO(local))).toBe(local)
  })
})
