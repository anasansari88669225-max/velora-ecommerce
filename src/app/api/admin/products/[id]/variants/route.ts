import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { productInclude, toProductDetail } from '@/lib/serialize'

export const dynamic = 'force-dynamic'

// POST /api/admin/products/:id/variants - add a color variant with sizes
const schema = z.object({
  colorName: z.string().trim().min(1).max(30),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #1A1A1D'),
  sizes: z
    .array(z.object({ size: z.string().trim().min(1).max(12), stock: z.number().int().min(0).max(9999) }))
    .min(1, 'Add at least one size'),
})

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const product = await db.product.findUnique({ where: { id } })
    if (!product) throw new ApiError(404, 'Product not found.')

    const body = await readJson(req, schema)
    const dupe = await db.productVariant.findFirst({
      where: { productId: product.id, colorName: body.colorName },
    })
    if (dupe) throw new ApiError(409, 'That color variant already exists.')

    const code3 = product.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'VLR'
    const existingSkus = new Set(
      (await db.inventoryItem.findMany({ select: { sku: true } })).map((i) => i.sku)
    )
    const inventoryRows = body.sizes.map((s) => {
      let sku = `VEL-${code3}-${body.colorName.slice(0, 3).toUpperCase()}-${s.size.replace(/\s+/g, '')}`
      let n = 2
      while (existingSkus.has(sku)) sku = `${sku}-${n++}`
      existingSkus.add(sku)
      return { size: s.size, stock: s.stock, sku }
    })

    await db.productVariant.create({
      data: {
        productId: product.id,
        colorName: body.colorName,
        colorHex: body.colorHex,
        inventory: { create: inventoryRows },
      },
    })

    const full = await db.product.findUnique({ where: { id: product.id }, include: productInclude })
    return ok(toProductDetail(full!), 201)
  } catch (err) {
    return handleError(err)
  }
}
