import { test, expect } from 'vitest'
import { sendInvitationEmail, sendPasswordResetEmail, sendSecurityAlertEmail } from './email'

// -- Email -----------------------------------------------------------------------

test('sendInvitationEmail returns early when no Resend key', async () => {
  // Should not throw; gracefully skips when key missing
  await expect(
    sendInvitationEmail('test@example.com', 'Test Org', 'token123')
  ).resolves.toBeUndefined()
})

test('sendPasswordResetEmail returns early when no Resend key', async () => {
  await expect(
    sendPasswordResetEmail('test@example.com', 'token123')
  ).resolves.toBeUndefined()
})

test('sendSecurityAlertEmail returns early when no Resend key', async () => {
  await expect(
    sendSecurityAlertEmail('test@example.com', {
      type: 'test',
      message: 'test message',
      timestamp: new Date(),
    })
  ).resolves.toBeUndefined()
})