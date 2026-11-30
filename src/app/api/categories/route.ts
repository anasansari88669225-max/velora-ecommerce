import { db } from '@/lib/db'
import { handleError, ok } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const categories = await db.category.findMany({ orderBy: { sortOrder: 'asc' } })
    return ok({
      items: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl,
      })),
    })
  } catch (err) {
    return handleError(err)
  }
}
