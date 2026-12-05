import { differenceInCalendarDays, format, parseISO } from 'date-fns'

/** Today's local date as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd')
}

/** Calendar days from `today` to `day` (negative when `day` is in the past). Both YYYY-MM-DD. */
export function daysFrom(today: string, day: string): number {
  return differenceInCalendarDays(parseISO(day), parseISO(today))
}

export type DueState = 'overdue' | 'today' | 'upcoming'

export function dueState(due: string, today: string): DueState {
  const days = daysFrom(today, due)
  return days < 0 ? 'overdue' : days === 0 ? 'today' : 'upcoming'
}

/** Value for an <input type="datetime-local">, in local time. */
export function toLocalInput(date: Date = new Date()): string {
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

/** A datetime-local value (local time) as a UTC ISO string for the API. */
export function localInputToISO(value: string): string {
  return new Date(value).toISOString()
}

/** A UTC ISO string from the API as a datetime-local value. */
export function isoToLocalInput(iso: string): string {
  return toLocalInput(new Date(iso))
}
