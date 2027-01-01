import { test, expect } from 'vitest'
import { mapSubscriptionStatus, mapInvoiceStatus, PLAN_ON_CANCEL } from './stripe-status'

test('mapSubscriptionStatus maps every documented Stripe status', () => {
  const expected = {
    trialing: 'TRIALING',
    active: 'ACTIVE',
    past_due: 'PAST_DUE',
    canceled: 'CANCELED',
    incomplete: 'INCOMPLETE',
    incomplete_expired: 'INCOMPLETE_EXPIRED',
    paused: 'PAUSED',
    unpaid: 'UNPAID',
  } as const

  for (const [stripeStatus, local] of Object.entries(expected)) {
    expect(mapSubscriptionStatus(stripeStatus)).toBe(local)
  }
})

test('mapSubscriptionStatus fails closed to INCOMPLETE for an unknown status', () => {
  // Critical: an unrecognised status must never grant ACTIVE access.
  expect(mapSubscriptionStatus('some_future_status')).toBe('INCOMPLETE')
  expect(mapSubscriptionStatus('')).toBe('INCOMPLETE')
})

test('mapSubscriptionStatus never returns ACTIVE for an unmapped value', () => {
  for (const value of ['', 'foo', 'ACTIVE', 'active ']) {
    expect(mapSubscriptionStatus(value)).not.toBe('ACTIVE')
  }
})

test('mapInvoiceStatus maps every documented Stripe invoice status', () => {
  const expected = {
    draft: 'DRAFT',
    open: 'OPEN',
    paid: 'PAID',
    void: 'VOID',
    uncollectible: 'UNCOLLECTIBLE',
  } as const

  for (const [stripeStatus, local] of Object.entries(expected)) {
    expect(mapInvoiceStatus(stripeStatus)).toBe(local)
  }
})

test('mapInvoiceStatus falls back to OPEN for null, undefined and unknown values', () => {
  // OPEN keeps an invoice payable; silently marking it PAID would be a revenue bug.
  expect(mapInvoiceStatus(null)).toBe('OPEN')
  expect(mapInvoiceStatus(undefined)).toBe('OPEN')
  expect(mapInvoiceStatus('mystery')).toBe('OPEN')
})

test('mapInvoiceStatus never falls back to PAID', () => {
  expect(mapInvoiceStatus(null)).not.toBe('PAID')
  expect(mapInvoiceStatus('mystery')).not.toBe('PAID')
})

test('cancellation downgrades to the FREE plan', () => {
  expect(PLAN_ON_CANCEL).toBe('FREE')
})
