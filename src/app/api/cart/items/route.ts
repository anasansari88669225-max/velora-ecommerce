import { z } from 'zod'
import { handleError, ok, readJson } from '@/lib/api'
import { addToCart } from '@/lib/services/cart'

export const dynamic = 'force-dynamic'

const schema = z.object({
  inventoryItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(10).default(1),
})

export async function POST(req: Request) {
  try {
    const body = await readJson(req, schema)
    const cart = await addToCart(body.inventoryItemId, body.quantity)
    return ok(cart, 201)
  } catch (err) {
    return handleError(err)
  }
}
