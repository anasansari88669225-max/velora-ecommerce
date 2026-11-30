import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { productInclude, toProductDetail } from '@/lib/serialize'

export const dynamic = 'force-dynamic'

const updateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  details: z.string().trim().max(2000).optional().or(z.literal('')),
  categoryId: z.string().min(1),
  priceCents: z.number().int().min(100).max(1_000_000),
  discountPct: z.number().int().min(0).max(90),
  gender: z.enum(['MEN', 'WOMEN', 'UNISEX']),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']),
  isFeatured: z.boolean(),
  isNewArrival: z.boolean(),
  isBestSeller: z.boolean(),
  images: z.array(z.string().trim().min(1)).max(8),
})

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const existing = await db.product.findUnique({ where: { id } })
    if (!existing) throw new ApiError(404, 'Product not found.')

    const body = await readJson(req, updateSchema)
    const category = await db.category.findUnique({ where: { id: body.categoryId } })
    if (!category) throw new ApiError(422, 'That category does not exist.')

    // replace images inside a transaction (delete + recreate keeps ordering clean)
    const updated = await db.$transaction(async (tx) => {
      await tx.productImage.deleteMany({ where: { productId: id } })
      const product = await tx.product.update({
        where: { id },
        data: {
          name: body.name,
          description: body.description,
          details: body.details || null,
          categoryId: body.categoryId,
          priceCents: body.priceCents,
          discountPct: body.discountPct,
          effectivePriceCents: Math.round((body.priceCents * (100 - body.discountPct)) / 100),
          gender: body.gender,
          status: body.status,
          isFeatured: body.isFeatured,
          isNewArrival: body.isNewArrival,
          isBestSeller: body.isBestSeller,
          images: {
            create: body.images.map((url, i) => ({ url, alt: `${body.name} - image ${i + 1}`, sortOrder: i })),
          },
        },
      })
      return product
    })

    const full = await db.product.findUnique({ where: { id: updated.id }, include: productInclude })
    return ok(toProductDetail(full!))
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const existing = await db.product.findUnique({ where: { id } })
    if (!existing) throw new ApiError(404, 'Product not found.')

    // order items keep their snapshot (inventoryItemId is set null), cart
    // items referencing this product's inventory are removed by cascade
    await db.product.delete({ where: { id } })
    return ok({ success: true })
  } catch (err) {
    return handleError(err)
  }
}
