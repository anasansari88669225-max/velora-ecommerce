import { z } from 'zod'
import { db } from '@/lib/db'
import { createSession, hashPassword } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'
import type { UserView } from '@/lib/types'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72)
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
})

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!rateLimit(`register:${ip}`, 10, 15 * 60 * 1000).allowed) {
      throw new ApiError(429, 'Too many attempts. Please try again in a few minutes.')
    }

    const body = await readJson(req, schema)
    const existing = await db.user.findUnique({ where: { email: body.email } })
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.')
    }

    const user = await db.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash: await hashPassword(body.password),
        role: 'CUSTOMER', // server decides roles; never trusts client input
      },
    })

    await createSession({ id: user.id, email: user.email, name: user.name, role: 'CUSTOMER' })
    const view: UserView = { id: user.id, name: user.name, email: user.email, role: 'CUSTOMER' }
    return ok(view, 201)
  } catch (err) {
    return handleError(err)
  }
}
