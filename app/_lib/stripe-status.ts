// Stripe -> internal status mapping, extracted from the webhook route so the
// payment state machine can be tested without Stripe, Prisma or Redis.

import type Stripe from 'stripe'

export type SubscriptionStatus =
  | 'TRIALING'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'CANCELED'
  | 'INCOMPLETE'
  | 'INCOMPLETE_EXPIRED'
  | 'PAUSED'
  | 'UNPAID'

export type InvoiceStatus = 'DRAFT' | 'OPEN' | 'PAID' | 'VOID' | 'UNCOLLECTIBLE'

const SUBSCRIPTION_STATUS_MAP: Record<string, SubscriptionStatus> = {
  trialing: 'TRIALING',
  active: 'ACTIVE',
  past_due: 'PAST_DUE',
  canceled: 'CANCELED',
  incomplete: 'INCOMPLETE',
  incomplete_expired: 'INCOMPLETE_EXPIRED',
  paused: 'PAUSED',
  unpaid: 'UNPAID',
}

const INVOICE_STATUS_MAP: Record<string, InvoiceStatus> = {
  draft: 'DRAFT',
  open: 'OPEN',
  paid: 'PAID',
  void: 'VOID',
  uncollectible: 'UNCOLLECTIBLE',
}

/**
 * Map a Stripe subscription status onto the local enum.
 * Unknown values fail closed to INCOMPLETE — never to ACTIVE.
 */
export function mapSubscriptionStatus(status: string): SubscriptionStatus {
  return SUBSCRIPTION_STATUS_MAP[status] ?? 'INCOMPLETE'
}

/**
 * Map a Stripe invoice status onto the local enum.
 * Unknown values fall back to OPEN, which keeps the invoice payable rather than
 * silently marking it PAID.
 */
export function mapInvoiceStatus(status: string | null | undefined): InvoiceStatus {
  return INVOICE_STATUS_MAP[status ?? ''] ?? 'OPEN'
}

/** The plan an organization reverts to when its subscription is deleted. */
export const PLAN_ON_CANCEL = 'FREE' as const

export type StripeCustomer = Stripe.Customer
