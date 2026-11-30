'use client'

import { useMemo } from 'react'
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { EmptyState, ProductGrid } from '@/components/velora/ui-bits'
import { buildQuery, navigate, useRoute } from '@/lib/router'
import { useFacets, useProducts } from '@/hooks/api'
import { formatPrice } from '@/lib/format'
import { cn } from '@/lib/utils'

type ShopMode = 'shop' | 'men' | 'women' | 'search'

function FilterPanel({
  query,
  facets,
  basePath,
}: {
  query: URLSearchParams
  facets: Awaited<ReturnType<typeof useFacets>['data']>
  basePath: string
}) {
  const setParam = (key: string, value: string | null) => {
    navigate(basePath + buildQuery(query, { [key]: value, page: null }))
  }
  const setMulti = (updates: Record<string, string | null>) => {
    navigate(basePath + buildQuery(query, { ...updates, page: null }))
  }

  const activeCategory = query.get('category')
  const activeColor = query.get('color')
  const activeSize = query.get('size')
  const activeMin = query.get('minPrice')
  const activeMax = query.get('maxPrice')

  const hasFilters = !!(activeCategory || activeColor || activeSize || activeMin || activeMax || query.get('q'))

  return (
    <div className="space-y-8">
      {hasFilters && (
        <button
          type="button"
          onClick={() => navigate(basePath)}
          className="text-xs uppercase tracking-widest text-accent hover:underline"
        >
          Clear all filters
        </button>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-3">Category</p>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setParam('category', null)}
            className={cn('text-left text-sm py-1.5 px-2 rounded-sm hover:bg-secondary', !activeCategory && 'text-accent font-semibold')}
          >
            All Products
          </button>
          {facets?.categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setParam('category', activeCategory === c.slug ? null : c.slug)}
              className={cn(
                'text-left text-sm py-1.5 px-2 rounded-sm hover:bg-secondary',
                activeCategory === c.slug && 'text-accent font-semibold'
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-3">Color</p>
        <div className="flex flex-wrap gap-2">
          {facets?.colors.map((c) => (
            <button
              key={c.colorName}
              type="button"
              title={c.colorName}
              aria-pressed={activeColor === c.colorName}
              onClick={() => setParam('color', activeColor === c.colorName ? null : c.colorName)}
              className={cn('size-8 rounded-full border-2 p-0.5 transition-all', activeColor === c.colorName ? 'border-accent' : 'border-border hover:border-muted-foreground')}
            >
              <span className="block size-full rounded-full border border-black/20" style={{ backgroundColor: c.colorHex }} />
              <span className="sr-only">{c.colorName}</span>
            </button>
          ))}
        </div>
        {activeColor && <p className="text-xs text-muted-foreground mt-2">Color: {activeColor}</p>}
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-3">Size</p>
        <div className="flex flex-wrap gap-2">
          {facets?.sizes.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={activeSize === s}
              onClick={() => setParam('size', activeSize === s ? null : s)}
              className={cn(
                'min-w-11 h-10 px-3 text-sm font-medium rounded-sm border transition-colors',
                activeSize === s ? 'border-accent text-accent bg-accent/10' : 'border-border hover:border-muted-foreground'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-3">Price</p>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            const min = (form.elements.namedItem('min') as HTMLInputElement).value
            const max = (form.elements.namedItem('max') as HTMLInputElement).value
            setMulti({ minPrice: min || null, maxPrice: max || null })
          }}
        >
          <div className="flex items-center gap-2">
            <input
              name="min"
              type="number"
              min={0}
              placeholder={String(Math.floor((facets?.priceMinCents ?? 0) / 100))}
              defaultValue={activeMin ?? ''}
              className="h-9 w-full rounded-sm border border-border bg-background px-2.5 text-sm"
              aria-label="Minimum price"
            />
            <span className="text-muted-foreground">-</span>
            <input
              name="max"
              type="number"
              min={0}
              placeholder={String(Math.ceil((facets?.priceMaxCents ?? 0) / 100))}
              defaultValue={activeMax ?? ''}
              className="h-9 w-full rounded-sm border border-border bg-background px-2.5 text-sm"
              aria-label="Maximum price"
            />
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {formatPrice(facets?.priceMinCents ?? 0)} - {formatPrice(facets?.priceMaxCents ?? 0)}
            </p>
            <Button type="submit" size="sm" variant="secondary" className="text-xs uppercase tracking-wider">
              Apply
            </Button>
          </div>
        </form>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-6">
        <label htmlFor="in-stock" className="text-sm">In stock only</label>
        <Switch
          id="in-stock"
          checked={query.get('inStock') === 'true'}
          onCheckedChange={(v) => setParam('inStock', v ? 'true' : null)}
        />
      </div>
    </div>
  )
}

export function ShopView({ mode }: { mode: ShopMode }) {
  const route = useRoute()
  const { data: facets } = useFacets()

  const basePath = mode === 'search' ? '/search' : mode === 'men' ? '/men' : mode === 'women' ? '/women' : '/shop'
  const query = route.query

  const params = useMemo(() => {
    const p: Record<string, string> = {}
    for (const key of ['q', 'category', 'color', 'size', 'minPrice', 'maxPrice', 'sort', 'page']) {
      const v = query.get(key)
      if (v) p[key] = v
    }
    if (query.get('inStock') === 'true') p.inStock = 'true'
    if (mode === 'men') p.gender = 'MEN'
    if (mode === 'women') p.gender = 'WOMEN'
    if (!p.perPage) p.perPage = '12'
    return p
  }, [query, mode])

  const { data, isLoading } = useProducts(params)

  const heading =
    mode === 'search'
      ? `Search${query.get('q') ? `: "${query.get('q')}"` : ''}`
      : mode === 'men'
        ? "Men's Collection"
        : mode === 'women'
          ? "Women's Collection"
          : 'Shop All'

  const eyebrow = mode === 'search' ? 'Results' : 'The Catalog'

  const page = data?.page ?? 1
  const pages = data?.pages ?? 1
  const total = data?.total ?? 0

  const goToPage = (p: number) => {
    navigate(basePath + buildQuery(query, { page: p > 1 ? p : null }))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      {/* heading + sort */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">{eyebrow}</p>
          <h1 className="headline text-3xl sm:text-4xl">{heading}</h1>
          <p className="text-sm text-muted-foreground mt-2">
            {isLoading ? 'Loading...' : `${total} ${total === 1 ? 'piece' : 'pieces'}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* mobile filter drawer */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="lg:hidden uppercase tracking-wider text-xs">
                <SlidersHorizontal className="size-3.5" /> Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 bg-background border-border overflow-y-auto">
              <SheetHeader className="border-b border-border">
                <SheetTitle className="headline text-lg text-left">Filters</SheetTitle>
              </SheetHeader>
              <div className="px-4 py-6">
                <FilterPanel query={query} facets={facets} basePath={basePath} />
              </div>
            </SheetContent>
          </Sheet>

          <Select
            value={query.get('sort') ?? 'newest'}
            onValueChange={(v) => navigate(basePath + buildQuery(query, { sort: v === 'newest' ? null : v, page: null }))}
          >
            <SelectTrigger className="w-[160px]" aria-label="Sort products">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="best">Best Sellers</SelectItem>
              <SelectItem value="price-asc">Price: Low to High</SelectItem>
              <SelectItem value="price-desc">Price: High to Low</SelectItem>
              <SelectItem value="name">Name A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* active query chip */}
      {query.get('q') && (
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1.5 text-sm">
          <span>Search: {query.get('q')}</span>
          <button type="button" aria-label="Clear search" onClick={() => navigate(basePath)}>
            <X className="size-3.5 text-muted-foreground hover:text-foreground" />
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-[240px_1fr] gap-10">
        <aside className="hidden lg:block" aria-label="Product filters">
          <FilterPanel query={query} facets={facets} basePath={basePath} />
        </aside>

        <div>
          {isLoading ? (
            <ProductGrid loading />
          ) : total === 0 ? (
            <EmptyState
              title="Nothing here yet"
              message="No pieces match those filters. Try loosening them — or ask our AI assistant to find something in stock."
              action={
                <Button className="uppercase tracking-wider" onClick={() => navigate(basePath)}>
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <>
              <ProductGrid products={data?.items} />
              {pages > 1 && (
                <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
                  <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => goToPage(page - 1)} aria-label="Previous page">
                    <ChevronLeft className="size-4" />
                  </Button>
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <Button
                      key={p}
                      variant={p === page ? 'default' : 'outline'}
                      size="icon"
                      onClick={() => goToPage(p)}
                      aria-current={p === page ? 'page' : undefined}
                    >
                      {p}
                    </Button>
                  ))}
                  <Button variant="outline" size="icon" disabled={page >= pages} onClick={() => goToPage(page + 1)} aria-label="Next page">
                    <ChevronRight className="size-4" />
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
