import { ApiError, handleError, ok } from '@/lib/api'
import { getProductDetail } from '@/lib/services/catalog'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params
    const product = await getProductDetail(slug)
    if (!product) throw new ApiError(404, 'Product not found.')
    return ok(product)
  } catch (err) {
    return handleError(err)
  }
}
