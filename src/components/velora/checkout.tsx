'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Banknote, CheckCircle2, PackageSearch, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { EmptyState } from '@/components/velora/ui-bits'
import { navigate } from '@/lib/router'
import { formatPrice } from '@/lib/format'
import { useAuth, useLastOrder } from '@/lib/stores'
import { useAccount, useCart, usePlaceOrder } from '@/hooks/api'
import type { CartView, OrderView, UserView } from '@/lib/types'

type FormState = {
  email: string
  name: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
  country: string
  notes: string
}

const EMPTY_FORM: FormState = {
  email: '',
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'Pakistan',
  notes: '',
}

/** Pre-filled initial form state (mounted fresh via `key` when account loads). */
function initialForm(account: { user: UserView; addresses: { isDefault: boolean; fullName: string; phone: string; line1: string; line2: string | null; city: string; state: string; postalCode: string; country: string }[] } | undefined): FormState {
  if (!account) return EMPTY_FORM
  const addr = account.addresses.find((a) => a.isDefault) ?? account.addresses[0]
  return {
    email: account.user.email,
    name: addr?.fullName ?? account.user.name,
    phone: addr?.phone ?? '',
    line1: addr?.line1 ?? '',
    line2: addr?.line2 ?? '',
    city: addr?.city ?? '',
    state: addr?.state ?? '',
    postalCode: addr?.postalCode ?? '',
    country: addr?.country ?? 'Pakistan',
    notes: '',
  }
}

function CheckoutForm({ cart, user, initial }: { cart: CartView; user: UserView | null; initial: FormState }) {
  const placeOrder = usePlaceOrder()
  const [form, setForm] = useState<FormState>(initial)
  const [saveAddress, setSaveAddress] = useState(true)
  const stockIssueItems = cart.items.filter((item) => !item.stockOk)

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const valid =
    /.+@.+\..+/.test(form.email) &&
    form.name.trim().length >= 2 &&
    form.phone.trim().length >= 6 &&
    form.line1.trim().length >= 4 &&
    form.city.trim().length >= 2 &&
    form.state.trim().length >= 2 &&
    form.postalCode.trim().length >= 3 &&
    form.country.trim().length >= 2

  const submit = () => {
    if (!valid || placeOrder.isPending) return
    placeOrder.mutate(
      {
        email: form.email.trim(),
        name: form.name.trim(),
        phone: form.phone.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim() || undefined,
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        country: form.country.trim(),
        notes: form.notes.trim() || undefined,
        saveAddress: user ? saveAddress : undefined,
      },
      { onSuccess: () => navigate('/order-success') }
    )
  }

  return (
    <div className="grid lg:grid-cols-[1fr_380px] gap-10">
      {/* form */}
      <div className="space-y-8">
        {stockIssueItems.length > 0 && (
          <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            <p>
              {stockIssueItems
                .map((item) => `${item.productName} (${item.colorName}, ${item.size}) ${item.stock === 0 ? 'is sold out' : `has only ${item.stock} left`}`)
                .join('; ')}
              . Update your cart before placing the order.
            </p>
            <Button type="button" variant="link" className="mt-2 h-auto p-0 text-destructive" onClick={() => navigate('/cart')}>
              Review cart
            </Button>
          </div>
        )}
        <section aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="text-sm font-semibold uppercase tracking-wider mb-4">1. Contact</h2>
          <div>
            <Label htmlFor="co-email">Email</Label>
            <Input
              id="co-email"
              type="email"
              required
              value={form.email}
              onChange={set('email')}
              placeholder="you@email.com"
              disabled={!!user}
              className="mt-1.5 bg-background"
            />
            {user && <p className="text-[11px] text-muted-foreground mt-1">Signed in as {user.email}</p>}
          </div>
        </section>

        <section aria-labelledby="shipping-heading">
          <h2 id="shipping-heading" className="text-sm font-semibold uppercase tracking-wider mb-4">2. Shipping Address</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="co-name">Full Name</Label>
              <Input id="co-name" required value={form.name} onChange={set('name')} placeholder="Ali Raza" className="mt-1.5 bg-background" />
            </div>
            <div>
              <Label htmlFor="co-phone">Phone</Label>
              <Input id="co-phone" required value={form.phone} onChange={set('phone')} placeholder="+92 300 1234567" className="mt-1.5 bg-background" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="co-line1">Street Address</Label>
              <Input id="co-line1" required value={form.line1} onChange={set('line1')} placeholder="House 14, Street 7, Gulberg III" className="mt-1.5 bg-background" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="co-line2">Apartment / Floor (optional)</Label>
              <Input id="co-line2" value={form.line2} onChange={set('line2')} className="mt-1.5 bg-background" />
            </div>
            <div>
              <Label htmlFor="co-city">City</Label>
              <Input id="co-city" required value={form.city} onChange={set('city')} placeholder="Lahore" className="mt-1.5 bg-background" />
            </div>
            <div>
              <Label htmlFor="co-state">State / Province</Label>
              <Input id="co-state" required value={form.state} onChange={set('state')} placeholder="Punjab" className="mt-1.5 bg-background" />
            </div>
            <div>
              <Label htmlFor="co-postal">Postal Code</Label>
              <Input id="co-postal" required value={form.postalCode} onChange={set('postalCode')} placeholder="54000" className="mt-1.5 bg-background" />
            </div>
            <div>
              <Label htmlFor="co-country">Country</Label>
              <Input id="co-country" required value={form.country} onChange={set('country')} className="mt-1.5 bg-background" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="co-notes">Delivery notes (optional)</Label>
              <Input id="co-notes" value={form.notes} onChange={set('notes')} placeholder="Ring the bell twice" className="mt-1.5 bg-background" />
            </div>
            {user && (
              <label className="sm:col-span-2 flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <Checkbox checked={saveAddress} onCheckedChange={(v) => setSaveAddress(v === true)} />
                Save this address for next time
              </label>
            )}
          </div>
        </section>

        <section aria-labelledby="payment-heading">
          <h2 id="payment-heading" className="text-sm font-semibold uppercase tracking-wider mb-4">3. Payment</h2>
          <RadioGroup defaultValue="cod" className="grid gap-3">
            <label className="flex items-start gap-3 rounded-md border border-border bg-card p-4 cursor-pointer has-[button[data-state=checked]]:border-accent">
              <RadioGroupItem value="cod" id="pay-cod" className="mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Banknote className="size-4 text-accent" />
                  <span className="text-sm font-semibold">Cash on Delivery</span>
                  <span className="rounded-full bg-secondary border border-border text-[10px] uppercase tracking-wider px-2 py-0.5 text-muted-foreground">
                    Development checkout
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Pay in cash when your order arrives. Card processing is intentionally not enabled in this development build.
                </p>
              </div>
            </label>
          </RadioGroup>
        </section>
      </div>

      {/* summary */}
      <aside className="lg:sticky lg:top-24 h-fit rounded-md border border-border bg-card p-6">
        <p className="font-semibold uppercase tracking-wider text-sm mb-5">Your Order</p>
        <ul className="space-y-3 max-h-64 overflow-y-auto velora-scroll pr-1">
          {cart.items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 text-sm">
              <span className="relative size-12 shrink-0 overflow-hidden rounded bg-secondary">
                { }
                <img src={i.image ?? '/logo.svg'} alt="" className="size-full object-cover" />
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">
                  {i.quantity}
                </span>
              </span>
              <span className="flex-1 min-w-0">
                <span className="block truncate">{i.productName}</span>
                <span className="block text-xs text-muted-foreground">{i.colorName} / {i.size}</span>
              </span>
              <span className="shrink-0">{formatPrice(i.lineTotalCents)}</span>
            </li>
          ))}
        </ul>
        <Separator className="my-5" />
        <div className="space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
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
          <div className="flex justify-between font-bold text-base pt-2 border-t border-border">
            <span>Total</span>
            <span>{formatPrice(cart.totalCents)}</span>
          </div>
        </div>
        <Button
          size="lg"
          className="w-full mt-6 h-12 uppercase tracking-[0.15em] font-bold"
          disabled={!valid || placeOrder.isPending || stockIssueItems.length > 0}
          onClick={submit}
        >
          {placeOrder.isPending ? 'Placing order...' : 'Place Order'}
        </Button>
        <p className="text-[11px] text-muted-foreground text-center mt-3 flex items-center justify-center gap-1.5">
          <ShieldCheck className="size-3.5" /> Stock is re-verified at checkout
        </p>
      </aside>
    </div>
  )
}

export function CheckoutView() {
  const user = useAuth((s) => s.user)
  const { data: cart, isLoading } = useCart()
  const { data: account } = useAccount()

  if (isLoading) {
    return <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10"><div className="h-96 animate-pulse rounded-md bg-secondary" /></div>
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <EmptyState
          title="Nothing to check out"
          message="Your cart is empty — add something first."
          action={<Button className="uppercase tracking-wider" onClick={() => navigate('/shop')}>Shop Now</Button>}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Final step</p>
        <h1 className="headline text-3xl sm:text-4xl">Checkout</h1>
      </div>

      {/* keyed by account: the form re-mounts pre-filled once account data arrives */}
      <CheckoutForm
        key={account?.user.id ?? 'guest'}
        cart={cart}
        user={user}
        initial={initialForm(account)}
      />
    </div>
  )
}

export function OrderSuccessView() {
  const lastOrder = useLastOrder((s) => s.lastOrder)
  const clearLastOrder = useLastOrder((s) => s.clearLastOrder)
  const order: OrderView | null = lastOrder

  if (!order) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <EmptyState
          title="Order placed"
          message="If you just completed checkout, your confirmation is in your email. You can track the order with your order number and email."
          action={<Button className="uppercase tracking-wider" onClick={() => navigate('/track')}>Track Order</Button>}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="text-center mb-10">
          <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-accent/15">
            <CheckCircle2 className="size-7 text-accent" />
          </span>
          <h1 className="headline text-4xl">Order confirmed</h1>
          <p className="text-muted-foreground mt-3 text-sm">
            Thank you. Your order <span className="font-mono text-foreground">{order.orderNumber}</span> is in.
            A confirmation went to <span className="text-foreground">{order.email}</span>.
          </p>
        </div>

        <div className="rounded-md border border-border bg-card overflow-hidden">
          <div className="p-6 border-b border-border flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Order</p>
              <p className="font-mono font-semibold">{order.orderNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Total</p>
              <p className="font-semibold">{formatPrice(order.totalCents)}</p>
            </div>
          </div>
          <ul className="p-6 space-y-4">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3">
                <span className="size-14 shrink-0 overflow-hidden rounded bg-secondary">
                  { }
                  <img src={i.imageUrl ?? '/logo.svg'} alt="" className="size-full object-cover" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium truncate">{i.productName}</span>
                  <span className="block text-xs text-muted-foreground">{i.colorName} / {i.size} &times; {i.quantity}</span>
                </span>
                <span className="text-sm">{formatPrice(i.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <div className="px-6 pb-6 space-y-1.5 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span><span>{formatPrice(order.subtotalCents)}</span>
            </div>
            {order.discountCents > 0 && (
              <div className="flex justify-between text-accent">
                <span>Savings</span><span>-{formatPrice(order.discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span><span>{order.shippingCents === 0 ? 'FREE' : formatPrice(order.shippingCents)}</span>
            </div>
            <div className="flex justify-between font-bold pt-1">
              <span>Total (Cash on Delivery)</span><span>{formatPrice(order.totalCents)}</span>
            </div>
          </div>
          <div className="px-6 pb-6 text-sm text-muted-foreground">
            Shipping to: {order.shippingName}, {order.shippingLine1}{order.shippingLine2 ? `, ${order.shippingLine2}` : ''}, {order.shippingCity}, {order.shippingState} {order.shippingPostalCode}, {order.shippingCountry}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button className="uppercase tracking-wider" onClick={() => { clearLastOrder(); navigate('/shop') }}>
            Keep Shopping
          </Button>
          <Button variant="outline" className="uppercase tracking-wider" onClick={() => navigate('/track')}>
            <PackageSearch className="size-4" /> Track Order
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
