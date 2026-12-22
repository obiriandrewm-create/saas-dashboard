// Pure usage-aggregation logic, extracted from app/api/billing/usage/route.ts
// so it can be tested without a database or a Next.js request context.

export interface UsageRecordInput {
  metric: string
  quantity: number
}

export interface AggregatedUsage {
  metric: string
  current: number
  limit: number | null
}

export interface UsageMeter extends AggregatedUsage {
  percentage: number
}

/** Per-plan meter ceilings. `null` means unmetered. */
export const USAGE_LIMITS: Record<string, number | null> = {
  api_calls: 100000,
  seats: 5,
  storage_gb: 10,
  projects: 10,
}

/** Sum quantities per metric, preserving first-seen metric order. */
export function aggregateUsage(records: UsageRecordInput[]): AggregatedUsage[] {
  const totals = new Map<string, number>()
  for (const record of records) {
    totals.set(record.metric, (totals.get(record.metric) ?? 0) + record.quantity)
  }
  return Array.from(totals, ([metric, current]) => ({ metric, current, limit: null }))
}

/**
 * Attach the plan limit and a 0-100 utilisation percentage.
 * Overages clamp at 100; metrics with no configured limit report 0.
 */
export function applyUsageLimits(
  aggregated: AggregatedUsage[],
  limits: Record<string, number | null> = USAGE_LIMITS
): UsageMeter[] {
  return aggregated.map(row => {
    const limit = limits[row.metric] ?? null
    return {
      metric: row.metric,
      current: row.current,
      limit,
      percentage: limit ? Math.min(100, (row.current / limit) * 100) : 0,
    }
  })
}
