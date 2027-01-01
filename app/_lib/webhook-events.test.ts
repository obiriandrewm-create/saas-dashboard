import { test, expect } from 'vitest'
import {
  webhookDedupeKey,
  WEBHOOK_DEDUPE_TTL_SECONDS,
  HANDLED_EVENT_TYPES,
  isHandledEventType,
  subscriptionActionFor,
  organizationIdFromMetadata,
  webhookResult,
} from './webhook-events'

// -- dedupe key ------------------------------------------------------------------

test('webhookDedupeKey namespaces the event id', () => {
  expect(webhookDedupeKey('evt_123')).toBe('webhook:evt_123')
})

test('webhookDedupeKey is stable for the same id', () => {
  expect(webhookDedupeKey('evt_1')).toBe(webhookDedupeKey('evt_1'))
})

test('webhookDedupeKey differs for different ids', () => {
  expect(webhookDedupeKey('evt_1')).not.toBe(webhookDedupeKey('evt_2'))
})

test('the dedupe window is seven days', () => {
  expect(WEBHOOK_DEDUPE_TTL_SECONDS).toBe(7 * 24 * 60 * 60)
})

// -- event type filtering --------------------------------------------------------

test('isHandledEventType accepts every declared type', () => {
  for (const type of HANDLED_EVENT_TYPES) {
    expect(isHandledEventType(type)).toBe(true)
  }
})

test('isHandledEventType rejects unrelated Stripe events', () => {
  for (const type of ['payment_intent.created', 'customer.created', 'radar.early_fraud_warning.created']) {
    expect(isHandledEventType(type)).toBe(false)
  }
})

test('isHandledEventType is exact, not prefix based', () => {
  expect(isHandledEventType('customer.subscription')).toBe(false)
  expect(isHandledEventType('customer.subscription.created.extra')).toBe(false)
})

test('isHandledEventType rejects an empty string', () => {
  expect(isHandledEventType('')).toBe(false)
})

test('HANDLED_EVENT_TYPES has no duplicates', () => {
  expect(new Set(HANDLED_EVENT_TYPES).size).toBe(HANDLED_EVENT_TYPES.length)
})

// -- subscription state transitions ----------------------------------------------

test('subscriptionActionFor upserts on created and updated', () => {
  expect(subscriptionActionFor('customer.subscription.created')).toBe('upsert')
  expect(subscriptionActionFor('customer.subscription.updated')).toBe('upsert')
})

test('subscriptionActionFor cancels on deleted', () => {
  expect(subscriptionActionFor('customer.subscription.deleted')).toBe('cancel')
})

test('subscriptionActionFor ignores invoice and customer events', () => {
  expect(subscriptionActionFor('invoice.payment_succeeded')).toBe('ignore')
  expect(subscriptionActionFor('customer.updated')).toBe('ignore')
  expect(subscriptionActionFor('checkout.session.completed')).toBe('ignore')
})

test('subscriptionActionFor ignores unknown types rather than guessing', () => {
  expect(subscriptionActionFor('customer.subscription.paused')).toBe('ignore')
})

// -- organization resolution -----------------------------------------------------

test('organizationIdFromMetadata returns the org id', () => {
  expect(organizationIdFromMetadata({ orgId: 'org_abc' })).toBe('org_abc')
})

test('organizationIdFromMetadata trims whitespace', () => {
  expect(organizationIdFromMetadata({ orgId: '  org_abc  ' })).toBe('org_abc')
})

test('organizationIdFromMetadata returns null for missing metadata', () => {
  expect(organizationIdFromMetadata(null)).toBeNull()
  expect(organizationIdFromMetadata(undefined)).toBeNull()
  expect(organizationIdFromMetadata({})).toBeNull()
})

test('organizationIdFromMetadata returns null for an empty or blank orgId', () => {
  expect(organizationIdFromMetadata({ orgId: '' })).toBeNull()
  expect(organizationIdFromMetadata({ orgId: '   ' })).toBeNull()
})

// -- response shape --------------------------------------------------------------

test('webhookResult omits the duplicate flag for first deliveries', () => {
  const result = webhookResult(false)

  expect(result.received).toBe(true)
  expect(result.duplicate).toBeUndefined()
})

test('webhookResult flags duplicates', () => {
  const result = webhookResult(true)

  expect(result.received).toBe(true)
  expect(result.duplicate).toBe(true)
})
