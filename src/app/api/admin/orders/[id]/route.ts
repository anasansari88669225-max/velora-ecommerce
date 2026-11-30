import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { orderInclude, toOrderView } from '@/lib/serialize'
import { ORDER_STATUSES } from '@/lib/constants'

export const dynamic = 'force-dynamic'

const schema = z.object({
  status: z.enum(ORDER_STATUSES),
})

// PATCH /api/admin/orders/:id - update order status (restocks on cancel)
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const order = await db.order.findUnique({ where: { id }, include: { items: true } })
    if (!order) throw new ApiError(404, 'Order not found.')

    const body = await readJson(req, schema)
    if (body.status === order.status) {
      return ok(toOrderView(order))
    }

    const updated = await db.$transaction(async (tx) => {
      if (body.status === 'CANCELLED' && order.status !== 'CANCELLED') {
        // return stock to inventory
        for (const item of order.items) {
          if (item.inventoryItemId) {
            await tx.inventoryItem.update({
              where: { id: item.inventoryItemId },
              data: { stock: { increment: item.quantity } },
            })
          }
        }
      }
      if (order.status === 'CANCELLED' && body.status !== 'CANCELLED') {
        // re-deduct stock; abort if insufficient
        for (const item of order.items) {
          if (!item.inventoryItemId) {
            throw new ApiError(409, 'Cannot un-cancel: an item no longer exists in inventory.')
          }
          const res = await tx.inventoryItem.updateMany({
            where: { id: item.inventoryItemId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          })
          if (res.count === 0) {
            throw new ApiError(409, `Cannot un-cancel: insufficient stock for ${item.productName} (${item.size}).`)
          }
        }
      }
      return tx.order.update({ where: { id: order.id }, data: { status: body.status }, include: orderInclude })
    })

    return ok(toOrderView(updated))
  } catch (err) {
    return handleError(err)
  }
}
