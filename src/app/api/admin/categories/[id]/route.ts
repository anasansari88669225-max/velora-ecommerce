import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  imageUrl: z.string().trim().max(500).optional().or(z.literal('')),
})

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const category = await db.category.findUnique({ where: { id } })
    if (!category) throw new ApiError(404, 'Category not found.')
    const body = await readJson(req, schema)

    const updated = await db.category.update({
      where: { id },
      data: {
        name: body.name,
        description: body.description || null,
        imageUrl: body.imageUrl || null,
      },
    })
    return ok({ category: updated })
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const category = await db.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    })
    if (!category) throw new ApiError(404, 'Category not found.')
    if (category._count.products > 0) {
      throw new ApiError(409, `Cannot delete: ${category._count.products} products still use this category.`)
    }
    await db.category.delete({ where: { id } })
    return ok({ success: true })
  } catch (err) {
    return handleError(err)
  }
}
