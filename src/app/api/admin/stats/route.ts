import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { handleError, ok } from '@/lib/api'

export const dynamic = 'force-dynamic'

// GET /api/admin/stats - dashboard overview
export async function GET() {
  try {
    await requireAdmin()

    const [orders, products, lowStock, recentOrders, lowStockItems, customers, reviews] =
      await Promise.all([
        db.order.findMany({ where: { status: { not: 'CANCELLED' } }, select: { totalCents: true, status: true } }),
        db.product.count(),
        db.inventoryItem.count({ where: { stock: { lte: 3 } } }),
        db.order.findMany({
          orderBy: { placedAt: 'desc' },
          take: 6,
          include: { items: { select: { id: true } } },
        }),
        db.inventoryItem.findMany({
          where: { stock: { lte: 3 } },
          orderBy: { stock: 'asc' },
          take: 8,
          include: { variant: { include: { product: { select: { name: true, slug: true } } } } },
        }),
        db.user.count({ where: { role: 'CUSTOMER' } }),
        db.review.count(),
      ])

    const revenueCents = orders.reduce((s, o) => s + o.totalCents, 0)
    const statusBreakdown: Record<string, number> = {}
    for (const o of orders) statusBreakdown[o.status] = (statusBreakdown[o.status] ?? 0) + 1

    return ok({
      revenueCents,
      ordersCount: orders.length,
      productsCount: products,
      lowStockCount: lowStock,
      customersCount: customers,
      reviewsCount: reviews,
      statusBreakdown,
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        email: o.email,
        status: o.status,
        totalCents: o.totalCents,
        placedAt: o.placedAt.toISOString(),
        itemCount: o.items.length,
      })),
      lowStockItems: lowStockItems.map((i) => ({
        id: i.id,
        sku: i.sku,
        size: i.size,
        stock: i.stock,
        colorName: i.variant.colorName,
        productName: i.variant.product.name,
        productSlug: i.variant.product.slug,
      })),
    })
  } catch (err) {
    return handleError(err)
  }
}
