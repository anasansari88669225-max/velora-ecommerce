'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, PackageCheck, ShieldCheck, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState, ProductGrid, QuantityStepper, RatingStars } from '@/components/velora/ui-bits'
import { navigate } from '@/lib/router'
import { formatPrice } from '@/lib/format'
import { useAuth } from '@/lib/stores'
import { useAddToCart, useProduct, useRelated, useReviews, useSubmitReview } from '@/hooks/api'
import { cn } from '@/lib/utils'
import type { VariantView } from '@/lib/types'

function Gallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [active, setActive] = useState(0)
  // NOTE: no reset effect - the parent remounts Gallery with `key={product.id}`
  if (images.length === 0) {
    return <div className="aspect-square rounded-md bg-secondary flex items-center justify-center text-muted-foreground text-sm">No image</div>
  }
  return (
    <div>
      <div className="aspect-square rounded-md overflow-hidden bg-secondary">
        <motion.div key={active} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="size-full">
          { }
          <img src={images[active]?.url} alt={images[active]?.alt ?? name} className="size-full object-cover" />
        </motion.div>
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={cn(
                'aspect-square rounded overflow-hidden border-2 transition-colors',
                i === active ? 'border-accent' : 'border-transparent hover:border-border'
              )}
            >
              { }
              <img src={img.url} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ReviewsSection({ slug, summary }: { slug: string; summary: { avg: number; count: number } }) {
  const user = useAuth((s) => s.user)
  const { data, isLoading } = useReviews(slug)
  const submit = useSubmitReview(slug)
  const [rating, setRating] = useState('5')
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')

  return (
    <section className="mt-16" aria-labelledby="reviews-heading">
      <div className="flex items-end justify-between mb-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Feedback</p>
          <h2 id="reviews-heading" className="headline text-2xl sm:text-3xl">Reviews</h2>
        </div>
        <RatingStars value={summary.avg} count={summary.count} size="md" />
      </div>

      <div className="grid lg:grid-cols-2 gap-10">
        <div className="space-y-4">
          {isLoading && <p className="text-sm text-muted-foreground">Loading reviews...</p>}
          {data?.items.length === 0 && <p className="text-sm text-muted-foreground">No reviews yet. Be the first.</p>}
          <div className="space-y-4 max-h-[480px] overflow-y-auto velora-scroll pr-2">
            {data?.items.map((r) => (
              <article key={r.id} className="rounded-md border border-border bg-card p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{r.authorName}</p>
                  <RatingStars value={r.rating} />
                </div>
                {r.title && <p className="mt-2 text-sm font-medium">{r.title}</p>}
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{r.comment}</p>
              </article>
            ))}
          </div>
        </div>

        <div>
          {user ? (
            <form
              className="rounded-md border border-border bg-card p-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (comment.trim().length < 2) return
                submit.mutate(
                  { rating: Number(rating), title: title || undefined, comment: comment.trim() },
                  {
                    onSuccess: () => {
                      setComment('')
                      setTitle('')
                    },
                  }
                )
              }}
            >
              <p className="font-semibold">Write a review</p>
              <div className="flex items-center gap-3">
                <label htmlFor="review-rating" className="text-sm text-muted-foreground">Rating</label>
                <Select value={rating} onValueChange={setRating}>
                  <SelectTrigger id="review-rating" className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[5, 4, 3, 2, 1].map((r) => (
                      <SelectItem key={r} value={String(r)}>{r} star{r > 1 ? 's' : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Input placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} aria-label="Review title" />
              <Textarea
                placeholder="How is the fit, fabric, everything?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                maxLength={1000}
                required
                aria-label="Review comment"
              />
              <Button type="submit" disabled={submit.isPending || comment.trim().length < 2} className="uppercase tracking-wider">
                {submit.isPending ? 'Posting...' : 'Post Review'}
              </Button>
            </form>
          ) : (
            <div className="rounded-md border border-dashed border-border p-6 text-center">
              <p className="text-sm text-muted-foreground mb-4">Sign in to leave a review</p>
              <Button variant="outline" className="uppercase tracking-wider text-xs" onClick={() => navigate(`/login?next=/product/${slug}`)}>
                Sign In
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export function ProductView({ slug }: { slug: string }) {
  const { data: product, isLoading, error, refetch } = useProduct(slug)
  const { data: related } = useRelated(slug)
  const addToCart = useAddToCart()

  const inStockVariants = useMemo(
    () => (product?.variants ?? []).filter((v) => v.totalStock > 0),
    [product]
  )
  // Selection is derived: fall back to the first in-stock variant/size when
  // the stored selection is stale (e.g. after navigating to another product).
  const [selection, setSelection] = useState<{ colorId: string | null; sizeId: string | null }>({
    colorId: null,
    sizeId: null,
  })
  const [qty, setQty] = useState(1)

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 grid lg:grid-cols-2 gap-10">
        <Skeleton className="aspect-square rounded-md bg-secondary" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-24 bg-secondary" />
          <Skeleton className="h-12 w-3/4 bg-secondary" />
          <Skeleton className="h-6 w-32 bg-secondary" />
          <Skeleton className="h-24 w-full bg-secondary" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <EmptyState
          title="Unable to load product"
          message="This piece may be unavailable, or we couldn't load it right now."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="outline" className="uppercase tracking-wider" onClick={() => void refetch()}>
                Try Again
              </Button>
              <Button className="uppercase tracking-wider" onClick={() => navigate('/shop')}>
                Back to Shop
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  const variant: VariantView | undefined =
    product.variants.find((v) => v.id === selection.colorId) ?? inStockVariants[0] ?? product.variants[0]
  const size =
    variant?.sizes.find((s) => s.id === selection.sizeId) ??
    variant?.sizes.find((s) => s.stock > 0) ??
    variant?.sizes[0]
  const onSale = product.discountPct > 0
  const productInStock = product.variants.some((v) => v.totalStock > 0)
  const canAdd = !!(variant && size && size.stock > 0)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      {/* breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground mb-6">
        <button type="button" className="hover:text-foreground" onClick={() => navigate('/shop')}>Shop</button>
        <ChevronRight className="size-3" />
        <button type="button" className="hover:text-foreground" onClick={() => navigate(`/shop?category=${product.categorySlug}`)}>
          {product.categoryName}
        </button>
        <ChevronRight className="size-3" />
        <span className="text-foreground truncate max-w-[200px] sm:max-w-none">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
        <Gallery key={product.id} images={product.images} name={product.name} />

        <div>
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent">{product.categoryName}</p>
          <h1 className="headline text-3xl sm:text-4xl mt-2">{product.name}</h1>
          <div className="mt-3">
            <RatingStars value={product.ratingAvg} count={product.ratingCount} size="md" />
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className={cn('text-2xl font-bold', onSale && 'text-accent')}>
              {formatPrice(product.effectivePriceCents)}
            </span>
            {onSale && (
              <>
                <span className="text-base text-muted-foreground line-through">{formatPrice(product.priceCents)}</span>
                <span className="rounded-full bg-accent/15 text-accent text-xs font-bold px-2.5 py-1">
                  SAVE {product.discountPct}%
                </span>
              </>
            )}
          </div>

          <p className="mt-5 text-sm text-muted-foreground leading-relaxed">{product.description}</p>

          <Separator className="my-6" />

          {/* color */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Color</p>
              {variant && <p className="text-sm">{variant.colorName}</p>}
            </div>
            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Color selection">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  title={v.totalStock > 0 ? v.colorName : `${v.colorName} (sold out)`}
                  aria-label={`Color ${v.colorName}`}
                  aria-pressed={v.id === variant?.id}
                  disabled={v.totalStock === 0}
                  onClick={() => {
                    setSelection({ colorId: v.id, sizeId: null })
                    setQty(1)
                  }}
                  className={cn(
                    'size-9 rounded-full border-2 p-0.5 transition-all',
                    v.id === variant?.id ? 'border-accent' : 'border-border hover:border-muted-foreground',
                    v.totalStock === 0 && 'opacity-35 cursor-not-allowed'
                  )}
                >
                  <span className="block size-full rounded-full border border-black/20" style={{ backgroundColor: v.colorHex }} />
                </button>
              ))}
            </div>
          </div>

          {/* size */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Size</p>
              {size && <p className="text-xs text-muted-foreground">SKU: <span className="font-mono text-foreground/80">{size.sku}</span></p>}
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Size selection">
              {variant?.sizes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === size?.id}
                  disabled={s.stock === 0}
                  onClick={() => {
                    setSelection({ colorId: variant.id, sizeId: s.id })
                    setQty(1)
                  }}
                  className={cn(
                    'min-w-12 h-11 px-3 text-sm font-medium rounded-sm border transition-colors',
                    s.id === size?.id ? 'border-accent text-accent bg-accent/10' : 'border-border hover:border-muted-foreground',
                    s.stock === 0 && 'opacity-35 line-through cursor-not-allowed hover:border-border'
                  )}
                >
                  {s.size}
                </button>
              ))}
            </div>
            {size && size.stock > 0 && size.stock <= 3 && (
              <p className="mt-3 text-xs font-semibold text-accent">Only {size.stock} left in {variant?.colorName} / {size.size}</p>
            )}
            {size && size.stock === 0 && (
              <p className="mt-3 text-xs text-destructive">Sold out in {size.size} — try another size or color.</p>
            )}
            {!productInStock && (
              <p className="mt-3 text-xs text-destructive font-semibold">This piece is completely sold out.</p>
            )}
          </div>

          {/* qty + add to cart */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <QuantityStepper
              value={qty}
              max={Math.min(10, size?.stock ?? 1)}
              onChange={setQty}
              disabled={!canAdd}
            />
            <Button
              size="lg"
              disabled={!canAdd || addToCart.isPending}
              onClick={() => size && addToCart.mutate({ inventoryItemId: size.id, quantity: qty })}
              className="flex-1 min-w-48 h-12 uppercase tracking-[0.15em] font-bold bg-accent text-white hover:bg-accent/90"
            >
              {addToCart.isPending ? 'Adding...' : canAdd ? 'Add to Cart' : 'Sold Out'}
            </Button>
          </div>

          {/* trust */}
          <div className="mt-8 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-sm border border-border p-3">
              <Truck className="size-4 mx-auto text-accent mb-1.5" aria-hidden="true" />
              <p className="text-[11px] text-muted-foreground leading-tight">Free shipping over $150</p>
            </div>
            <div className="rounded-sm border border-border p-3">
              <PackageCheck className="size-4 mx-auto text-accent mb-1.5" aria-hidden="true" />
              <p className="text-[11px] text-muted-foreground leading-tight">Cash on Delivery</p>
            </div>
            <div className="rounded-sm border border-border p-3">
              <ShieldCheck className="size-4 mx-auto text-accent mb-1.5" aria-hidden="true" />
              <p className="text-[11px] text-muted-foreground leading-tight">30-day returns</p>
            </div>
          </div>

          {/* details accordion-ish */}
          {product.details && (
            <div className="mt-8 rounded-md border border-border overflow-hidden">
              <details className="group">
                <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold uppercase tracking-wider flex items-center justify-between">
                  Details &amp; Fabric
                  <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
                </summary>
                <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {product.details}
                </div>
              </details>
            </div>
          )}
        </div>
      </div>

      <ReviewsSection slug={product.slug} summary={{ avg: product.ratingAvg, count: product.ratingCount }} />

      {related && related.items.length > 0 && (
        <section className="mt-16" aria-labelledby="related-heading">
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">You may also like</p>
          <h2 id="related-heading" className="headline text-2xl sm:text-3xl mb-8">Complete the fit</h2>
          <ProductGrid products={related.items} />
        </section>
      )}
    </div>
  )
}
