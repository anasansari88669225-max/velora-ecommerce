import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { handleError, ok, readJson } from '@/lib/api'

export const dynamic = 'force-dynamic'

// GET /api/admin/categories
export async function GET() {
  try {
    await requireAdmin()
    const categories = await db.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    })
    return ok({
      items: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl,
        productCount: c._count.products,
      })),
    })
  } catch (err) {
    return handleError(err)
  }
}

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  imageUrl: z.string().trim().max(500).optional().or(z.literal('')),
})

export async function POST(req: Request) {
  try {
    await requireAdmin()
    const body = await readJson(req, schema)
    const slug = body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    const existing = await db.category.findUnique({ where: { slug } })
    if (existing) return ok({ category: existing }, 200)

    const maxOrder = await db.category.findFirst({ orderBy: { sortOrder: 'desc' } })
    const category = await db.category.create({
      data: {
        name: body.name,
        slug,
        description: body.description || null,
        imageUrl: body.imageUrl || null,
        sortOrder: (maxOrder?.sortOrder ?? 0) + 1,
      },
    })
    return ok({ category }, 201)
  } catch (err) {
    return handleError(err)
  }
}
