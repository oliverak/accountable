import { format, parseISO } from 'date-fns'

const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const withCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
})
const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** $12,500 in tables; cents only when there are some ($12,500.50). */
export function formatMoney(value: number): string {
  return Number.isInteger(value) ? wholeDollars.format(value) : withCents.format(value)
}

/** $1.2M, $45K, $0 for KPI tiles and chart axes. */
export function formatMoneyShort(value: number): string {
  return compact.format(value)
}

export function formatPercent(share: number | null): string {
  return share === null ? '-' : `${Math.round(share * 100)}%`
}

/** Dec 5, 2026 */
export function formatDate(day: string | null): string {
  return day ? format(parseISO(day), 'MMM d, yyyy') : ''
}

/** Dec 5 */
export function formatShortDate(day: string | null): string {
  return day ? format(parseISO(day), 'MMM d') : ''
}

/** Dec 5, 2026, 2:30 PM in local time */
export function formatDateTime(iso: string): string {
  return format(new Date(iso), 'MMM d, yyyy, h:mm a')
}

/** "7d overdue", "Due today", "Due in 3d" */
export function formatDue(daysFromToday: number): string {
  if (daysFromToday < 0) return `${-daysFromToday}d overdue`
  if (daysFromToday === 0) return 'Due today'
  return `Due in ${daysFromToday}d`
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  const first = parts[0][0]
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

/** acme.com for https://acme.com/ */
export function websiteLabel(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
}

/** "Jan" for 2026-01 */
export function monthShort(month: string): string {
  return format(parseISO(`${month}-01`), 'MMM')
}

/** "January 2026" for 2026-01 */
export function monthLong(month: string): string {
  return format(parseISO(`${month}-01`), 'MMMM yyyy')
}

/** "Saturday, December 5" */
export function formatLongDate(day: string): string {
  return format(parseISO(day), 'EEEE, MMMM d')
}

/** "5m ago", "3h ago", "2d ago", then "Nov 20" */
export function formatAgo(iso: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return format(new Date(iso), 'MMM d')
}

/** "+12%" / "-5%" change, or null when there is nothing to compare with */
export function formatChange(current: number, previous: number): string | null {
  if (previous === 0) return null
  const change = Math.round(((current - previous) / previous) * 100)
  return `${change >= 0 ? '+' : ''}${change}%`
}
