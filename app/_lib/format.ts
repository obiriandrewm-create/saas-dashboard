// Display formatters, extracted from the dashboard pages so the string rules
// can be tested without React.

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/** "2026-03-17T09:30:00Z" -> "17 Mar 2026" (UTC, so tests and servers agree). */
export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Invalid date'

  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/** Audit actions are dotted enums: "subscription.update" -> "Subscription Update". */
export function formatAction(action: string): string {
  return action
    .split(/[._]/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** True when a future expiry timestamp has already passed. `now` is injectable for tests. */
export function isExpired(expiresAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!expiresAt) return false
  const date = new Date(expiresAt)
  if (Number.isNaN(date.getTime())) return false
  return date.getTime() < now.getTime()
}

/** Byte counts -> "1.5 GB". Uses binary units, which is what the storage meter reports. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`

  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unitIndex = 0

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex++
  }

  const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10
  return `${rounded} ${units[unitIndex]}`
}

/** Cents -> "$29.00". Currency is rendered from the minor-unit integer Stripe sends. */
export function formatCurrency(cents: number, currency = 'USD'): string {
  if (!Number.isFinite(cents)) return '—'

  const symbols: Record<string, string> = { USD: '$', EUR: '€', GBP: '£' }
  const symbol = symbols[currency.toUpperCase()] ?? `${currency.toUpperCase()} `
  const amount = (cents / 100).toFixed(2)

  return `${cents < 0 ? '-' : ''}${symbol}${amount.replace('-', '')}`
}
