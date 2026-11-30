import { z } from 'zod'
import { db } from '@/lib/db'
import { handleError, ok, readJson } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
})

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!rateLimit(`newsletter:${ip}`, 10, 15 * 60 * 1000).allowed) {
      return ok({ success: true })
    }
    const body = await readJson(req, schema)
    await db.subscriber.upsert({
      where: { email: body.email },
      update: {},
      create: { email: body.email },
    })
    return ok({ success: true, message: 'You are on the list.' }, 201)
  } catch (err) {
    return handleError(err)
  }
}
