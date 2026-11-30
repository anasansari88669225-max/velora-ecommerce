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
    const body = await readJson(req, schema)

    const updated = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } })
      if (!order) throw new ApiError(404, 'Order not found.')
      if (body.status === order.status) {
        const unchanged = await tx.order.findUnique({ where: { id }, include: orderInclude })
        if (!unchanged) throw new ApiError(404, 'Order not found.')
        return unchanged
      }

      const transition = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status: body.status },
      })
      if (transition.count === 0) {
        const latest = await tx.order.findUnique({ where: { id }, include: orderInclude })
        if (!latest) throw new ApiError(404, 'Order not found.')
        if (latest.status === body.status) return latest
        throw new ApiError(409, 'Order status changed. Refresh and try again.')
      }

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
      const updatedOrder = await tx.order.findUnique({ where: { id }, include: orderInclude })
      if (!updatedOrder) throw new ApiError(404, 'Order not found.')
      return updatedOrder
    })

    return ok(toOrderView(updated))
  } catch (err) {
    return handleError(err)
  }
}
