import { test, expect } from 'vitest'
import {
  registerSchema,
  inviteSchema,
  normalizeEmail,
  organizationSlugFor,
  INVITABLE_ROLES,
} from './validation'

// -- registerSchema --------------------------------------------------------------

test('registerSchema accepts a well-formed registration', () => {
  const parsed = registerSchema.safeParse({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    password: 'correct-horse-battery',
  })

  expect(parsed.success).toBe(true)
})

test('registerSchema rejects a one-character name', () => {
  const parsed = registerSchema.safeParse({
    name: 'A',
    email: 'ada@example.com',
    password: 'correct-horse-battery',
  })

  expect(parsed.success).toBe(false)
})

test('registerSchema rejects a name longer than 100 characters', () => {
  const parsed = registerSchema.safeParse({
    name: 'a'.repeat(101),
    email: 'ada@example.com',
    password: 'correct-horse-battery',
  })

  expect(parsed.success).toBe(false)
})

test('registerSchema accepts a name of exactly 100 characters', () => {
  const parsed = registerSchema.safeParse({
    name: 'a'.repeat(100),
    email: 'ada@example.com',
    password: 'correct-horse-battery',
  })

  expect(parsed.success).toBe(true)
})

test('registerSchema rejects a malformed email', () => {
  for (const email of ['not-an-email', 'a@', '@example.com', 'a b@example.com']) {
    const parsed = registerSchema.safeParse({ name: 'Ada', email, password: 'longenough1' })
    expect(parsed.success, `expected ${email} to be rejected`).toBe(false)
  }
})

test('registerSchema rejects a password shorter than 8 characters', () => {
  const parsed = registerSchema.safeParse({
    name: 'Ada',
    email: 'ada@example.com',
    password: 'short12',
  })

  expect(parsed.success).toBe(false)
})

test('registerSchema accepts a password of exactly 8 characters', () => {
  const parsed = registerSchema.safeParse({
    name: 'Ada',
    email: 'ada@example.com',
    password: '12345678',
  })

  expect(parsed.success).toBe(true)
})

test('registerSchema rejects a password longer than 128 characters', () => {
  const parsed = registerSchema.safeParse({
    name: 'Ada',
    email: 'ada@example.com',
    password: 'a'.repeat(129),
  })

  expect(parsed.success).toBe(false)
})

test('registerSchema reports the offending field on failure', () => {
  const parsed = registerSchema.safeParse({ name: 'Ada', email: 'nope', password: '12345678' })

  expect(parsed.success).toBe(false)
  if (!parsed.success) {
    expect(parsed.error.flatten().fieldErrors.email).toBeDefined()
  }
})

// -- inviteSchema ----------------------------------------------------------------

test('inviteSchema accepts an email with no role', () => {
  const parsed = inviteSchema.safeParse({ email: 'new@example.com' })

  expect(parsed.success).toBe(true)
  if (parsed.success) expect(parsed.data.role).toBeUndefined()
})

test('inviteSchema accepts each invitable role', () => {
  for (const role of INVITABLE_ROLES) {
    const parsed = inviteSchema.safeParse({ email: 'new@example.com', role })
    expect(parsed.success, `expected role ${role} to be accepted`).toBe(true)
  }
})

test('inviteSchema rejects an unknown role', () => {
  const parsed = inviteSchema.safeParse({ email: 'new@example.com', role: 'SUPERUSER' })
  expect(parsed.success).toBe(false)
})

test('inviteSchema rejects a malformed email', () => {
  const parsed = inviteSchema.safeParse({ email: 'new-at-example' })
  expect(parsed.success).toBe(false)
})

test('INVITABLE_ROLES covers all four membership roles', () => {
  expect([...INVITABLE_ROLES].sort()).toEqual(['ADMIN', 'MEMBER', 'OWNER', 'VIEWER'])
})

// -- normalizeEmail --------------------------------------------------------------

test('normalizeEmail lowercases mixed-case input', () => {
  expect(normalizeEmail('Ada@Example.COM')).toBe('ada@example.com')
})

test('normalizeEmail trims surrounding whitespace', () => {
  expect(normalizeEmail('  ada@example.com  ')).toBe('ada@example.com')
})

test('normalizeEmail is idempotent', () => {
  const once = normalizeEmail('  Ada@Example.COM ')
  expect(normalizeEmail(once)).toBe(once)
})

// -- organizationSlugFor ---------------------------------------------------------

test('organizationSlugFor builds <local-part>-<timestamp>', () => {
  expect(organizationSlugFor('ada@example.com', 1797856557000)).toBe('ada-1797856557000')
})

test('organizationSlugFor lowercases the local part', () => {
  expect(organizationSlugFor('Ada.Lovelace@example.com', 42)).toBe('ada.lovelace-42')
})

test('organizationSlugFor keeps dots and plus tags in the local part', () => {
  expect(organizationSlugFor('ada+test@example.com', 7)).toBe('ada+test-7')
})

test('organizationSlugFor strips the domain', () => {
  expect(organizationSlugFor('ada@example.com', 1)).not.toContain('example')
})
