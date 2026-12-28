import { createHmac, createHash, timingSafeEqual } from 'node:crypto'

export const SULTAN_COOKIE = 'sultan_admin_session'
const SESSION_SECONDS = 60 * 60 * 8

function secret() {
  const configured = process.env.SULTAN_SESSION_SECRET || ''
  if (configured.length >= 32) return configured

  // Local development convenience only. Production must use a dedicated secret.
  if (process.env.NODE_ENV !== 'production' && process.env.SULTAN_ADMIN_PASSWORD) {
    return createHash('sha256')
      .update('sultan-local-session:')
      .update(process.env.SULTAN_ADMIN_PASSWORD)
      .digest('hex')
  }
  return ''
}

export function isAdminAuthConfigured() {
  return Boolean(process.env.SULTAN_ADMIN_PASSWORD) && Boolean(secret())
}

export function isAdminPasswordValid(password: string) {
  const expected = process.env.SULTAN_ADMIN_PASSWORD || ''
  if (!expected || !password) return false
  const a = createHash('sha256').update(password).digest()
  const b = createHash('sha256').update(expected).digest()
  return timingSafeEqual(a, b)
}

export function createAdminSession() {
  const key = secret()
  if (!key) throw new Error('Sultan session secret is not configured')
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS
  const signature = createHmac('sha256', key).update(String(expires)).digest('base64url')
  return { value: `${expires}.${signature}`, maxAge: SESSION_SECONDS }
}

export function isValidAdminSession(value?: string) {
  const key = secret()
  if (!value || !key) return false
  const [expiresText, signature] = value.split('.')
  const expires = Number(expiresText)
  if (!Number.isSafeInteger(expires) || expires <= Math.floor(Date.now() / 1000) || !signature) return false
  const expected = createHmac('sha256', key).update(String(expires)).digest()
  let supplied: Buffer
  try {
    supplied = Buffer.from(signature, 'base64url')
  } catch {
    return false
  }
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}
