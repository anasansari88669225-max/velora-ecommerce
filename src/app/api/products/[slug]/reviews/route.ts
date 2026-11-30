import { z } from 'zod'
import { db } from '@/lib/db'
import { getSessionUser, requireUser } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params
    const product = await db.product.findFirst({ where: { slug, status: 'ACTIVE' } })
    if (!product) throw new ApiError(404, 'Product not found.')
    const reviews = await db.review.findMany({
      where: { productId: product.id },
      orderBy: { createdAt: 'desc' },
    })
    return ok({
      items: reviews.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
      })),
    })
  } catch (err) {
    return handleError(err)
  }
}

const schema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().or(z.literal('')),
  comment: z.string().trim().min(2, 'Tell us a bit more').max(1000),
})

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!rateLimit(`review:${ip}`, 10, 10 * 60 * 1000).allowed) {
      throw new ApiError(429, 'You are posting reviews too quickly. Try again shortly.')
    }

    const user = await requireUser()
    const { slug } = await ctx.params
    const product = await db.product.findFirst({ where: { slug, status: 'ACTIVE' } })
    if (!product) throw new ApiError(404, 'Product not found.')

    const body = await readJson(req, schema)
    // one review per user per product: update their existing review
    const existing = await db.review.findFirst({
      where: { productId: product.id, userId: user.id },
    })
    const review = existing
      ? await db.review.update({
          where: { id: existing.id },
          data: {
            rating: body.rating,
            title: body.title || null,
            comment: body.comment,
            authorName: user.name,
          },
        })
      : await db.review.create({
          data: {
            productId: product.id,
            userId: user.id,
            authorName: user.name,
            rating: body.rating,
            title: body.title || null,
            comment: body.comment,
          },
        })

    return ok(
      {
        review: {
          id: review.id,
          authorName: review.authorName,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          createdAt: review.createdAt.toISOString(),
        },
      },
      201
    )
  } catch (err) {
    return handleError(err)
  }
}
