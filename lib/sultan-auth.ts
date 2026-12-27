import { createHmac, createHash, timingSafeEqual } from 'node:crypto'

export const SULTAN_COOKIE = 'sultan_admin_session'
const SESSION_SECONDS = 60 * 60 * 8

function secret() {
  return process.env.SULTAN_SESSION_SECRET || ''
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
  if (key.length < 32) throw new Error('SULTAN_SESSION_SECRET must be at least 32 characters')
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS
  const signature = createHmac('sha256', key).update(String(expires)).digest('base64url')
  return { value: `${expires}.${signature}`, maxAge: SESSION_SECONDS }
}

export function isValidAdminSession(value?: string) {
  const key = secret()
  if (!value || key.length < 32) return false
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
