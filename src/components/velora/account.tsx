'use client'

import { useState } from 'react'
import {
  CheckCircle2,
  CircleDashed,
  Home,
  MapPin,
  Package,
  PackageCheck,
  PackageOpen,
  Truck,
  User as UserIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { EmptyState, StatusBadge } from '@/components/velora/ui-bits'
import { navigate, useRoute } from '@/lib/router'
import { formatDate, formatPrice } from '@/lib/format'
import { useAuth } from '@/lib/stores'
import {
  useAccount,
  useAddAddress,
  useDeleteAddress,
  useOrder,
  useOrders,
  useUpdateProfile,
} from '@/hooks/api'
import type { AddressView, OrderView } from '@/lib/types'
import { cn } from '@/lib/utils'

const TIMELINE = [
  { key: 'CONFIRMED', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'PROCESSING', label: 'Processing', icon: PackageOpen },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: PackageCheck },
]

function OrderTimeline({ status }: { status: string }) {
  const currentIdx = TIMELINE.findIndex((t) => t.key === status)
  return (
    <ol className="flex items-start" aria-label="Order progress">
      {TIMELINE.map((step, i) => {
        const done = status !== 'CANCELLED' && currentIdx >= i
        return (
          <li key={step.key} className="flex-1 flex flex-col items-center text-center relative">
            {i > 0 && (
              <span className={cn('absolute top-4 right-1/2 w-full h-px', done ? 'bg-accent' : 'bg-border')} />
            )}
            <span
              className={cn(
                'relative z-10 flex size-8 items-center justify-center rounded-full border-2 bg-background',
                status === 'CANCELLED' ? 'border-destructive' : done ? 'border-accent text-accent' : 'border-border text-muted-foreground'
              )}
            >
              {status === 'CANCELLED' ? <CircleDashed className="size-4" /> : <step.icon className="size-4" />}
            </span>
            <span className={cn('mt-2 text-[11px] uppercase tracking-wider', done ? 'text-foreground' : 'text-muted-foreground')}>
              {status === 'CANCELLED' ? 'Cancelled' : step.label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function OrderCard({ order }: { order: OrderView }) {
  return (
    <button
      type="button"
      onClick={() => navigate(`/account/orders/${order.id}`)}
      className="w-full text-left rounded-md border border-border bg-card p-5 hover:border-muted-foreground transition-colors"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-semibold">{order.orderNumber}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{formatDate(order.placedAt)} &middot; {order.items.length} item{order.items.length > 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          <span className="font-semibold text-sm">{formatPrice(order.totalCents)}</span>
        </div>
      </div>
      <div className="mt-4 flex -space-x-2">
        {order.items.slice(0, 4).map((i) => (
          <span key={i.id} className="size-10 rounded border-2 border-card overflow-hidden bg-secondary">
            { }
            <img src={i.imageUrl ?? '/logo.svg'} alt="" className="size-full object-cover" />
          </span>
        ))}
      </div>
    </button>
  )
}

function OrderDetailView({ orderId }: { orderId: string }) {
  const { data: order, isLoading, error } = useOrder(orderId)

  if (isLoading) return <div className="h-64 animate-pulse rounded-md bg-secondary" />
  if (error || !order) {
    return (
      <EmptyState
        title="Order not found"
        message="We could not find that order, or it belongs to a different account."
        action={<Button className="uppercase tracking-wider" onClick={() => navigate('/account?tab=orders')}>My Orders</Button>}
      />
    )
  }

  return (
    <div>
      <button type="button" onClick={() => navigate('/account?tab=orders')} className="text-xs text-muted-foreground hover:text-foreground mb-4">
        &larr; All orders
      </button>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="headline text-2xl">{order.orderNumber}</h2>
          <p className="text-xs text-muted-foreground mt-1">Placed {formatDate(order.placedAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="rounded-md border border-border bg-card p-5 mb-6">
        <OrderTimeline status={order.status} />
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6">
        <div className="space-y-3">
          {order.items.map((i) => (
            <div key={i.id} className="flex items-center gap-4 rounded-md border border-border bg-card p-4">
              <span className="size-16 shrink-0 overflow-hidden rounded bg-secondary">
                { }
                <img src={i.imageUrl ?? '/logo.svg'} alt="" className="size-full object-cover" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{i.productName}</p>
                <p className="text-xs text-muted-foreground">{i.colorName} / {i.size} &middot; <span className="font-mono">{i.sku}</span></p>
              </div>
              <div className="text-right text-sm">
                <p>{formatPrice(i.lineTotalCents)}</p>
                <p className="text-xs text-muted-foreground">{i.quantity} &times; {formatPrice(i.unitPriceCents)}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-6">
          <div className="rounded-md border border-border bg-card p-5 text-sm space-y-2">
            <p className="font-semibold uppercase tracking-wider text-xs mb-2">Summary</p>
            <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{formatPrice(order.subtotalCents)}</span></div>
            {order.discountCents > 0 && (
              <div className="flex justify-between text-accent"><span>Savings</span><span>-{formatPrice(order.discountCents)}</span></div>
            )}
            <div className="flex justify-between text-muted-foreground"><span>Shipping</span><span>{order.shippingCents === 0 ? 'FREE' : formatPrice(order.shippingCents)}</span></div>
            <div className="flex justify-between font-bold pt-1"><span>Total ({order.paymentMethod})</span><span>{formatPrice(order.totalCents)}</span></div>
          </div>
          <div className="rounded-md border border-border bg-card p-5 text-sm">
            <p className="font-semibold uppercase tracking-wider text-xs mb-2 flex items-center gap-1.5"><MapPin className="size-3.5" /> Shipping to</p>
            <p className="text-foreground/90">{order.shippingName}</p>
            <p className="text-muted-foreground">{order.shippingLine1}{order.shippingLine2 ? `, ${order.shippingLine2}` : ''}</p>
            <p className="text-muted-foreground">{order.shippingCity}, {order.shippingState} {order.shippingPostalCode}</p>
            <p className="text-muted-foreground">{order.shippingCountry}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function AddressesTab({ addresses }: { addresses: AddressView[] }) {
  const addAddress = useAddAddress()
  const deleteAddress = useDeleteAddress()
  const [showForm, setShowForm] = useState(addresses.length === 0)
  const [form, setForm] = useState({
    label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'Pakistan',
  })
  const valid =
    form.fullName.trim().length >= 2 && form.phone.trim().length >= 6 && form.line1.trim().length >= 4 &&
    form.city.trim().length >= 2 && form.state.trim().length >= 2 && form.postalCode.trim().length >= 3

  return (
    <div>
      {addresses.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-md border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold flex items-center gap-2">
                  <Home className="size-4 text-accent" /> {a.label}
                  {a.isDefault && <span className="rounded-full bg-secondary border border-border text-[10px] uppercase tracking-wider px-2 py-0.5 text-muted-foreground">Default</span>}
                </p>
                <button
                  type="button"
                  aria-label={`Delete ${a.label} address`}
                  onClick={() => deleteAddress.mutate(a.id)}
                  className="text-xs text-muted-foreground hover:text-destructive"
                >
                  Remove
                </button>
              </div>
              <p className="text-sm mt-3 text-foreground/90">{a.fullName}</p>
              <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
                {a.city}, {a.state} {a.postalCode}<br />
                {a.country} &middot; {a.phone}
              </p>
            </div>
          ))}
        </div>
      )}

      {showForm ? (
        <form
          className="rounded-md border border-border bg-card p-5 grid sm:grid-cols-2 gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!valid) return
            addAddress.mutate(
              { ...form, line2: form.line2 || undefined },
              { onSuccess: () => setShowForm(false) }
            )
          }}
        >
          <p className="sm:col-span-2 text-sm font-semibold uppercase tracking-wider text-xs">Add an address</p>
          <div>
            <Label htmlFor="addr-label">Label</Label>
            <Input id="addr-label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="addr-name">Full Name</Label>
            <Input id="addr-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="addr-phone">Phone</Label>
            <Input id="addr-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="addr-city">City</Label>
            <Input id="addr-city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1.5" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="addr-line1">Street Address</Label>
            <Input id="addr-line1" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="addr-state">State / Province</Label>
            <Input id="addr-state" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="addr-postal">Postal Code</Label>
            <Input id="addr-postal" required value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className="mt-1.5" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="addr-country">Country</Label>
            <Input id="addr-country" required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="mt-1.5" />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <Button type="submit" disabled={!valid || addAddress.isPending} className="uppercase tracking-wider text-xs">
              {addAddress.isPending ? 'Saving...' : 'Save Address'}
            </Button>
            {addresses.length > 0 && (
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            )}
          </div>
        </form>
      ) : (
        <Button variant="outline" className="uppercase tracking-wider text-xs" onClick={() => setShowForm(true)}>
          Add Address
        </Button>
      )}
    </div>
  )
}

export function AccountView() {
  const route = useRoute()
  const user = useAuth((s) => s.user)
  const ready = useAuth((s) => s.ready)
  const { data: account } = useAccount()
  const { data: orders, isLoading: ordersLoading } = useOrders()
  const updateProfile = useUpdateProfile()
  const [name, setName] = useState('')

  const orderDetailId = route.segments[2] // /account/orders/:id
  const tab = orderDetailId ? 'orders' : route.query.get('tab') ?? 'orders'

  if (!ready) {
    return <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10"><div className="h-64 animate-pulse rounded-md bg-secondary" /></div>
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <EmptyState
          title="Members only"
          message="Sign in to see your orders, addresses and profile."
          action={<Button className="uppercase tracking-wider" onClick={() => navigate('/login?next=/account')}>Sign In</Button>}
        />
      </div>
    )
  }

  if (orderDetailId) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <OrderDetailView orderId={orderDetailId} />
      </div>
    )
  }

  const TABS = [
    { key: 'orders', label: 'Orders', icon: Package },
    { key: 'addresses', label: 'Addresses', icon: MapPin },
    { key: 'profile', label: 'Profile', icon: UserIcon },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Your space</p>
        <h1 className="headline text-3xl sm:text-4xl">Hello, {user.name.split(' ')[0]}</h1>
      </div>

      <div className="flex gap-1 mb-8 border-b border-border" role="tablist" aria-label="Account sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            type="button"
            onClick={() => navigate(`/account?tab=${t.key}`)}
            className={cn(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium uppercase tracking-wider border-b-2 -mb-px transition-colors',
              tab === t.key ? 'border-accent text-accent' : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {ordersLoading && <div className="h-32 animate-pulse rounded-md bg-secondary" />}
          {orders?.items.length === 0 && (
            <EmptyState
              title="No orders yet"
              message="When you place an order it will show up here."
              action={<Button className="uppercase tracking-wider" onClick={() => navigate('/shop')}>Start Shopping</Button>}
            />
          )}
          {orders?.items.map((o) => <OrderCard key={o.id} order={o} />)}
        </div>
      )}

      {tab === 'addresses' && <AddressesTab addresses={account?.addresses ?? []} />}

      {tab === 'profile' && (
        <div className="max-w-md">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim().length < 2) return
              updateProfile.mutate({ name: name.trim() })
            }}
          >
            <div>
              <Label htmlFor="profile-name">Full Name</Label>
              <Input
                id="profile-name"
                defaultValue={user.name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" value={user.email} disabled className="mt-1.5" />
              <p className="text-[11px] text-muted-foreground mt-1">Email cannot be changed in this build.</p>
            </div>
            <Separator />
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Role</p>
              <p className="text-sm mt-1">{user.role === 'ADMIN' ? 'Administrator' : 'Customer'}</p>
            </div>
            <Button type="submit" disabled={name.trim().length < 2 || updateProfile.isPending} className="uppercase tracking-wider text-xs">
              {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}
