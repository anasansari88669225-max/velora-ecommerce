import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'

export const dynamic = 'force-dynamic'

async function ownAddress(userId: string, id: string) {
  const address = await db.address.findUnique({ where: { id } })
  if (!address || address.userId !== userId) {
    throw new ApiError(404, 'Address not found.')
  }
  return address
}

const schema = z.object({
  label: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(24),
  line1: z.string().trim().min(4).max(120),
  line2: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  postalCode: z.string().trim().min(3).max(12),
  country: z.string().trim().min(2).max(60),
  isDefault: z.boolean().optional(),
})

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser()
    const { id } = await ctx.params
    const address = await ownAddress(user.id, id)
    const body = await readJson(req, schema)

    if (body.isDefault) {
      await db.address.updateMany({
        where: { userId: user.id, id: { not: address.id } },
        data: { isDefault: false },
      })
    }

    const updated = await db.address.update({
      where: { id: address.id },
      data: {
        label: body.label,
        fullName: body.fullName,
        phone: body.phone,
        line1: body.line1,
        line2: body.line2 || null,
        city: body.city,
        state: body.state,
        postalCode: body.postalCode,
        country: body.country,
        isDefault: body.isDefault ?? address.isDefault,
      },
    })
    return ok({ address: { ...updated, line2: updated.line2 } })
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser()
    const { id } = await ctx.params
    const address = await ownAddress(user.id, id)
    await db.address.delete({ where: { id: address.id } })

    // keep exactly one default if any remain
    if (address.isDefault) {
      const next = await db.address.findFirst({ where: { userId: user.id } })
      if (next) await db.address.update({ where: { id: next.id }, data: { isDefault: true } })
    }
    return ok({ success: true })
  } catch (err) {
    return handleError(err)
  }
}
