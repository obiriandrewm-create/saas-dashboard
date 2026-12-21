import { test, expect } from 'vitest'
import { PLANS, getPlanFromPriceId, createCheckoutSession, createPortalSession, getSubscription, reportUsage } from './stripe'

// -- Stripe PLANS ----------------------------------------------------------------

test('PLANS object has all expected keys', () => {
  expect(PLANS).toHaveProperty('FREE')
  expect(PLANS).toHaveProperty('PRO')
  expect(PLANS).toHaveProperty('TEAM')
  expect(PLANS).toHaveProperty('ENTERPRISE')
})

test('PLANS have required fields', () => {
  for (const key of ['FREE', 'PRO', 'TEAM'] as const) {
    const plan = PLANS[key]
    expect(plan).toHaveProperty('name')
    expect(plan).toHaveProperty('priceId')
    expect(typeof plan.monthlyPrice).toBe('number')
  }
  // ENTERPRISE has monthlyPrice: null
  expect(PLANS.ENTERPRISE.monthlyPrice).toBeNull()
})

// -- getPlanFromPriceId ----------------------------------------------------------

test('getPlanFromPriceId returns null for unknown prices', () => {
  expect(getPlanFromPriceId('fake-free-id')).toBeNull()
  expect(getPlanFromPriceId('fake-pro-id')).toBeNull()
  expect(getPlanFromPriceId('fake-team-id')).toBeNull()
  expect(getPlanFromPriceId('fake-enterprise-id')).toBeNull()
})

// -- createCheckoutSession -------------------------------------------------------

test('createCheckoutSession is a function', () => {
  expect(createCheckoutSession).toBeDefined()
  expect(typeof createCheckoutSession).toBe('function')
})

test('createPortalSession is a function', () => {
  expect(createPortalSession).toBeDefined()
  expect(typeof createPortalSession).toBe('function')
})

// -- reportUsage ---------------------------------------------------------------

test('reportUsage is a function', () => {
  expect(reportUsage).toBeDefined()
  expect(typeof reportUsage).toBe('function')
})