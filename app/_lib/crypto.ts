import { hash, verify } from '@node-rs/argon2'
import { authenticator } from 'otplib'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto'

// ============================================
// PASSWORD HASHING (Argon2id)
// ============================================

export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    memoryCost: 64 * 1024, // 64 MB
    timeCost: 3,           // 3 iterations
    parallelism: 4,        // 4 threads
    outputLen: 32,
  })
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await verify(hash, password)
  } catch {
    return false
  }
}

// ============================================
// TOTP (Time-based One-Time Password)
// ============================================

export function generateTOTPSecret(): string {
  return authenticator.generateSecret(20) // 160-bit secret
}

export function getTOTPUri(secret: string, email: string, issuer = 'SaaS Dashboard'): string {
  return authenticator.keyuri(email, issuer, secret)
}

export function verifyTOTPCode(secret: string, code: string): boolean {
  try {
    return authenticator.verify({ token: code, secret })
  } catch {
    return false
  }
}

// Generate backup codes (8 codes, 8 chars each)
export function generateBackupCodes(count = 8): string[] {
  const codes: string[] = []
  for (let i = 0; i < count; i++) {
    codes.push(randomBytes(4).toString('hex').toUpperCase())
  }
  return codes
}

export async function hashBackupCodes(codes: string[]): Promise<string[]> {
  return Promise.all(codes.map(code => hashPassword(code)))
}

export async function verifyBackupCode(hashedCodes: string[], code: string): Promise<{ valid: boolean; remaining: string[] }> {
  for (let i = 0; i < hashedCodes.length; i++) {
    if (await verifyPassword(code, hashedCodes[i])) {
      const remaining = [...hashedCodes]
      remaining.splice(i, 1)
      return { valid: true, remaining }
    }
  }
  return { valid: false, remaining: hashedCodes }
}

// ============================================
// ENVELOPE ENCRYPTION (AES-256-GCM for TOTP secrets)
// ============================================

interface EncryptedData {
  ciphertext: string
  iv: string
  keyVersion: number
}

const AUTH_TAG_LENGTH = 16

function getEncryptionKey(): { key: Uint8Array; version: number } {
  const keyB64 = process.env.ENCRYPTION_KEY
  const version = parseInt(process.env.ENCRYPTION_KEY_VERSION || '1', 10)
  if (!keyB64) throw new Error('ENCRYPTION_KEY not configured')
  return { key: Uint8Array.from(Buffer.from(keyB64, 'base64')), version }
}

export function encryptSecret(plaintext: string): EncryptedData {
  const { key, version } = getEncryptionKey()
  if (key.length !== 32) throw new Error('ENCRYPTION_KEY must be 32 bytes')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const ciphertext = Buffer.concat([encrypted, cipher.getAuthTag()])
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: Buffer.from(iv).toString('base64'),
    keyVersion: version,
  }
}

export function decryptSecret(data: EncryptedData): string {
  const { key } = getEncryptionKey()
  const payload = Buffer.from(data.ciphertext, 'base64')
  const iv = Buffer.from(data.iv, 'base64')
  const tag = payload.subarray(payload.length - AUTH_TAG_LENGTH)
  const ciphertext = payload.subarray(0, payload.length - AUTH_TAG_LENGTH)
  const decipher = createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
}

// ============================================
// SESSION TOKENS
// ============================================

export function generateSessionToken(): string {
  return randomBytes(32).toString('hex')
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function generateApiKeyPrefix(): string {
  return `sk_${randomBytes(4).toString('hex')}`
}

export function generateApiKey(): { prefix: string; key: string; hash: string } {
  const prefix = generateApiKeyPrefix()
  const key = `${prefix}_${randomBytes(24).toString('base64url')}`
  const hash = createHash('sha256').update(key).digest('hex')
  return { prefix, key, hash }
}

// ============================================
// INVITATION TOKENS
// ============================================

export function generateInvitationToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

// ============================================
// CSRF TOKENS
// ============================================

export function generateCsrfToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashCsrfToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}
