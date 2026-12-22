// Request-body schemas, extracted from the route handlers so the validation
// rules are testable without a database or a request object.

import { z } from 'zod'
import type { MembershipRole } from './authz'

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
})

export type RegisterInput = z.infer<typeof registerSchema>

export const INVITABLE_ROLES: readonly MembershipRole[] = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']

export const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']).optional(),
})

export type InviteInput = z.infer<typeof inviteSchema>

/** Emails are stored and compared lowercased everywhere. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Organization slugs are `<local-part>-<timestamp>`, lowercased. */
export function organizationSlugFor(email: string, timestamp: number): string {
  return `${normalizeEmail(email).split('@')[0]}-${timestamp}`.toLowerCase()
}
