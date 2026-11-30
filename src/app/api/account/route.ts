import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { handleError, ok, readJson } from '@/lib/api'
import type { AddressView } from '@/lib/types'

export const dynamic = 'force-dynamic'

const toAddressView = (a: {
  id: string; label: string; fullName: string; phone: string; line1: string
  line2: string | null; city: string; state: string; postalCode: string
  country: string; isDefault: boolean
}): AddressView => ({ ...a, line2: a.line2 })

export async function GET() {
  try {
    const user = await requireUser()
    const addresses = await db.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    })
    return ok({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      addresses: addresses.map(toAddressView),
    })
  } catch (err) {
    return handleError(err)
  }
}

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
})

export async function PUT(req: Request) {
  try {
    const user = await requireUser()
    const body = await readJson(req, schema)
    await db.user.update({ where: { id: user.id }, data: { name: body.name } })
    return ok({ user: { id: user.id, name: body.name, email: user.email, role: user.role } })
  } catch (err) {
    return handleError(err)
  }
}
