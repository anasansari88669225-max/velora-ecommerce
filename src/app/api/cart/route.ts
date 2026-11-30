import { handleError, ok } from '@/lib/api'
import { getCartView } from '@/lib/services/cart'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const cart = await getCartView()
    return ok(cart)
  } catch (err) {
    return handleError(err)
  }
}
