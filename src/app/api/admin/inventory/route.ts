import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'

export const dynamic = 'force-dynamic'

// PUT /api/admin/inventory - bulk stock update
const schema = z.object({
  updates: z
    .array(
      z.object({
        inventoryItemId: z.string().min(1),
        stock: z.number().int().min(0).max(9999),
      })
    )
    .min(1, 'Nothing to update')
    .max(200),
})

export async function PUT(req: Request) {
  try {
    await requireAdmin()
    const body = await readJson(req, schema)

    let updated = 0
    await db.$transaction(async (tx) => {
      for (const u of body.updates) {
        const res = await tx.inventoryItem.updateMany({
          where: { id: u.inventoryItemId },
          data: { stock: u.stock },
        })
        updated += res.count
      }
    })

    if (updated === 0) throw new ApiError(404, 'No matching inventory items found.')
    return ok({ success: true, updated })
  } catch (err) {
    return handleError(err)
  }
}
