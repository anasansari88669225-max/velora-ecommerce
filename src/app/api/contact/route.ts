import { z } from 'zod'
import { db } from '@/lib/db'
import { handleError, ok, readJson } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  subject: z.string().trim().max(120).optional().or(z.literal('')),
  message: z.string().trim().min(10, 'Tell us a bit more (10+ characters)').max(2000),
})

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!rateLimit(`contact:${ip}`, 5, 15 * 60 * 1000).allowed) {
      return ok({ success: true, message: 'Message received.' }) // do not confirm rate-limited sends
    }
    const body = await readJson(req, schema)
    await db.contactMessage.create({
      data: {
        name: body.name,
        email: body.email,
        subject: body.subject || null,
        message: body.message,
      },
    })
    return ok({ success: true, message: 'Message received. We usually reply within one business day.' }, 201)
  } catch (err) {
    return handleError(err)
  }
}
