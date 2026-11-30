import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { ApiError } from '@/lib/api'

const DEVELOPMENT_SECRET = 'velora-dev-secret-change-me-in-production'
export const SESSION_COOKIE = 'velora_session'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

export function getSessionSecret(): Uint8Array {
  const configuredSecret = process.env.JWT_SECRET?.trim()
  if (!configuredSecret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be configured in production.')
    }
    return new TextEncoder().encode(DEVELOPMENT_SECRET)
  }
  if (
    configuredSecret.length < 32 ||
    configuredSecret === 'replace_with_your_long_random_secret_min_32_chars'
  ) {
    throw new Error('JWT_SECRET must be a non-placeholder value of at least 32 characters.')
  }
  return new TextEncoder().encode(configuredSecret)
}

export type SessionUser = {
  id: string
  email: string
  name: string
  role: 'CUSTOMER' | 'ADMIN'
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createSession(user: SessionUser): Promise<void> {
  const token = await new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSessionSecret())

  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function destroySession(): Promise<void> {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const secret = getSessionSecret()
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret)
    if (!payload.sub) return null
    return {
      id: payload.sub,
      email: String(payload.email ?? ''),
      name: String(payload.name ?? ''),
      role: (payload.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER'),
    }
  } catch {
    return null
  }
}

/** Throws 401 ApiError if not authenticated. Never trust client role claims. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) throw new ApiError(401, 'You must be signed in to do that.')
  return user
}

/** Throws 401/403 ApiError unless the caller is an admin (verified server-side). */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser()
  if (user.role !== 'ADMIN') throw new ApiError(403, 'Admin access required.')
  return user
}
