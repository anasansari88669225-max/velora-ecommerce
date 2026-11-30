import { Prisma } from '@prisma/client'
import type {
  CartItemView,
  CartView,
  OrderView,
  ProductDetail,
  ProductSummary,
  VariantView,
} from '@/lib/types'
import { FREE_SHIPPING_THRESHOLD_CENTS, MAX_QTY_PER_ITEM, SHIPPING_CENTS } from '@/lib/constants'

// ---------- product includes ----------

export const productInclude = {
  category: true,
  images: { orderBy: { sortOrder: 'asc' } },
  variants: { include: { inventory: true } },
  reviews: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.ProductInclude

export type ProductFull = Prisma.ProductGetPayload<{ include: typeof productInclude }>

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function toProductSummary(p: ProductFull): ProductSummary {
  const inStock = p.variants.some((v) => v.inventory.some((i) => i.stock > 0))
  const ratingCount = p.reviews.length
  const ratingAvg = ratingCount
    ? round1(p.reviews.reduce((s, r) => s + r.rating, 0) / ratingCount)
    : 0
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    gender: p.gender as ProductSummary['gender'],
    priceCents: p.priceCents,
    discountPct: p.discountPct,
    effectivePriceCents: p.effectivePriceCents,
    isNewArrival: p.isNewArrival,
    isBestSeller: p.isBestSeller,
    isFeatured: p.isFeatured,
    ratingAvg,
    ratingCount,
    image: p.images[0]?.url ?? null,
    inStock,
    colors: p.variants.map((v) => v.colorName),
  }
}

export function toVariantView(v: ProductFull['variants'][number]): VariantView {
  const sizes = v.inventory
    .map((i) => ({ id: i.id, size: i.size, stock: i.stock, sku: i.sku }))
    .sort((a, b) => {
      const order = ['S', 'M', 'L', 'XL', 'XXL', 'One Size']
      return order.indexOf(a.size) - order.indexOf(b.size)
    })
  return {
    id: v.id,
    colorName: v.colorName,
    colorHex: v.colorHex,
    totalStock: sizes.reduce((s, x) => s + x.stock, 0),
    sizes,
  }
}

export function toProductDetail(p: ProductFull): ProductDetail {
  return {
    ...toProductSummary(p),
    brand: p.brand,
    categoryId: p.categoryId,
    status: p.status,
    description: p.description,
    details: p.details,
    images: p.images.map((i) => ({ url: i.url, alt: i.alt })),
    variants: p.variants.map(toVariantView),
    reviews: p.reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
  }
}

// ---------- cart ----------

export const cartInclude = {
  items: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      inventoryItem: {
        include: {
          variant: {
            include: {
              product: {
                include: { images: { orderBy: { sortOrder: 'asc' as const }, take: 1 } },
              },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.CartInclude

export type CartFull = Prisma.CartGetPayload<{ include: typeof cartInclude }>

export function toCartItemView(item: CartFull['items'][number]): CartItemView {
  const { inventoryItem } = item
  const product = inventoryItem.variant.product
  const unit = inventoryItem.priceCents ?? product.effectivePriceCents
  return {
    id: item.id,
    quantity: item.quantity,
    quantityLimit: Math.max(1, Math.min(MAX_QTY_PER_ITEM, inventoryItem.stock)),
    unitPriceCents: unit,
    basePriceCents: product.priceCents,
    lineTotalCents: unit * item.quantity,
    productName: product.name,
    productSlug: product.slug,
    colorName: inventoryItem.variant.colorName,
    colorHex: inventoryItem.variant.colorHex,
    size: inventoryItem.size,
    sku: inventoryItem.sku,
    image: product.images[0]?.url ?? null,
    stock: inventoryItem.stock,
    stockOk: inventoryItem.stock >= item.quantity,
  }
}

export function toCartView(cart: CartFull | null): CartView {
  const items = cart?.items.map(toCartItemView) ?? []
  const subtotalCents = items.reduce((s, i) => s + i.basePriceCents * i.quantity, 0)
  const effectiveSubtotal = items.reduce((s, i) => s + i.lineTotalCents, 0)
  const discountCents = subtotalCents - effectiveSubtotal
  const shippingCents =
    items.length === 0 || effectiveSubtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_CENTS
  return {
    items,
    itemCount: items.reduce((s, i) => s + i.quantity, 0),
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: effectiveSubtotal + shippingCents,
  }
}

// ---------- order ----------

export const orderInclude = {
  items: true,
} satisfies Prisma.OrderInclude

export type OrderFull = Prisma.OrderGetPayload<{ include: typeof orderInclude }>

export function toOrderView(o: OrderFull): OrderView {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    email: o.email,
    paymentMethod: o.paymentMethod,
    placedAt: o.placedAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    subtotalCents: o.subtotalCents,
    discountCents: o.discountCents,
    shippingCents: o.shippingCents,
    totalCents: o.totalCents,
    shippingName: o.shippingName,
    shippingPhone: o.shippingPhone,
    shippingLine1: o.shippingLine1,
    shippingLine2: o.shippingLine2,
    shippingCity: o.shippingCity,
    shippingState: o.shippingState,
    shippingPostalCode: o.shippingPostalCode,
    shippingCountry: o.shippingCountry,
    items: o.items.map((i) => ({
      id: i.id,
      productName: i.productName,
      productSlug: i.productSlug,
      imageUrl: i.imageUrl,
      colorName: i.colorName,
      size: i.size,
      sku: i.sku,
      unitPriceCents: i.unitPriceCents,
      quantity: i.quantity,
      lineTotalCents: i.lineTotalCents,
    })),
  }
}
