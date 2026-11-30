/**
 * VELORA AI shopping assistant - backend tool functions.
 *
 * SECURITY / GROUNDING RULES:
 * - The LLM never queries the database directly. It may only request one of
 *   these tools; the backend executes the query and returns verified results.
 * - Every tool returns only real database rows, so the assistant can never
 *   invent products, prices, colors, sizes, or stock.
 */
import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import type { ChatProductCard } from '@/lib/types'

type ToolData = { data: Record<string, unknown>; cards: ChatProductCard[] }
export type ToolResult = ToolData & { verified: boolean }

const fmt = (cents: number) => `$${(cents / 100).toFixed(2)}`

const cardInclude = {
  images: { orderBy: { sortOrder: 'asc' as const }, take: 1 },
  variants: { include: { inventory: true } },
} satisfies Prisma.ProductInclude

type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>

function totalStock(p: CardRow): number {
  return p.variants.reduce((s, v) => s + v.inventory.reduce((a, i) => a + i.stock, 0), 0)
}

function toCard(
  p: CardRow,
  colorName?: string | null,
  size?: string | null,
  stock?: number | null
): ChatProductCard {
  const stocked = p.variants.find((v) => v.inventory.some((i) => i.stock > 0))
  return {
    slug: p.slug,
    name: p.name,
    priceCents: p.priceCents,
    discountPct: p.discountPct,
    effectivePriceCents: p.effectivePriceCents,
    image: p.images[0]?.url ?? null,
    colorName: colorName ?? stocked?.colorName ?? p.variants[0]?.colorName ?? null,
    size: size ?? null,
    stock: stock ?? totalStock(p),
  }
}

/** Resolve a product from a loose name/slug (case-insensitive, best match). */
async function findProduct(term: string): Promise<CardRow | null> {
  const t = term.trim()
  if (!t) return null
  const slugified = t.toLowerCase().replace(/\s+/g, '-')
  const bySlug = await db.product.findFirst({
    where: { OR: [{ slug: slugified }, { slug: { contains: slugified } }], status: 'ACTIVE' },
    include: cardInclude,
  })
  if (bySlug) return bySlug

  const candidates = await db.product.findMany({
    where: { name: { contains: t }, status: 'ACTIVE' },
    include: cardInclude,
  })
  if (candidates.length === 0) return null
  const lower = t.toLowerCase()
  return (
    candidates.find((p) => p.name.toLowerCase() === lower) ??
    candidates.find((p) => p.name.toLowerCase().startsWith(lower)) ??
    [...candidates].sort((a, b) => a.name.length - b.name.length)[0]
  )
}

const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)) ? Number(v) : undefined

function logToolFailure(name: string, err: unknown): void {
  const error = err as { name?: unknown; code?: unknown }
  console.error('[chat-tool-failure]', {
    tool: name,
    errorName: typeof error?.name === 'string' ? error.name : 'UnknownError',
    errorCode: typeof error?.code === 'string' ? error.code : undefined,
  })
}

function failedToolResult(): ToolResult {
  return {
    data: { error: 'The inventory lookup failed. Do not guess - tell the customer you could not verify stock right now.' },
    cards: [],
    verified: false,
  }
}

const words = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)

export async function resolveProductForQuestion(
  message: string
): Promise<{ product?: string; candidates: string[]; verified: boolean }> {
  let products: { name: string }[]
  try {
    products = await db.product.findMany({
      where: { status: 'ACTIVE' },
      select: { name: true },
    })
  } catch (err) {
    logToolFailure('resolve_inventory_product', err)
    return { candidates: [], verified: false }
  }

  const messageWords = new Set(words(message))
  const matches = products
    .map((product) => {
      const productWords = words(product.name).filter((word) => word !== 'demo')
      const matchingWords = productWords.filter((word) => messageWords.has(word)).length
      return {
        product: product.name,
        matchingWords,
        score: productWords.length ? matchingWords / productWords.length : 0,
      }
    })
    .filter((match) => match.matchingWords >= 2 && match.score >= 0.6)
    .sort((a, b) => b.score - a.score)

  if (!matches.length) return { candidates: [], verified: true }

  const topMatches = matches.filter((match) => match.score === matches[0].score)
  if (topMatches.length > 1) {
    return { candidates: topMatches.slice(0, 3).map((match) => match.product), verified: true }
  }

  return { product: matches[0].product, candidates: [], verified: true }
}

/** Match only an unambiguous product name from the live catalog before fallback stock checks. */
export async function checkInventoryForQuestion(
  message: string,
  args: Record<string, unknown>
): Promise<ToolResult> {
  const match = await resolveProductForQuestion(message)
  if (!match.verified) return failedToolResult()
  if (!match.product) {
    return {
      data: {
        found: false,
        message: match.candidates.length
          ? 'I found multiple products that could match. Please choose one so I can check its stock.'
          : "I couldn't confidently identify the exact product. Please include its full product name so I can check its stock.",
        ...(match.candidates.length ? { closest_suggestions: match.candidates } : {}),
      },
      cards: [],
      verified: false,
    }
  }

  return executeTool('check_inventory', {
    product: match.product,
    ...(typeof args.color === 'string' ? { color: args.color } : {}),
    ...(typeof args.size === 'string' ? { size: args.size } : {}),
  })
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

async function searchProducts(args: Record<string, unknown>): Promise<ToolData> {
  const where: Prisma.ProductWhereInput = { status: 'ACTIVE' }
  const and: Prisma.ProductWhereInput[] = []

  const query = typeof args.query === 'string' && args.query.trim() ? args.query.trim() : undefined
  if (query) {
    and.push({ OR: [{ name: { contains: query } }, { description: { contains: query } }] })
  }
  const category = typeof args.category === 'string' ? args.category.trim() : ''
  if (category) {
    and.push({
      OR: [{ category: { slug: { contains: category.toLowerCase().replace(/\s+/g, '-') } } }, { category: { name: { contains: category } } }],
    })
  }
  const color = typeof args.color === 'string' ? args.color.trim() : ''
  if (color) and.push({ variants: { some: { colorName: { contains: color } } } })
  const size = typeof args.size === 'string' ? args.size.trim() : ''
  if (size) {
    and.push({ variants: { some: { inventory: { some: { size, stock: { gt: 0 } } } } } })
  }
  const gender = typeof args.gender === 'string' ? args.gender.trim().toUpperCase() : ''
  if (gender === 'MEN') and.push({ gender: { in: ['MEN', 'UNISEX'] } })
  else if (gender === 'WOMEN') and.push({ gender: { in: ['WOMEN', 'UNISEX'] } })

  const maxPrice = num(args.max_price)
  const minPrice = num(args.min_price)
  const range: { gte?: number; lte?: number } = {}
  if (maxPrice != null) range.lte = Math.round(maxPrice * 100)
  if (minPrice != null) range.gte = Math.round(minPrice * 100)
  if (maxPrice != null || minPrice != null) and.push({ effectivePriceCents: range })

  if (and.length) where.AND = and

  const limit = Math.min(6, Math.max(1, num(args.limit) ?? 4))
  const rows = await db.product.findMany({
    where,
    include: cardInclude,
    orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  })

  const products = rows.map((p) => {
    const stockedColors = p.variants.filter((v) => v.inventory.some((i) => i.stock > 0))
    const stockedSizes = Array.from(
      new Set(
        p.variants.flatMap((v) => v.inventory.filter((i) => i.stock > 0).map((i) => i.size))
      )
    )
    return {
      name: p.name,
      slug: p.slug,
      price: fmt(p.effectivePriceCents),
      on_sale: p.discountPct > 0 ? `${p.discountPct}% off (was ${fmt(p.priceCents)})` : undefined,
      available_colors: stockedColors.map((v) => v.colorName),
      sizes_in_stock: stockedSizes,
      total_stock: totalStock(p),
    }
  })

  return {
    data: { count: rows.length, products },
    cards: rows.map((p) => toCard(p)),
  }
}

async function getProductDetails(args: Record<string, unknown>): Promise<ToolData> {
  const term = String(args.product ?? '')
  const product = await findProduct(term)
  if (!product) return notFound(term)

  const colors = product.variants.map((v) => ({
    color: v.colorName,
    sizes: v.inventory
      .map((i) => ({ size: i.size, stock: i.stock }))
      .sort((a, b) => ['S', 'M', 'L', 'XL', 'XXL', 'One Size'].indexOf(a.size) - ['S', 'M', 'L', 'XL', 'XXL', 'One Size'].indexOf(b.size)),
  }))

  return {
    data: {
      name: product.name,
      slug: product.slug,
      category: product.categoryId,
      price: fmt(product.effectivePriceCents),
      on_sale: product.discountPct > 0 ? `${product.discountPct}% off (was ${fmt(product.priceCents)})` : undefined,
      description: product.description,
      colors,
      in_stock: totalStock(product) > 0,
    },
    cards: [toCard(product)],
  }
}

async function checkInventory(args: Record<string, unknown>): Promise<ToolData> {
  const term = String(args.product ?? '')
  const product = await findProduct(term)
  if (!product) return notFound(term)

  const color = typeof args.color === 'string' ? args.color.trim() : ''
  const size = typeof args.size === 'string' ? args.size.trim().toUpperCase() : ''

  if (color) {
    const variant =
      product.variants.find((v) => v.colorName.toLowerCase() === color.toLowerCase()) ??
      product.variants.find((v) => v.colorName.toLowerCase().includes(color.toLowerCase()))
    if (!variant) {
      return {
        data: {
          product: product.name,
          found: false,
          message: `We don't carry ${product.name} in ${color}.`,
          available_colors: product.variants.map((v) => v.colorName),
        },
        cards: [toCard(product)],
      }
    }
    if (size) {
      const inv = variant.inventory.find((i) => i.size.toUpperCase() === size)
      if (!inv) {
        return {
          data: {
            product: product.name,
            color: variant.colorName,
            found: false,
            message: `Size ${size} is not produced in this color. Available sizes in ${variant.colorName}: ${variant.inventory.map((i) => i.size).join(', ')}.`,
          },
          cards: [toCard(product, variant.colorName)],
        }
      }
      const alternatives =
        inv.stock > 0
          ? []
          : variant.inventory
              .filter((i) => i.stock > 0)
              .map((i) => ({ size: i.size, stock: i.stock }))
      return {
        data: {
          product: product.name,
          color: variant.colorName,
          size: inv.size,
          sku: inv.sku,
          in_stock: inv.stock > 0,
          stock: inv.stock,
          ...(inv.stock === 0 && alternatives.length > 0
            ? { note: `${variant.colorName} is sold out in ${inv.size}, but these sizes are in stock: ${alternatives.map((a) => `${a.size} (${a.stock})`).join(', ')}.` }
            : {}),
          ...(inv.stock === 0 && alternatives.length === 0
            ? { note: `The entire ${variant.colorName} colorway is currently sold out.` }
            : {}),
        },
        cards: [toCard(product, variant.colorName, inv.size, inv.stock)],
      }
    }
    // color only
    const sizes = variant.inventory.map((i) => ({ size: i.size, stock: i.stock }))
    return {
      data: {
        product: product.name,
        color: variant.colorName,
        sizes,
        in_stock: sizes.some((s) => s.stock > 0),
      },
      cards: [toCard(product, variant.colorName)],
    }
  }

  // no color specified: summary per color
  const summary = product.variants.map((v) => ({
    color: v.colorName,
    total_stock: v.inventory.reduce((a, i) => a + i.stock, 0),
    sold_out_sizes: v.inventory.filter((i) => i.stock === 0).map((i) => i.size),
  }))
  return {
    data: { product: product.name, colors: summary, in_stock: totalStock(product) > 0 },
    cards: [toCard(product)],
  }
}

async function getAvailableSizes(args: Record<string, unknown>): Promise<ToolData> {
  const term = String(args.product ?? '')
  const product = await findProduct(term)
  if (!product) return notFound(term)

  const color = typeof args.color === 'string' ? args.color.trim() : ''
  const target =
    color
      ? product.variants.find((v) => v.colorName.toLowerCase().includes(color.toLowerCase()))
      : undefined

  const sizes = (target ? [target] : product.variants).flatMap((v) =>
    v.inventory.map((i) => ({ color: v.colorName, size: i.size, stock: i.stock }))
  )
  const grouped = new Map<string, number>()
  for (const s of sizes) grouped.set(s.size, (grouped.get(s.size) ?? 0) + s.stock)

  return {
    data: {
      product: product.name,
      ...(target ? { color: target.colorName } : {}),
      sizes: Array.from(grouped.entries())
        .map(([size, stock]) => ({ size, stock, available: stock > 0 }))
        .sort((a, b) => ['S', 'M', 'L', 'XL', 'XXL', 'One Size'].indexOf(a.size) - ['S', 'M', 'L', 'XL', 'XXL', 'One Size'].indexOf(b.size)),
    },
    cards: [toCard(product, target?.colorName)],
  }
}

async function getAvailableColors(args: Record<string, unknown>): Promise<ToolData> {
  const term = String(args.product ?? '')
  const product = await findProduct(term)
  if (!product) return notFound(term)

  const colors = product.variants.map((v) => ({
    color: v.colorName,
    total_stock: v.inventory.reduce((a, i) => a + i.stock, 0),
  }))
  return {
    data: { product: product.name, colors },
    cards: [toCard(product)],
  }
}

async function getProductPrice(args: Record<string, unknown>): Promise<ToolData> {
  const term = String(args.product ?? '')
  const product = await findProduct(term)
  if (!product) return notFound(term)
  return {
    data: {
      product: product.name,
      current_price: fmt(product.effectivePriceCents),
      ...(product.discountPct > 0
        ? { discount: `${product.discountPct}% off the original ${fmt(product.priceCents)}` }
        : {}),
    },
    cards: [toCard(product)],
  }
}

async function recommendProducts(args: Record<string, unknown>): Promise<ToolData> {
  const and: Prisma.ProductWhereInput[] = [
    { status: 'ACTIVE' },
    { variants: { some: { inventory: { some: { stock: { gt: 0 } } } } } },
  ]
  const category = typeof args.category === 'string' ? args.category.trim() : ''
  if (category) {
    and.push({
      OR: [{ category: { slug: { contains: category.toLowerCase().replace(/\s+/g, '-') } } }, { category: { name: { contains: category } } }],
    })
  }
  const gender = typeof args.gender === 'string' ? args.gender.trim().toUpperCase() : ''
  if (gender === 'MEN') and.push({ gender: { in: ['MEN', 'UNISEX'] } })
  else if (gender === 'WOMEN') and.push({ gender: { in: ['WOMEN', 'UNISEX'] } })
  const maxPrice = num(args.max_price)
  if (maxPrice != null) and.push({ effectivePriceCents: { lte: Math.round(maxPrice * 100) } })

  const preference = typeof args.preference === 'string' ? args.preference.trim() : ''
  if (preference) {
    and.push({
      OR: [{ name: { contains: preference } }, { description: { contains: preference } }],
    })
  }

  const limit = Math.min(4, Math.max(1, num(args.limit) ?? 3))
  let rows = await db.product.findMany({
    where: { AND: and },
    include: cardInclude,
    orderBy: [{ isBestSeller: 'desc' }, { isNewArrival: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  })
  // If nothing matched the preference text, fall back to general in-stock picks.
  if (rows.length === 0 && preference) {
    rows = await db.product.findMany({
      where: { AND: and.filter((c) => !('OR' in c)) },
      include: cardInclude,
      orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    })
  }

  return {
    data: {
      count: rows.length,
      recommendations: rows.map((p) => ({
        name: p.name,
        price: fmt(p.effectivePriceCents),
        why: [p.isNewArrival ? 'new arrival' : null, p.isBestSeller ? 'best seller' : null, p.isFeatured ? 'featured' : null].filter(Boolean).join(', ') || 'in stock',
        available_colors: p.variants.filter((v) => v.inventory.some((i) => i.stock > 0)).map((v) => v.colorName),
      })),
    },
    cards: rows.map((p) => toCard(p)),
  }
}

async function notFound(term: string): Promise<ToolData> {
  const suggestions = await db.product.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { isBestSeller: 'desc' },
    take: 3,
    select: { name: true },
  })
  return {
    data: {
      found: false,
      message: `No product matches "${term}".`,
      closest_suggestions: suggestions.map((s) => s.name),
    },
    cards: [],
  }
}

// ---------------------------------------------------------------------------
// Registry + dispatcher
// ---------------------------------------------------------------------------

export const TOOL_DEFS = [
  {
    name: 'search_products',
    description:
      'Search the VELORA catalog. Use whenever the customer is looking for products by keywords, category (including Jeans), color, size, gender or budget.',
    parameters: {
      query: 'free-text search words (optional)',
      category: 'category name such as Hoodies, Jackets, Cargo Pants, Accessories (optional)',
      color: 'color name such as Black, Bone, Olive (optional)',
      size: 'size letter such as S, M, L, XL, XXL (optional)',
      max_price: 'maximum price in dollars, e.g. 50 (optional)',
      min_price: 'minimum price in dollars (optional)',
      gender: 'MEN, WOMEN or UNISEX (optional)',
      limit: 'max results, 1-6 (optional)',
    },
  },
  {
    name: 'get_product_details',
    description: 'Get full verified details for one product by name: price, colors, sizes and stock.',
    parameters: { product: 'exact product name, e.g. "Apex Oversized Hoodie"' },
  },
  {
    name: 'check_inventory',
    description:
      'Check real-time stock for a specific product, optionally a specific color and/or size. Always use this before telling a customer something is available.',
    parameters: {
      product: 'exact product name',
      color: 'color name (optional)',
      size: 'size letter such as XL (optional)',
    },
  },
  {
    name: 'get_available_sizes',
    description: 'List sizes and their stock for a product, optionally scoped to one color.',
    parameters: { product: 'exact product name', color: 'color name (optional)' },
  },
  {
    name: 'get_available_colors',
    description: 'List available colors and total stock for a product.',
    parameters: { product: 'exact product name' },
  },
  {
    name: 'get_product_price',
    description: 'Get the verified current price (and any active discount) for a product.',
    parameters: { product: 'exact product name' },
  },
  {
    name: 'recommend_products',
    description:
      'Recommend in-stock products, optionally filtered by category, budget, gender or a preference. Only ever recommends verified in-stock items.',
    parameters: {
      category: 'category name (optional)',
      max_price: 'budget in dollars (optional)',
      gender: 'MEN, WOMEN or UNISEX (optional)',
      preference: 'what the customer is after, e.g. "winter layers" (optional)',
    },
  },
] as const

export type ToolName = (typeof TOOL_DEFS)[number]['name']

const HANDLERS: Record<string, (args: Record<string, unknown>) => Promise<ToolData>> = {
  search_products: searchProducts,
  get_product_details: getProductDetails,
  check_inventory: checkInventory,
  get_available_sizes: getAvailableSizes,
  get_available_colors: getAvailableColors,
  get_product_price: getProductPrice,
  recommend_products: recommendProducts,
}

export async function executeTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const handler = HANDLERS[name]
  if (!handler) {
    return { data: { error: `Unknown tool "${name}".` }, cards: [], verified: false }
  }
  try {
    return { ...(await handler(args ?? {})), verified: true }
  } catch (err) {
    logToolFailure(name, err)
    return failedToolResult()
  }
}
