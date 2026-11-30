import { z } from 'zod'
import { db } from '@/lib/db'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { getCartView, resolveCart } from '@/lib/services/cart'
import { MAX_QTY_PER_ITEM } from '@/lib/constants'

export const dynamic = 'force-dynamic'

const patchSchema = z.object({
  quantity: z.number().int().min(1).max(MAX_QTY_PER_ITEM),
})

async function loadOwnCartItem(cartId: string, itemId: string) {
  const item = await db.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: { select: { id: true } } },
  })
  if (!item || item.cartId !== cartId) {
    throw new ApiError(404, 'That item is not in your cart.')
  }
  return item
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    const cart = await resolveCart()
    const item = await loadOwnCartItem(cart.id, id)
    const body = await readJson(req, patchSchema)

    const inv = await db.inventoryItem.findUnique({ where: { id: item.inventoryItemId } })
    if (!inv || inv.stock < body.quantity) {
      throw new ApiError(409, `Only ${inv?.stock ?? 0} left in stock for this item.`)
    }

    await db.cartItem.update({ where: { id: item.id }, data: { quantity: body.quantity } })
    return ok(await getCartView())
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    const cart = await resolveCart()
    const item = await loadOwnCartItem(cart.id, id)
    await db.cartItem.delete({ where: { id: item.id } })
    return ok(await getCartView())
  } catch (err) {
    return handleError(err)
  }
}
