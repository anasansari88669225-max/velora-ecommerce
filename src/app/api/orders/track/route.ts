import { db } from '@/lib/db'
import { ApiError, handleError, ok } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

/**
 * GET /api/orders/track?number=VLR-2025-0001&email=...
 * Public order tracking. Returns limited data only (no full address),
 * requires both the order number AND the matching email.
 */
export async function GET(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!rateLimit(`track:${ip}`, 20, 60 * 1000).allowed) {
      throw new ApiError(429, 'Too many tracking requests. Please wait a minute.')
    }

    const url = new URL(req.url)
    const number = url.searchParams.get('number')?.trim().toUpperCase() ?? ''
    const email = url.searchParams.get('email')?.trim().toLowerCase() ?? ''
    if (!number || !email) throw new ApiError(422, 'Order number and email are both required.')

    const order = await db.order.findUnique({
      where: { orderNumber: number },
      include: { items: true },
    })
    if (!order || order.email !== email) {
      throw new ApiError(404, 'No order found with that number and email.')
    }

    return ok({
      orderNumber: order.orderNumber,
      status: order.status,
      placedAt: order.placedAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      totalCents: order.totalCents,
      itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
      items: order.items.map((i) => ({
        productName: i.productName,
        colorName: i.colorName,
        size: i.size,
        quantity: i.quantity,
      })),
      shippingTo: `${order.shippingCity}, ${order.shippingCountry}`,
      paymentMethod: order.paymentMethod,
    })
  } catch (err) {
    return handleError(err)
  }
}
