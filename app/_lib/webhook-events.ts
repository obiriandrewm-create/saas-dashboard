// Webhook delivery bookkeeping, extracted from the Stripe webhook route so the
// idempotency and dispatch rules can be tested without Stripe, Prisma or Redis.

/** How long a processed event id is remembered, in seconds (7 days). */
export const WEBHOOK_DEDUPE_TTL_SECONDS = 604_800

/** Redis key for a processed event id. */
export function webhookDedupeKey(eventId: string): string {
  return `webhook:${eventId}`
}

/**
 * The event types this app consumes. Anything else is acknowledged and ignored
 * so Stripe does not retry it.
 */
export const HANDLED_EVENT_TYPES = [
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.payment_succeeded',
  'invoice.payment_failed',
  'customer.updated',
  'checkout.session.completed',
] as const

export type HandledEventType = (typeof HANDLED_EVENT_TYPES)[number]

export function isHandledEventType(type: string): type is HandledEventType {
  return (HANDLED_EVENT_TYPES as readonly string[]).includes(type)
}

/** Where a subscription event should land in the local state machine. */
export type SubscriptionAction = 'upsert' | 'cancel' | 'ignore'

/**
 * Decide what a subscription event means for local state.
 * `deleted` cancels; `created`/`updated` upsert; everything else is ignored.
 */
export function subscriptionActionFor(type: string): SubscriptionAction {
  switch (type) {
    case 'customer.subscription.deleted':
      return 'cancel'
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      return 'upsert'
    default:
      return 'ignore'
  }
}

/** The organization an event belongs to, taken from Stripe metadata. */
export function organizationIdFromMetadata(
  metadata: Record<string, string> | null | undefined
): string | null {
  const orgId = metadata?.orgId?.trim()
  return orgId ? orgId : null
}

export interface WebhookResult {
  received: true
  duplicate?: true
}

/** Build the response body for a processed event. */
export function webhookResult(duplicate: boolean): WebhookResult {
  return duplicate ? { received: true, duplicate: true } : { received: true }
}
