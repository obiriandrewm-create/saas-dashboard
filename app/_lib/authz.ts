// Role / membership authorization rules, extracted from the API routes so the
// decisions can be tested without a database or a Next.js request context.

export type MembershipRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

export interface MembershipLike {
  role: string
  status: string
}

/** Roles allowed to administer an organization. */
export const PRIVILEGED_ROLES: readonly MembershipRole[] = ['OWNER', 'ADMIN']

export type AuthzDecision =
  | 'ok'
  | 'no-membership'
  | 'inactive'
  | 'insufficient-role'

/**
 * Decide whether a membership grants access.
 *
 * Order matters: a missing membership is reported before an inactive one, and
 * the status check runs before the role check so a suspended OWNER is still
 * rejected. `requireActive` defaults to true — an inactive membership never
 * authorizes anything.
 */
export function authorizeMembership(
  membership: MembershipLike | null | undefined,
  options: { requireActive?: boolean; roles?: readonly string[] } = {}
): AuthzDecision {
  const { requireActive = true, roles } = options

  if (!membership) return 'no-membership'
  if (requireActive && membership.status !== 'ACTIVE') return 'inactive'
  if (roles && !roles.includes(membership.role)) return 'insufficient-role'
  return 'ok'
}

/** True when the role may administer the organization (members, invitations, audit logs). */
export function isPrivilegedRole(role: string | null | undefined): boolean {
  return role != null && PRIVILEGED_ROLES.includes(role as MembershipRole)
}
