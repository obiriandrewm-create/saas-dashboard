import { test, expect } from 'vitest'
import { authorizeMembership, isPrivilegedRole, PRIVILEGED_ROLES } from './authz'

const active = (role: string) => ({ role, status: 'ACTIVE' })

test('authorizeMembership accepts an active membership', () => {
  expect(authorizeMembership(active('MEMBER'))).toBe('ok')
})

test('authorizeMembership rejects a missing membership', () => {
  expect(authorizeMembership(null)).toBe('no-membership')
  expect(authorizeMembership(undefined)).toBe('no-membership')
})

test('authorizeMembership rejects a suspended membership by default', () => {
  expect(authorizeMembership({ role: 'OWNER', status: 'SUSPENDED' })).toBe('inactive')
})

test('authorizeMembership rejects a pending invitation membership', () => {
  expect(authorizeMembership({ role: 'MEMBER', status: 'PENDING' })).toBe('inactive')
})

test('authorizeMembership can be told to ignore status', () => {
  expect(authorizeMembership({ role: 'ADMIN', status: 'PENDING' }, { requireActive: false })).toBe('ok')
})

test('authorizeMembership enforces a role allowlist', () => {
  const roles = PRIVILEGED_ROLES

  expect(authorizeMembership(active('OWNER'), { roles })).toBe('ok')
  expect(authorizeMembership(active('ADMIN'), { roles })).toBe('ok')
  expect(authorizeMembership(active('MEMBER'), { roles })).toBe('insufficient-role')
  expect(authorizeMembership(active('VIEWER'), { roles })).toBe('insufficient-role')
})

test('authorizeMembership reports missing membership before insufficient role', () => {
  // A missing membership is a 403 for a different reason than a wrong role.
  expect(authorizeMembership(null, { roles: PRIVILEGED_ROLES })).toBe('no-membership')
})

test('authorizeMembership reports inactivity before insufficient role', () => {
  expect(
    authorizeMembership({ role: 'MEMBER', status: 'SUSPENDED' }, { roles: PRIVILEGED_ROLES })
  ).toBe('inactive')
})

test('authorizeMembership treats an empty role allowlist as deny-all', () => {
  expect(authorizeMembership(active('OWNER'), { roles: [] })).toBe('insufficient-role')
})

test('isPrivilegedRole accepts OWNER and ADMIN only', () => {
  expect(isPrivilegedRole('OWNER')).toBe(true)
  expect(isPrivilegedRole('ADMIN')).toBe(true)
  expect(isPrivilegedRole('MEMBER')).toBe(false)
  expect(isPrivilegedRole('VIEWER')).toBe(false)
})

test('isPrivilegedRole fails closed on null, undefined and empty strings', () => {
  expect(isPrivilegedRole(null)).toBe(false)
  expect(isPrivilegedRole(undefined)).toBe(false)
  expect(isPrivilegedRole('')).toBe(false)
})

test('isPrivilegedRole is case sensitive', () => {
  // Roles are enum values from the database, never free-form user input.
  expect(isPrivilegedRole('owner')).toBe(false)
  expect(isPrivilegedRole('Admin')).toBe(false)
})

test('PRIVILEGED_ROLES is exactly OWNER and ADMIN', () => {
  expect([...PRIVILEGED_ROLES]).toEqual(['OWNER', 'ADMIN'])
})
