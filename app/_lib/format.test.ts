import { test, expect } from 'vitest'
import { formatDate, formatAction, isExpired, formatBytes, formatCurrency } from './format'

// -- formatDate ------------------------------------------------------------------

test('formatDate renders a UTC day-month-year string', () => {
  expect(formatDate('2026-03-17T09:30:00.000Z')).toBe('17 Mar 2026')
})

test('formatDate renders the first of the month', () => {
  expect(formatDate('2026-01-01T00:00:00.000Z')).toBe('1 Jan 2026')
})

test('formatDate renders the last day of a month', () => {
  expect(formatDate('2026-12-31T23:59:59.000Z')).toBe('31 Dec 2026')
})

test('formatDate returns "Never" for null and undefined', () => {
  expect(formatDate(null)).toBe('Never')
  expect(formatDate(undefined)).toBe('Never')
})

test('formatDate returns "Never" for an empty string', () => {
  expect(formatDate('')).toBe('Never')
})

test('formatDate returns "Invalid date" for unparseable input', () => {
  expect(formatDate('not-a-date')).toBe('Invalid date')
})

test('formatDate does not shift across the day boundary in UTC', () => {
  // 00:30Z is still the 17th in UTC even though it is the 16th or 17th locally.
  expect(formatDate('2026-03-17T00:30:00.000Z')).toBe('17 Mar 2026')
})

// -- formatAction ----------------------------------------------------------------

test('formatAction title-cases a dotted audit action', () => {
  expect(formatAction('subscription.update')).toBe('Subscription Update')
})

test('formatAction handles three segments', () => {
  expect(formatAction('invoice.payment.failed')).toBe('Invoice Payment Failed')
})

test('formatAction handles underscore separators too', () => {
  expect(formatAction('api_key.revoked')).toBe('Api Key Revoked')
})

test('formatAction passes a single word through capitalised', () => {
  expect(formatAction('login')).toBe('Login')
})

test('formatAction collapses empty segments from repeated separators', () => {
  expect(formatAction('a..b')).toBe('A B')
})

test('formatAction returns an empty string for empty input', () => {
  expect(formatAction('')).toBe('')
})

// -- isExpired -------------------------------------------------------------------

test('isExpired is true for a timestamp in the past', () => {
  expect(isExpired('2026-01-01T00:00:00.000Z', new Date('2026-06-01T00:00:00.000Z'))).toBe(true)
})

test('isExpired is false for a timestamp in the future', () => {
  expect(isExpired('2026-12-01T00:00:00.000Z', new Date('2026-06-01T00:00:00.000Z'))).toBe(false)
})

test('isExpired is false when the timestamp equals now', () => {
  const now = new Date('2026-06-01T00:00:00.000Z')
  expect(isExpired(now.toISOString(), now)).toBe(false)
})

test('isExpired is false for null, undefined and empty', () => {
  expect(isExpired(null)).toBe(false)
  expect(isExpired(undefined)).toBe(false)
  expect(isExpired('')).toBe(false)
})

test('isExpired is false for unparseable input rather than throwing', () => {
  expect(isExpired('garbage')).toBe(false)
})

// -- formatBytes -----------------------------------------------------------------

test('formatBytes renders raw bytes below one kilobyte', () => {
  expect(formatBytes(512)).toBe('512 B')
  expect(formatBytes(0)).toBe('0 B')
})

test('formatBytes steps up to KB, MB, GB and TB', () => {
  expect(formatBytes(1024)).toBe('1 KB')
  expect(formatBytes(1024 * 1024)).toBe('1 MB')
  expect(formatBytes(1024 ** 3)).toBe('1 GB')
  expect(formatBytes(1024 ** 4)).toBe('1 TB')
})

test('formatBytes keeps one decimal below 10 units', () => {
  expect(formatBytes(1536)).toBe('1.5 KB')
})

test('formatBytes rounds whole numbers at and above 10 units', () => {
  expect(formatBytes(1536 * 10)).toBe('15 KB')
})

test('formatBytes clamps at TB for absurdly large input', () => {
  expect(formatBytes(1024 ** 6)).toContain('TB')
})

test('formatBytes treats negative and non-finite input as zero', () => {
  expect(formatBytes(-1)).toBe('0 B')
  expect(formatBytes(Number.NaN)).toBe('0 B')
  expect(formatBytes(Number.POSITIVE_INFINITY)).toBe('0 B')
})

// -- formatCurrency --------------------------------------------------------------

test('formatCurrency renders USD cents with a dollar sign', () => {
  expect(formatCurrency(2900)).toBe('$29.00')
})

test('formatCurrency renders zero cents', () => {
  expect(formatCurrency(0)).toBe('$0.00')
})

test('formatCurrency rounds sub-cent amounts to two decimals', () => {
  expect(formatCurrency(1)).toBe('$0.01')
})

test('formatCurrency renders EUR and GBP symbols', () => {
  expect(formatCurrency(1000, 'EUR')).toBe('€10.00')
  expect(formatCurrency(1000, 'GBP')).toBe('£10.00')
})

test('formatCurrency falls back to a code prefix for unknown currencies', () => {
  expect(formatCurrency(1000, 'JPY')).toBe('JPY 10.00')
})

test('formatCurrency places the minus sign before the symbol', () => {
  expect(formatCurrency(-2900)).toBe('-$29.00')
})

test('formatCurrency returns an em dash for non-finite input', () => {
  expect(formatCurrency(Number.NaN)).toBe('—')
})
