import { test, expect } from 'vitest'

// -- Billing usage aggregation logic ---------------------------------------------

test('usage aggregation counts quantities per metric', () => {
  // Simulate the reduce logic from app/api/billing/usage/route.ts
  const usageRecords = [
    { metric: 'api_calls', quantity: 1000 },
    { metric: 'seats', quantity: 2 },
    { metric: 'api_calls', quantity: 500 },
    { metric: 'storage_gb', quantity: 3 },
  ]

  const aggregated = usageRecords.reduce((acc, record) => {
    if (!acc[record.metric]) {
      acc[record.metric] = { metric: record.metric, current: 0, limit: null }
    }
    acc[record.metric].current += record.quantity
    return acc as Record<string, { metric: string; current: number; limit: number | null }>
  }, {} as any)

  expect(aggregated.api_calls.current).toBe(1500)
  expect(aggregated.seats.current).toBe(2)
  expect(aggregated.storage_gb.current).toBe(3)
  expect(Object.keys(aggregated)).toHaveLength(3)
})

test('usage aggregation adds limits and calculates percentages', () => {
  // Simulate the limits and percentage logic from app/api/billing/usage/route.ts
  const limits: Record<string, number | null> = {
    api_calls: 100000,
    seats: 5,
    storage_gb: 10,
    projects: 10,
  }

  const aggregated = {
    api_calls: { metric: 'api_calls', current: 150000, limit: 100000 },
    seats: { metric: 'seats', current: 3, limit: 5 },
    storage_gb: { metric: 'storage_gb', current: 7, limit: 10 },
    projects: { metric: 'projects', current: 2, limit: 10 },
  }

  const result = Object.entries(aggregated).map(([metric, data]) => ({
    metric,
    current: data.current,
    limit: data.limit,
    percentage: limits[metric]
      ? Math.min(100, (data.current / limits[metric]!) * 100)
      : 0,
  }))

  // api_calls: 150000/100000 = 150% -> capped at 100
  expect(result.find(r => r.metric === 'api_calls')?.percentage).toBe(100)
  // seats: 3/5 = 60%
  expect(result.find(r => r.metric === 'seats')?.percentage).toBeCloseTo(60)
  // storage_gb: 7/10 = 70%
  expect(result.find(r => r.metric === 'storage_gb')?.percentage).toBeCloseTo(70)
  // projects: 2/10 = 20%
  expect(result.find(r => r.metric === 'projects')?.percentage).toBeCloseTo(20)
})