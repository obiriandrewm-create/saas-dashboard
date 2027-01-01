// Billing period boundaries, extracted from the usage route so the month
// arithmetic is testable in isolation.
//
// Boundaries are computed in UTC so the reported period does not shift with the
// server's local timezone (the previous inline version used local time, which
// made the same request return different windows on different hosts).

export interface BillingPeriod {
  /** First instant of the month, inclusive. */
  start: Date
  /** First instant of the following month, exclusive. */
  endExclusive: Date
  /** Last representable instant of the month — the inclusive upper bound. */
  end: Date
}

/** The billing period containing `now`. */
export function billingPeriodFor(now: Date): BillingPeriod {
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()

  const start = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0))
  const endExclusive = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0, 0))
  const end = new Date(endExclusive.getTime() - 1)

  return { start, endExclusive, end }
}

/** True when `date` falls inside the half-open [start, endExclusive) window. */
export function isWithinPeriod(date: Date, period: BillingPeriod): boolean {
  const t = date.getTime()
  return t >= period.start.getTime() && t < period.endExclusive.getTime()
}
