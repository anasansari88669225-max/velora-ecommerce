import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { ApiError, handleError, ok } from '@/lib/api'
import { orderInclude, toOrderView } from '@/lib/serialize'

export const dynamic = 'force-dynamic'

// GET /api/orders/:id - by order id or order number, ownership enforced
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser()
    const { id } = await ctx.params

    const order = await db.order.findFirst({
      where: { OR: [{ id }, { orderNumber: id.toUpperCase() }] },
      include: orderInclude,
    })

    // ownership check: never leak other customers' orders (404, not 403)
    if (!order || (order.userId !== user.id && order.email !== user.email)) {
      throw new ApiError(404, 'Order not found.')
    }
    return ok(toOrderView(order))
  } catch (err) {
    return handleError(err)
  }
}
