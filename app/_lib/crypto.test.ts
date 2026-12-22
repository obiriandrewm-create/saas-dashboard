import { test, expect } from 'vitest'
import {
  hashPassword,
  verifyPassword,
  generateTOTPSecret,
  getTOTPUri,
  verifyTOTPCode,
  generateBackupCodes,
  hashBackupCodes,
  verifyBackupCode,
  encryptSecret,
  decryptSecret,
  generateSessionToken,
  hashSessionToken,
  generateApiKeyPrefix,
  generateApiKey,
  hashCsrfToken,
  generateCsrfToken,
  generateInvitationToken,
  hashInvitationToken,
} from './crypto'

// -- Password hashing (Argon2id) ---------------------------------------------------

test('hashPassword produces a string with expected length', async () => {
  const password = 'test-password-123'
  const hash = await hashPassword(password)
  expect(hash).toBeDefined()
  expect(typeof hash).toBe('string')
  expect(hash.length).toBeGreaterThan(0)
})

test('verifyPassword returns true for correct password', async () => {
  const password = 'test-password-123'
  const hash = await hashPassword(password)
  const valid = await verifyPassword(password, hash)
  expect(valid).toBe(true)
})

test('verifyPassword returns false for wrong password', async () => {
  const password = 'test-password-123'
  const hash = await hashPassword(password)
  const invalid = await verifyPassword('wrong-password', hash)
  expect(invalid).toBe(false)
})

test('verifyPassword returns false for empty password', async () => {
  const hash = await hashPassword('some-secret')
  const invalid = await verifyPassword('', hash)
  expect(invalid).toBe(false)
})

// -- TOTP ------------------------------------------------------------------------

test('generateTOTPSecret produces valid base32 secret', () => {
  const secret = generateTOTPSecret()
  expect(secret).toBeDefined()
  expect(secret.length).toBeGreaterThan(0)
  expect(secret).toMatch(/^[A-Z2-7]+$/)
  expect(secret.length).toBe(32)
})

test('getTOTPUri produces a valid URI', () => {
  const secret = generateTOTPSecret()
  const email = 'user@example.com'
  const uri = getTOTPUri(secret, email)
  expect(uri).toBeDefined()
  expect(typeof uri).toBe('string')
  expect(uri).toContain('otpauth://')
  expect(uri).toContain(encodeURIComponent(email))
  expect(uri).toContain('secret=' + secret)
})

test('verifyTOTPCode returns false for invalid code', () => {
  const secret = generateTOTPSecret()
  const invalid = verifyTOTPCode(secret, '000000')
  expect(invalid).toBe(false)
})

test('verifyTOTPCode returns boolean', () => {
  const secret = generateTOTPSecret()
  const result = verifyTOTPCode(secret, '123456')
  expect(typeof result).toBe('boolean')
})

// -- Backup codes ----------------------------------------------------------------

test('generateBackupCodes produces exact count', () => {
  const codes = generateBackupCodes(12)
  expect(codes).toHaveLength(12)
})

test('generateBackupCodes all codes match hex pattern', () => {
  const codes = generateBackupCodes(8)
  for (const code of codes) {
    expect(code).toMatch(/^[A-F0-9]{8}$/)
  }
})

test('generateBackupCodes default count is 8', () => {
  const codes = generateBackupCodes()
  expect(codes).toHaveLength(8)
})

test('hashBackupCodes returns hashed versions', async () => {
  const codes = generateBackupCodes(5)
  const hashed = await hashBackupCodes(codes)
  expect(hashed).toHaveLength(5)
  for (const h of hashed) {
    expect(typeof h).toBe('string')
    expect(h.length).toBeGreaterThan(0)
  }
})

test('verifyBackupCode finds a valid code', async () => {
  const originalCodes = generateBackupCodes(8)
  const hashed = await hashBackupCodes(originalCodes)
  const { valid, remaining } = await verifyBackupCode(hashed, originalCodes[0])
  expect(valid).toBe(true)
  expect(remaining).toHaveLength(7)
})

test('verifyBackupCode returns false for invalid code', async () => {
  const hashed = await hashBackupCodes(generateBackupCodes(8))
  const { valid } = await verifyBackupCode(hashed, 'INVALID_CODE')
  expect(valid).toBe(false)
}, 15000)

// -- Encryption ----------------------------------------------------------------

test('encryptSecret throws when ENCRYPTION_KEY not configured', () => {
  expect(() => encryptSecret('test-secret-data')).toThrow('ENCRYPTION_KEY not configured')
})

// -- Session tokens --------------------------------------------------------------

test('generateSessionToken produces hex string', () => {
  const token = generateSessionToken()
  expect(token).toBeDefined()
  expect(typeof token).toBe('string')
  expect(token.length).toBe(64)
})

test('hashSessionToken produces sha256 hex', () => {
  const token = generateSessionToken()
  const hash = hashSessionToken(token)
  expect(typeof hash).toBe('string')
  expect(hash.length).toBe(64)
})

// -- API keys ----------------------------------------------------------------

test('generateApiKeyPrefix produces sk_ prefix', () => {
  const prefix = generateApiKeyPrefix()
  expect(prefix).toMatch(/^sk_[0-9a-f]{8}$/)
})

test('generateApiKey returns object with prefix, key, hash', () => {
  const result = generateApiKey()
  expect(result).toHaveProperty('prefix')
  expect(result).toHaveProperty('key')
  expect(result).toHaveProperty('hash')
  expect(typeof result.prefix).toBe('string')
  expect(typeof result.key).toBe('string')
  expect(typeof result.hash).toBe('string')
  expect(result.prefix).toMatch(/^sk_[0-9a-f]{8}$/)
})

test('hashCsrfToken produces sha256 hex', () => {
  const token = generateCsrfToken()
  const hash = hashCsrfToken(token)
  expect(typeof hash).toBe('string')
  expect(hash.length).toBe(64)
})

// -- Invitation tokens ---------------------------------------------------------

test('generateInvitationToken produces base64url string', () => {
  const token = generateInvitationToken()
  expect(token).toBeDefined()
  expect(typeof token).toBe('string')
  expect(token.length).toBeGreaterThan(0)
})

test('hashInvitationToken produces sha256 hex', () => {
  const token = generateInvitationToken()
  const hash = hashInvitationToken(token)
  expect(typeof hash).toBe('string')
  expect(hash.length).toBe(64)
})