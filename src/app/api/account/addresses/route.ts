import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { handleError, ok, readJson } from '@/lib/api'

export const dynamic = 'force-dynamic'

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  fullName: z.string().trim().min(2, 'Enter the full name').max(80),
  phone: z.string().trim().min(6, 'Enter a valid phone number').max(24),
  line1: z.string().trim().min(4, 'Enter the street address').max(120),
  line2: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'Enter the city').max(60),
  state: z.string().trim().min(2, 'Enter the state/province').max(60),
  postalCode: z.string().trim().min(3, 'Enter the postal code').max(12),
  country: z.string().trim().min(2, 'Enter the country').max(60),
  isDefault: z.boolean().optional(),
})

export async function POST(req: Request) {
  try {
    const user = await requireUser()
    const body = await readJson(req, addressSchema)

    const count = await db.address.count({ where: { userId: user.id } })
    const makeDefault = body.isDefault || count === 0
    if (makeDefault) {
      await db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } })
    }

    const address = await db.address.create({
      data: {
        userId: user.id,
        label: body.label,
        fullName: body.fullName,
        phone: body.phone,
        line1: body.line1,
        line2: body.line2 || null,
        city: body.city,
        state: body.state,
        postalCode: body.postalCode,
        country: body.country,
        isDefault: makeDefault,
      },
    })
    return ok({ address: { ...address, line2: address.line2 } }, 201)
  } catch (err) {
    return handleError(err)
  }
}
