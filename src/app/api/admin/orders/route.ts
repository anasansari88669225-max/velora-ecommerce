import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { handleError, ok } from '@/lib/api'
import { orderInclude, toOrderView } from '@/lib/serialize'
import { ORDER_STATUSES } from '@/lib/constants'

export const dynamic = 'force-dynamic'

// GET /api/admin/orders?status=&q=&page=
export async function GET(req: Request) {
  try {
    await requireAdmin()
    const url = new URL(req.url)
    const status = url.searchParams.get('status') ?? ''
    const q = url.searchParams.get('q')?.trim() ?? ''
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1) || 1)
    const perPage = 20

    const where: Prisma.OrderWhereInput = {}
    if (status && ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) {
      where.status = status
    }
    if (q) {
      where.OR = [{ orderNumber: { contains: q } }, { email: { contains: q } }]
    }

    const [rows, total] = await Promise.all([
      db.order.findMany({
        where,
        include: orderInclude,
        orderBy: { placedAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      db.order.count({ where }),
    ])

    return ok({
      items: rows.map(toOrderView),
      total,
      page,
      perPage,
      pages: Math.max(1, Math.ceil(total / perPage)),
    })
  } catch (err) {
    return handleError(err)
  }
}
