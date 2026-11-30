import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { productInclude, toProductDetail } from '@/lib/serialize'

export const dynamic = 'force-dynamic'

// GET /api/admin/products?q=&page= - full catalog for the admin table
export async function GET(req: Request) {
  try {
    await requireAdmin()
    const url = new URL(req.url)
    const q = url.searchParams.get('q')?.trim() ?? ''
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1) || 1)
    const perPage = 50

    const where = q ? { OR: [{ name: { contains: q } }, { slug: { contains: q } }] } : {}
    const [rows, total] = await Promise.all([
      db.product.findMany({
        where,
        include: productInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      db.product.count({ where }),
    ])

    return ok({
      items: rows.map(toProductDetail),
      total,
      page,
      perPage,
      pages: Math.max(1, Math.ceil(total / perPage)),
    })
  } catch (err) {
    return handleError(err)
  }
}

const createSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(120),
  description: z.string().trim().min(10, 'Description is required').max(2000),
  details: z.string().trim().max(2000).optional().or(z.literal('')),
  categoryId: z.string().min(1, 'Category is required'),
  priceCents: z.number().int().min(100, 'Price must be at least $1.00').max(1_000_000),
  discountPct: z.number().int().min(0).max(90).default(0),
  gender: z.enum(['MEN', 'WOMEN', 'UNISEX']),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']).default('ACTIVE'),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  images: z.array(z.string().trim().min(1)).max(8).default([]),
  variants: z
    .array(
      z.object({
        colorName: z.string().trim().min(1).max(30),
        colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #1A1A1D'),
        sizes: z
          .array(z.object({ size: z.string().trim().min(1).max(12), stock: z.number().int().min(0).max(9999) }))
          .min(1, 'Add at least one size'),
      })
    )
    .min(1, 'Add at least one color variant'),
})

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80)
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base
  let n = 2
  while (await db.product.findUnique({ where: { slug } })) {
    slug = `${base}-${n++}`
  }
  return slug
}

async function uniqueSku(items: { sku: string }[]): Promise<string[]> {
  const out: string[] = []
  for (const item of items) {
    let sku = item.sku
    let n = 2
    while (await db.inventoryItem.findUnique({ where: { sku } })) {
      sku = `${item.sku}-${n++}`
    }
    out.push(sku)
  }
  return out
}

export async function POST(req: Request) {
  try {
    await requireAdmin()
    const body = await readJson(req, createSchema)

    const category = await db.category.findUnique({ where: { id: body.categoryId } })
    if (!category) throw new ApiError(422, 'That category does not exist.')

    const code3 = body.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'VLR'
    const flatSkus = body.variants.flatMap((v) =>
      v.sizes.map(
        (s) => `VEL-${code3}-${v.colorName.slice(0, 3).toUpperCase()}-${s.size.replace(/\s+/g, '')}`
      )
    )
    const skus = await uniqueSku(flatSkus.map((sku) => ({ sku })))
    let skuIndex = 0

    const product = await db.product.create({
      data: {
        name: body.name,
        slug: await uniqueSlug(slugify(body.name)),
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
        variants: {
          create: body.variants.map((v) => ({
            colorName: v.colorName,
            colorHex: v.colorHex,
            inventory: {
              create: v.sizes.map((s) => ({
                size: s.size,
                stock: s.stock,
                sku: skus[skuIndex++] ?? `VEL-${code3}-${Date.now().toString().slice(-6)}-${s.size}`,
              })),
            },
          })),
        },
      },
      include: productInclude,
    })

    return ok(toProductDetail(product), 201)
  } catch (err) {
    return handleError(err)
  }
}
