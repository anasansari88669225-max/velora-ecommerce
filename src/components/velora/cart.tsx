'use client'

import { AlertTriangle, ShoppingBag, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, QuantityStepper } from '@/components/velora/ui-bits'
import { navigate } from '@/lib/router'
import { formatPrice } from '@/lib/format'
import { useCart, useRemoveCartItem, useUpdateCartItem } from '@/hooks/api'

export function CartView() {
  const { data: cart, isLoading } = useCart()
  const updateItem = useUpdateCartItem()
  const removeItem = useRemoveCartItem()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 grid lg:grid-cols-[1fr_360px] gap-10">
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="size-24 rounded-md bg-secondary" />
              <div className="flex-1 space-y-3 py-2">
                <Skeleton className="h-5 w-2/3 bg-secondary" />
                <Skeleton className="h-4 w-1/3 bg-secondary" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="h-64 rounded-md bg-secondary" />
      </div>
    )
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <EmptyState
          title="Your cart is empty"
          message="Nothing in here yet. The drop is waiting."
          action={
            <Button size="lg" className="uppercase tracking-wider" onClick={() => navigate('/shop')}>
              Shop the Collection
            </Button>
          }
        />
      </div>
    )
  }

  const hasIssues = cart.items.some((i) => !i.stockOk)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Almost yours</p>
        <h1 className="headline text-3xl sm:text-4xl">Your Cart</h1>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-10">
        <div>
          {hasIssues && (
            <div className="mb-6 flex items-start gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4">
              <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">
                Some items in your cart changed. Update the quantities to match what is left in stock.
              </p>
            </div>
          )}

          <ul className="space-y-4">
            {cart.items.map((item) => (
              <li
                key={item.id}
                className="flex gap-4 rounded-md border border-border bg-card p-4"
              >
                <button
                  type="button"
                  className="size-24 sm:size-28 shrink-0 overflow-hidden rounded bg-secondary"
                  onClick={() => navigate(`/product/${item.productSlug}`)}
                  aria-label={`View ${item.productName}`}
                >
                  { }
                  <img src={item.image ?? '/logo.svg'} alt="" className="size-full object-cover" />
                </button>
                <div className="flex flex-1 flex-col min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${item.productSlug}`)}
                        className="font-medium text-sm sm:text-base truncate hover:text-accent transition-colors"
                      >
                        {item.productName}
                      </button>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.colorName} / {item.size} &middot; <span className="font-mono">{item.sku}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.productName} from cart`}
                      onClick={() => removeItem.mutate(item.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-1"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div className="mt-auto pt-3 flex flex-wrap items-center justify-between gap-3">
                    <QuantityStepper
                      value={item.quantity}
                      max={Math.max(1, item.quantityLimit)}
                      onChange={(v) => updateItem.mutate({ id: item.id, quantity: v })}
                      disabled={updateItem.isPending}
                    />
                    <div className="text-right">
                      <p className="font-semibold">{formatPrice(item.lineTotalCents)}</p>
                      {item.unitPriceCents !== item.basePriceCents && (
                        <p className="text-xs text-muted-foreground line-through">
                          {formatPrice(item.basePriceCents * item.quantity)}
                        </p>
                      )}
                    </div>
                  </div>

                  {!item.stockOk && (
                    <p className="mt-2 text-xs text-destructive font-medium">
                      {item.stock === 0
                        ? 'This item is sold out — remove it from your cart to continue.'
                        : `Only ${item.stock} left in stock — reduce the quantity.`}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <Button
            variant="link"
            className="text-accent mt-6 text-sm"
            onClick={() => navigate('/shop')}
          >
            Continue shopping
          </Button>
        </div>

        {/* summary */}
        <aside className="lg:sticky lg:top-24 h-fit rounded-md border border-border bg-card p-6">
          <p className="font-semibold uppercase tracking-wider text-sm mb-5">Order Summary</p>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal ({cart.itemCount} items)</span>
              <span>{formatPrice(cart.subtotalCents)}</span>
            </div>
            {cart.discountCents > 0 && (
              <div className="flex justify-between text-accent">
                <span>Savings</span>
                <span>-{formatPrice(cart.discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>{cart.shippingCents === 0 ? 'FREE' : formatPrice(cart.shippingCents)}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-base">
              <span>Total</span>
              <span>{formatPrice(cart.totalCents)}</span>
            </div>
          </div>
          <Button
            size="lg"
            className="w-full mt-6 h-12 uppercase tracking-[0.15em] font-bold"
            disabled={hasIssues}
            onClick={() => navigate('/checkout')}
          >
            Checkout
          </Button>
          <p className="text-[11px] text-muted-foreground text-center mt-3 leading-relaxed">
            Cash on Delivery &middot; Stock is verified again at checkout
          </p>
        </aside>
      </div>
    </div>
  )
}
