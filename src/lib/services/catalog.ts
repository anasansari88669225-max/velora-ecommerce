import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { productInclude, toProductDetail, toProductSummary } from '@/lib/serialize'
import type { Facets, HomeData, ProductListResponse, ProductSummary } from '@/lib/types'
import { ALL_SIZES } from '@/lib/constants'

export type ProductQuery = {
  q?: string
  category?: string
  gender?: 'MEN' | 'WOMEN' | 'UNISEX'
  color?: string
  size?: string
  minPriceCents?: number
  maxPriceCents?: number
  inStock?: boolean
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'best' | 'name'
  page?: number
  perPage?: number
}

function buildWhere(params: ProductQuery): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ status: 'ACTIVE' }]

  if (params.q) {
    and.push({
      OR: [{ name: { contains: params.q } }, { description: { contains: params.q } }],
    })
  }
  if (params.category) and.push({ category: { slug: params.category } })
  if (params.gender === 'MEN') and.push({ gender: { in: ['MEN', 'UNISEX'] } })
  else if (params.gender === 'WOMEN') and.push({ gender: { in: ['WOMEN', 'UNISEX'] } })
  if (params.color) and.push({ variants: { some: { colorName: { contains: params.color } } } })
  if (params.size) {
    and.push({
      variants: { some: { inventory: { some: { size: params.size, stock: { gt: 0 } } } } },
    })
  }
  if (params.inStock) {
    and.push({ variants: { some: { inventory: { some: { stock: { gt: 0 } } } } } })
  }
  if (params.minPriceCents != null || params.maxPriceCents != null) {
    const range: { gte?: number; lte?: number } = {}
    if (params.minPriceCents != null) range.gte = params.minPriceCents
    if (params.maxPriceCents != null) range.lte = params.maxPriceCents
    and.push({ effectivePriceCents: range })
  }
  return { AND: and }
}

function buildOrder(sort: ProductQuery['sort']): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case 'price-asc':
      return [{ effectivePriceCents: 'asc' }]
    case 'price-desc':
      return [{ effectivePriceCents: 'desc' }]
    case 'best':
      return [{ isBestSeller: 'desc' }, { createdAt: 'desc' }]
    case 'name':
      return [{ name: 'asc' }]
    default:
      return [{ createdAt: 'desc' }]
  }
}

export async function listProducts(params: ProductQuery): Promise<ProductListResponse> {
  const requestedPage = Number.isSafeInteger(params.page) ? params.page! : 1
  const requestedPerPage = Number.isSafeInteger(params.perPage) ? params.perPage! : 12
  const perPage = Math.min(48, Math.max(1, requestedPerPage))
  const where = buildWhere(params)
  const total = await db.product.count({ where })
  const pages = Math.max(1, Math.ceil(total / perPage))
  const page = Math.min(pages, Math.max(1, requestedPage))

  const rows = await db.product.findMany({
    where,
    include: productInclude,
    orderBy: buildOrder(params.sort),
    skip: (page - 1) * perPage,
    take: perPage,
  })

  return {
    items: rows.map(toProductSummary),
    total,
    page,
    perPage,
    pages,
  }
}

export async function getProductDetail(slug: string) {
  const product = await db.product.findFirst({
    where: { slug, status: 'ACTIVE' },
    include: productInclude,
  })
  return product ? toProductDetail(product) : null
}

export async function getRelatedProducts(slug: string, take = 4): Promise<ProductSummary[]> {
  const product = await db.product.findUnique({ where: { slug } })
  if (!product) return []
  const rows = await db.product.findMany({
    where: {
      categoryId: product.categoryId,
      status: 'ACTIVE',
      id: { not: product.id },
      variants: { some: { inventory: { some: { stock: { gt: 0 } } } } },
    },
    include: productInclude,
    orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }],
    take,
  })
  return rows.map(toProductSummary)
}

export async function getHomeData(): Promise<HomeData> {
  const base = { status: 'ACTIVE' as const }
  const [newRows, featuredRows, bestRows, menRows, womenRows, reviewRows] = await Promise.all([
    db.product.findMany({ where: { ...base, isNewArrival: true }, include: productInclude, orderBy: { createdAt: 'desc' }, take: 4 }),
    db.product.findMany({ where: { ...base, isFeatured: true }, include: productInclude, orderBy: { createdAt: 'desc' }, take: 4 }),
    db.product.findMany({ where: { ...base, isBestSeller: true }, include: productInclude, orderBy: { createdAt: 'desc' }, take: 4 }),
    db.product.findMany({ where: { ...base, gender: { in: ['MEN', 'UNISEX'] } }, include: productInclude, orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }], take: 4 }),
    db.product.findMany({ where: { ...base, gender: { in: ['WOMEN', 'UNISEX'] } }, include: productInclude, orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }], take: 4 }),
    db.review.findMany({
      where: { rating: { gte: 5 }, product: { status: 'ACTIVE' } },
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: { product: { select: { name: true, slug: true } } },
    }),
  ])

  return {
    newArrivals: newRows.map(toProductSummary),
    featured: featuredRows.map(toProductSummary),
    bestSellers: bestRows.map(toProductSummary),
    men: menRows.map(toProductSummary),
    women: womenRows.map(toProductSummary),
    reviews: reviewRows.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      productName: r.product.name,
      productSlug: r.product.slug,
    })),
  }
}

export async function getFacets(): Promise<Facets> {
  const [categories, colorRows, sizeRows, agg] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { name: true, slug: true } }),
    db.productVariant.findMany({
      where: { product: { status: 'ACTIVE' } },
      distinct: ['colorName'],
      select: { colorName: true, colorHex: true },
    }),
    db.inventoryItem.findMany({
      where: { variant: { product: { status: 'ACTIVE' } } },
      distinct: ['size'],
      select: { size: true },
    }),
    db.product.aggregate({
      where: { status: 'ACTIVE' },
      _min: { effectivePriceCents: true },
      _max: { effectivePriceCents: true },
    }),
  ])

  const colors = colorRows.sort((a, b) => a.colorName.localeCompare(b.colorName))
  const sizes = sizeRows.map((s) => s.size).sort((a, b) => ALL_SIZES.indexOf(a) - ALL_SIZES.indexOf(b))

  return {
    categories,
    colors,
    sizes,
    priceMinCents: agg._min.effectivePriceCents ?? 0,
    priceMaxCents: agg._max.effectivePriceCents ?? 0,
  }
}
