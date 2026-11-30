// Shared API types used by both the client SPA and the backend routes.

export type Role = 'CUSTOMER' | 'ADMIN'

export type CategoryView = {
  id: string
  name: string
  slug: string
  description: string | null
  imageUrl: string | null
}

export type ProductSummary = {
  id: string
  slug: string
  name: string
  categoryName: string
  categorySlug: string
  gender: 'MEN' | 'WOMEN' | 'UNISEX'
  priceCents: number
  discountPct: number
  effectivePriceCents: number
  isNewArrival: boolean
  isBestSeller: boolean
  isFeatured: boolean
  ratingAvg: number
  ratingCount: number
  image: string | null
  inStock: boolean
  colors: string[]
}

export type SizeStock = { id: string; size: string; stock: number; sku: string }

export type VariantView = {
  id: string
  colorName: string
  colorHex: string
  totalStock: number
  sizes: SizeStock[]
}

export type ReviewView = {
  id: string
  authorName: string
  rating: number
  title: string | null
  comment: string
  createdAt: string
}

export type ProductDetail = ProductSummary & {
  brand: string
  categoryId: string
  status: string
  description: string
  details: string | null
  images: { url: string; alt: string | null }[]
  variants: VariantView[]
  reviews: ReviewView[]
}

export type ProductListResponse = {
  items: ProductSummary[]
  total: number
  page: number
  perPage: number
  pages: number
}

export type CartItemView = {
  id: string
  quantity: number
  quantityLimit: number
  unitPriceCents: number
  basePriceCents: number
  lineTotalCents: number
  productName: string
  productSlug: string
  colorName: string
  colorHex: string
  size: string
  sku: string
  image: string | null
  stock: number
  stockOk: boolean
}

export type CartView = {
  items: CartItemView[]
  itemCount: number
  subtotalCents: number
  discountCents: number
  shippingCents: number
  totalCents: number
}

export type OrderItemView = {
  id: string
  productName: string
  productSlug: string
  imageUrl: string | null
  colorName: string
  size: string
  sku: string
  unitPriceCents: number
  quantity: number
  lineTotalCents: number
}

export type OrderView = {
  id: string
  orderNumber: string
  status: string
  email: string
  paymentMethod: string
  placedAt: string
  updatedAt: string
  subtotalCents: number
  discountCents: number
  shippingCents: number
  totalCents: number
  shippingName: string
  shippingPhone: string
  shippingLine1: string
  shippingLine2: string | null
  shippingCity: string
  shippingState: string
  shippingPostalCode: string
  shippingCountry: string
  items: OrderItemView[]
}

export type UserView = {
  id: string
  name: string
  email: string
  role: Role
}

export type AddressView = {
  id: string
  label: string
  fullName: string
  phone: string
  line1: string
  line2: string | null
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
}

export type HomeReview = {
  id: string
  authorName: string
  rating: number
  title: string | null
  comment: string
  productName: string
  productSlug: string
}

export type HomeData = {
  newArrivals: ProductSummary[]
  featured: ProductSummary[]
  bestSellers: ProductSummary[]
  men: ProductSummary[]
  women: ProductSummary[]
  reviews: HomeReview[]
}

export type Facets = {
  categories: { name: string; slug: string }[]
  colors: { colorName: string; colorHex: string }[]
  sizes: string[]
  priceMinCents: number
  priceMaxCents: number
}

export type ChatProductCard = {
  slug: string
  name: string
  priceCents: number
  discountPct: number
  effectivePriceCents: number
  image: string | null
  colorName?: string | null
  size?: string | null
  stock?: number | null
}

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

export type ChatResponse = {
  reply: string
  products: ChatProductCard[]
  toolsUsed: string[]
  degraded: boolean
  inventoryStatus: 'verified' | 'unverified' | 'not_checked'
}
