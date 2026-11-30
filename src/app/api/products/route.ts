import { handleError, ok } from '@/lib/api'
import { listProducts, type ProductQuery } from '@/lib/services/catalog'

export const dynamic = 'force-dynamic'

function parseQuery(url: URL): ProductQuery {
  const p = url.searchParams
  const num = (key: string): number | undefined => {
    const v = p.get(key)
    if (v == null || v.trim() === '') return undefined
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  const text = (key: string, maxLength: number): string | undefined =>
    p.get(key)?.slice(0, maxLength) || undefined
  const moneyCents = (key: string): number | undefined => {
    const value = num(key)
    if (value == null || value < 0) return undefined
    const cents = Math.round(value * 100)
    return Number.isSafeInteger(cents) ? cents : undefined
  }
  const gender = p.get('gender')
  const sort = p.get('sort')

  return {
    q: text('q', 100),
    category: text('category', 80),
    gender: gender === 'MEN' || gender === 'WOMEN' || gender === 'UNISEX' ? gender : undefined,
    color: text('color', 80),
    size: text('size', 40),
    minPriceCents: moneyCents('minPrice'),
    maxPriceCents: moneyCents('maxPrice'),
    inStock: p.get('inStock') === 'true',
    sort:
      sort === 'price-asc' || sort === 'price-desc' || sort === 'best' || sort === 'name'
        ? sort
        : 'newest',
    page: num('page'),
    perPage: num('perPage'),
  }
}

export async function GET(req: Request) {
  try {
    const data = await listProducts(parseQuery(new URL(req.url)))
    return ok(data)
  } catch (err) {
    return handleError(err)
  }
}
