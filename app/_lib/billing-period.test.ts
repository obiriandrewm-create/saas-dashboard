import { test, expect } from 'vitest'
import { billingPeriodFor, isWithinPeriod } from './billing-period'

test('billingPeriodFor starts at the first instant of the month in UTC', () => {
  const { start } = billingPeriodFor(new Date('2026-03-17T09:30:00Z'))

  expect(start.toISOString()).toBe('2026-03-01T00:00:00.000Z')
})

test('billingPeriodFor ends one month later, exclusive', () => {
  const { endExclusive } = billingPeriodFor(new Date('2026-03-17T09:30:00Z'))

  expect(endExclusive.toISOString()).toBe('2026-04-01T00:00:00.000Z')
})

test('billingPeriodFor reports the last representable instant as the inclusive end', () => {
  const { end, endExclusive } = billingPeriodFor(new Date('2026-03-17T09:30:00Z'))

  expect(end.getTime()).toBe(endExclusive.getTime() - 1)
})

test('billingPeriodFor handles a 31-day month', () => {
  const { start, endExclusive } = billingPeriodFor(new Date('2026-01-31T23:59:59Z'))

  expect(start.toISOString()).toBe('2026-01-01T00:00:00.000Z')
  expect(endExclusive.toISOString()).toBe('2026-02-01T00:00:00.000Z')
})

test('billingPeriodFor rolls December into the next year', () => {
  const { start, endExclusive } = billingPeriodFor(new Date('2026-12-25T12:00:00Z'))

  expect(start.toISOString()).toBe('2026-12-01T00:00:00.000Z')
  expect(endExclusive.toISOString()).toBe('2027-01-01T00:00:00.000Z')
})

test('billingPeriodFor handles a February in a non-leap year', () => {
  const { start, endExclusive } = billingPeriodFor(new Date('2026-02-14T00:00:00Z'))

  expect(start.toISOString()).toBe('2026-02-01T00:00:00.000Z')
  expect(endExclusive.toISOString()).toBe('2026-03-01T00:00:00.000Z')
})

test('billingPeriodFor handles a February in a leap year', () => {
  const { start, endExclusive } = billingPeriodFor(new Date('2028-02-14T00:00:00Z'))

  expect(start.toISOString()).toBe('2028-02-01T00:00:00.000Z')
  expect(endExclusive.toISOString()).toBe('2028-03-01T00:00:00.000Z')
})

test('billingPeriodFor is independent of the instant within the month', () => {
  const early = billingPeriodFor(new Date('2026-05-01T00:00:00Z'))
  const late = billingPeriodFor(new Date('2026-05-31T23:59:59.999Z'))

  expect(early.start.toISOString()).toBe(late.start.toISOString())
  expect(early.endExclusive.toISOString()).toBe(late.endExclusive.toISOString())
})

test('isWithinPeriod accepts the first instant of the period', () => {
  const period = billingPeriodFor(new Date('2026-05-10T00:00:00Z'))
  expect(isWithinPeriod(new Date('2026-05-01T00:00:00.000Z'), period)).toBe(true)
})

test('isWithinPeriod rejects the first instant of the next period', () => {
  // Half-open upper bound: a record at 00:00 on the 1st belongs to the next month.
  const period = billingPeriodFor(new Date('2026-05-10T00:00:00Z'))
  expect(isWithinPeriod(new Date('2026-06-01T00:00:00.000Z'), period)).toBe(false)
})

test('isWithinPeriod accepts the last representable instant of the period', () => {
  const period = billingPeriodFor(new Date('2026-05-10T00:00:00Z'))
  expect(isWithinPeriod(new Date(period.end.getTime()), period)).toBe(true)
})

test('isWithinPeriod rejects the instant just before the period', () => {
  const period = billingPeriodFor(new Date('2026-05-10T00:00:00Z'))
  expect(isWithinPeriod(new Date('2026-04-30T23:59:59.999Z'), period)).toBe(false)
})

test('isWithinPeriod agrees with the inclusive end across a whole month', () => {
  const period = billingPeriodFor(new Date('2026-05-10T00:00:00Z'))

  expect(isWithinPeriod(new Date('2026-05-15T12:00:00.000Z'), period)).toBe(true)
  expect(isWithinPeriod(new Date('2026-04-15T12:00:00.000Z'), period)).toBe(false)
  expect(isWithinPeriod(new Date('2026-06-15T12:00:00.000Z'), period)).toBe(false)
})
