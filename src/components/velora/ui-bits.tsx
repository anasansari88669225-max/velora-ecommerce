'use client'

import { Minus, Plus, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { navigate } from '@/lib/router'
import { formatPrice } from '@/lib/format'
import type { ProductSummary } from '@/lib/types'

// ---------- stars ----------

export function RatingStars({ value, count, size = 'sm' }: { value: number; count?: number; size?: 'sm' | 'md' }) {
  const px = size === 'sm' ? 'size-3' : 'size-4'
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Rated ${value} out of 5`}>
      <span className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(px, i <= Math.round(value) ? 'fill-accent text-accent' : 'fill-muted text-muted')}
          />
        ))}
      </span>
      {count !== undefined && <span className="text-xs text-muted-foreground">{count > 0 ? `${value} (${count})` : 'No reviews yet'}</span>}
    </span>
  )
}

// ---------- section heading ----------

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-8">
      <div>
        {eyebrow && <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">{eyebrow}</p>}
        <h2 className="headline text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
      </div>
      {action && (
        <Button variant="ghost" className="uppercase tracking-widest text-xs shrink-0 hover:text-accent" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  )
}

// ---------- product card ----------

export function ProductCard({ product, priority }: { product: ProductSummary; priority?: boolean }) {
  const onSale = product.discountPct > 0
  return (
    <button
      type="button"
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`View ${product.name}`}
    >
      <div className="relative overflow-hidden rounded-md bg-secondary aspect-[4/5]">
        { }
        <img
          src={product.image ?? '/logo.svg'}
          alt={product.name}
          loading={priority ? 'eager' : 'lazy'}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {onSale && (
            <Badge className="bg-accent text-white border-0 font-semibold tracking-wide">
              -{product.discountPct}%
            </Badge>
          )}
          {product.isNewArrival && <Badge className="bg-primary text-primary-foreground border-0 font-semibold tracking-wide">NEW</Badge>}
          {!product.inStock && <Badge variant="secondary" className="border border-border text-muted-foreground">SOLD OUT</Badge>}
        </div>
      </div>
      <div className="pt-3 pb-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{product.categoryName}</p>
          <h3 className="font-medium text-sm sm:text-base mt-1 truncate group-hover:text-accent transition-colors">{product.name}</h3>
        </div>
        <div className="text-right shrink-0">
          {onSale && <p className="text-xs text-muted-foreground line-through">{formatPrice(product.priceCents)}</p>}
          <p className={cn('font-semibold', onSale && 'text-accent')}>{formatPrice(product.effectivePriceCents)}</p>
        </div>
      </div>
      {product.ratingCount > 0 && (
        <div className="mt-1">
          <RatingStars value={product.ratingAvg} count={product.ratingCount} />
        </div>
      )}
    </button>
  )
}

export function ProductGrid({ products, loading }: { products?: ProductSummary[]; loading?: boolean }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/5] rounded-md bg-secondary" />
            <Skeleton className="h-4 w-2/3 mt-3 bg-secondary" />
            <Skeleton className="h-4 w-1/3 mt-2 bg-secondary" />
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
      {products?.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} />
      ))}
    </div>
  )
}

// ---------- misc ----------

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn('inline-block size-5 rounded-full border-2 border-muted-foreground border-t-accent animate-spin', className)}
    />
  )
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6 border border-dashed border-border rounded-lg">
      <p className="headline text-2xl mb-2">{title}</p>
      <p className="text-muted-foreground text-sm max-w-sm mb-6">{message}</p>
      {action}
    </div>
  )
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  disabled,
}: {
  value: number
  min?: number
  max: number
  onChange: (v: number) => void
  disabled?: boolean
}) {
  return (
    <div className="inline-flex items-center border border-border rounded-md overflow-hidden" role="group" aria-label="Quantity">
      <button
        type="button"
        aria-label="Decrease quantity"
        className="size-9 flex items-center justify-center hover:bg-secondary disabled:opacity-40"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus className="size-3.5" />
      </button>
      <span className="w-10 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        className="size-9 flex items-center justify-center hover:bg-secondary disabled:opacity-40"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-secondary text-muted-foreground border-border',
  CONFIRMED: 'bg-primary/10 text-foreground border-primary/40',
  PROCESSING: 'bg-accent/15 text-accent border-accent/40',
  SHIPPED: 'bg-chart-4/15 text-chart-5 border-chart-4/50',
  DELIVERED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/40',
  CANCELLED: 'bg-destructive/10 text-destructive border-destructive/40',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold uppercase tracking-wider',
        STATUS_STYLES[status] ?? STATUS_STYLES.PENDING
      )}
    >
      {status}
    </span>
  )
}

export function ColorDot({ name, hex, active, onClick, disabled }: { name: string; hex: string; active?: boolean; onClick?: () => void; disabled?: boolean }) {
  if (!onClick) {
    return <span title={name} aria-label={name} className="inline-block size-4 rounded-full border border-border" style={{ backgroundColor: hex }} />
  }
  return (
    <button
      type="button"
      title={disabled ? `${name} (sold out)` : name}
      aria-label={disabled ? `${name} sold out` : `Select color ${name}`}
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'size-7 rounded-full border-2 transition-all p-0.5',
        active ? 'border-accent' : 'border-border hover:border-muted-foreground',
        disabled && 'opacity-40 cursor-not-allowed'
      )}
    >
      <span className="block size-full rounded-full border border-black/20" style={{ backgroundColor: hex }} />
    </button>
  )
}
