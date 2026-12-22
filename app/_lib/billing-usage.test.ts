import { test, expect } from 'vitest'
import { aggregateUsage, applyUsageLimits, USAGE_LIMITS, type UsageRecordInput } from './billing-usage'

// These import the real module the API route uses — no re-implementation.

test('aggregateUsage sums quantities per metric', () => {
  const records: UsageRecordInput[] = [
    { metric: 'api_calls', quantity: 1000 },
    { metric: 'seats', quantity: 2 },
    { metric: 'api_calls', quantity: 500 },
    { metric: 'storage_gb', quantity: 3 },
  ]

  const result = aggregateUsage(records)

  expect(result).toHaveLength(3)
  expect(result.find(r => r.metric === 'api_calls')?.current).toBe(1500)
  expect(result.find(r => r.metric === 'seats')?.current).toBe(2)
  expect(result.find(r => r.metric === 'storage_gb')?.current).toBe(3)
})

test('aggregateUsage preserves first-seen metric order', () => {
  const result = aggregateUsage([
    { metric: 'storage_gb', quantity: 1 },
    { metric: 'api_calls', quantity: 1 },
    { metric: 'seats', quantity: 1 },
  ])

  expect(result.map(r => r.metric)).toEqual(['storage_gb', 'api_calls', 'seats'])
})

test('aggregateUsage returns an empty array for no records', () => {
  expect(aggregateUsage([])).toEqual([])
})

test('aggregateUsage leaves limit null before limits are applied', () => {
  for (const row of aggregateUsage([{ metric: 'api_calls', quantity: 5 }])) {
    expect(row.limit).toBeNull()
  }
})

test('aggregateUsage handles negative quantities (usage corrections)', () => {
  const result = aggregateUsage([
    { metric: 'api_calls', quantity: 100 },
    { metric: 'api_calls', quantity: -30 },
  ])

  expect(result[0].current).toBe(70)
})

test('applyUsageLimits attaches the plan ceiling for known metrics', () => {
  const result = applyUsageLimits(aggregateUsage([{ metric: 'seats', quantity: 3 }]))

  expect(result[0].limit).toBe(USAGE_LIMITS.seats)
  expect(result[0].limit).toBe(5)
})

test('applyUsageLimits computes utilisation as a percentage', () => {
  const result = applyUsageLimits(aggregateUsage([{ metric: 'seats', quantity: 3 }]))
  expect(result[0].percentage).toBeCloseTo(60, 10)
})

test('applyUsageLimits clamps overages at 100 percent', () => {
  const result = applyUsageLimits(aggregateUsage([{ metric: 'api_calls', quantity: 150000 }]))
  expect(result[0].percentage).toBe(100)
})

test('applyUsageLimits reports 0 percent for an unmetered metric', () => {
  const result = applyUsageLimits(aggregateUsage([{ metric: 'not_metered', quantity: 42 }]))

  expect(result[0].limit).toBeNull()
  expect(result[0].percentage).toBe(0)
  expect(result[0].current).toBe(42)
})

test('applyUsageLimits accepts an explicit limit table', () => {
  const result = applyUsageLimits(aggregateUsage([{ metric: 'seats', quantity: 2 }]), { seats: 4 })
  expect(result[0].percentage).toBeCloseTo(50, 10)
})

test('applyUsageLimits treats a zero limit as unmetered rather than infinite', () => {
  // Guard: dividing by zero would otherwise yield Infinity% and break the meter UI.
  const result = applyUsageLimits(aggregateUsage([{ metric: 'seats', quantity: 5 }]), { seats: 0 })

  expect(result[0].percentage).toBe(0)
  expect(Number.isFinite(result[0].percentage)).toBe(true)
})

test('USAGE_LIMITS defines exactly the four metered metrics', () => {
  expect(Object.keys(USAGE_LIMITS).sort()).toEqual(['api_calls', 'projects', 'seats', 'storage_gb'])
})
