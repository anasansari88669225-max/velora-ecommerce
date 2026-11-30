import { z } from 'zod'
import { db } from '@/lib/db'
import { createSession, verifyPassword } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'
import type { UserView } from '@/lib/types'

export const dynamic = 'force-dynamic'

const schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!rateLimit(`login:${ip}`, 10, 15 * 60 * 1000).allowed) {
      throw new ApiError(429, 'Too many attempts. Please try again in a few minutes.')
    }

    const body = await readJson(req, schema)
    const user = await db.user.findUnique({ where: { email: body.email } })
    // Same error for unknown email and wrong password (no account enumeration)
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new ApiError(401, 'Invalid email or password.')
    }

    const role = user.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER'
    await createSession({ id: user.id, email: user.email, name: user.name, role })
    const view: UserView = { id: user.id, name: user.name, email: user.email, role }
    return ok(view)
  } catch (err) {
    return handleError(err)
  }
}
