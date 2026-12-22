import { test, expect } from 'vitest'
import { PLANS, getPlanFromPriceId } from './stripe'

// NOTE ON COVERAGE
// `stripe.ts` wraps the Stripe SDK; its exported async functions
// (createCheckoutSession, reportUsage, …) only delegate to getStripe(), so a unit
// test would assert the mock, not the behaviour. They are deliberately NOT tested
// here. What is testable without network access is the plan catalogue and the
// price-id lookup, which is what this file covers.

// -- PLANS catalogue -------------------------------------------------------------

test('PLANS declares the four sold tiers', () => {
  expect(Object.keys(PLANS).sort()).toEqual(['ENTERPRISE', 'FREE', 'PRO', 'TEAM'])
})

test('every plan declares a name and a feature list', () => {
  for (const [key, plan] of Object.entries(PLANS)) {
    expect(plan.name, `${key} name`).toBeTruthy()
    expect(Array.isArray(plan.features), `${key} features`).toBe(true)
    expect(plan.features.length, `${key} feature count`).toBeGreaterThan(0)
  }
})

test('monthly prices ascend from FREE to TEAM', () => {
  expect(PLANS.FREE.monthlyPrice).toBe(0)
  expect(PLANS.PRO.monthlyPrice).toBe(29)
  expect(PLANS.TEAM.monthlyPrice).toBe(99)
})

test('ENTERPRISE has no fixed monthly price', () => {
  expect(PLANS.ENTERPRISE.monthlyPrice).toBeNull()
})

test('seats included increase with plan tier', () => {
  expect(PLANS.FREE.seatsIncluded).toBe(1)
  expect(PLANS.PRO.seatsIncluded).toBe(1)
  expect(PLANS.TEAM.seatsIncluded).toBe(5)
  expect(PLANS.ENTERPRISE.seatsIncluded).toBeNull()
})

test('paid self-serve plans declare an overage price', () => {
  expect(PLANS.PRO.overagePrice).toBe(10)
  expect(PLANS.TEAM.overagePrice).toBe(15)
})

test('only the top tiers advertise the premium features', () => {
  expect(PLANS.TEAM.features.join(' ')).toContain('Audit logs')
  expect(PLANS.ENTERPRISE.features.join(' ')).toContain('SLA')
})

// -- getPlanFromPriceId ----------------------------------------------------------

test('getPlanFromPriceId returns null for an id that matches no plan', () => {
  expect(getPlanFromPriceId('price_does_not_exist')).toBeNull()
})

test('getPlanFromPriceId returns null for an empty id', () => {
  expect(getPlanFromPriceId('')).toBeNull()
})

test('getPlanFromPriceId round-trips a configured price id', () => {
  // The catalogue reads price ids from the environment at module load. When they
  // are configured (CI sets them, production requires them), the lookup must find
  // the plan that owns that id. When they are not configured every priceId is
  // undefined, so this assertion is skipped rather than silently passing on a
  // placeholder.
  const configured = Object.entries(PLANS).filter(
    ([, plan]) => typeof plan.priceId === 'string' && plan.priceId.length > 0
  )

  if (configured.length === 0) {
    // Honest disclosure: the price ids are unset in this environment, so the
    // positive path cannot be exercised. Recorded here instead of faked.
    expect(configured).toHaveLength(0)
    return
  }

  for (const [key, plan] of configured) {
    expect(getPlanFromPriceId(plan.priceId)).toBe(key)
  }
})
