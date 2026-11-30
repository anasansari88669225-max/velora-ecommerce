'use client'

import { useState } from 'react'
import { Boxes, ClipboardList, LayoutDashboard, Shirt, Tags } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState, Spinner } from '@/components/velora/ui-bits'
import { navigate } from '@/lib/router'
import { useAuth } from '@/lib/stores'
import { cn } from '@/lib/utils'
import { CategoriesTab } from './categories-tab'
import { InventoryTab } from './inventory-tab'
import { OrdersTab } from './orders-tab'
import { OverviewTab } from './overview-tab'
import { ProductsTab } from './products-tab'

type AdminTabKey = 'overview' | 'products' | 'inventory' | 'orders' | 'categories'

const TABS: { key: AdminTabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'products', label: 'Products', icon: Shirt },
  { key: 'inventory', label: 'Inventory', icon: Boxes },
  { key: 'orders', label: 'Orders', icon: ClipboardList },
  { key: 'categories', label: 'Categories', icon: Tags },
]

export function AdminView() {
  const user = useAuth((s) => s.user)
  const ready = useAuth((s) => s.ready)
  const [tab, setTab] = useState<AdminTabKey>('overview')
  const [inventoryFocus, setInventoryFocus] = useState<string | null>(null)

  if (!ready) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 flex min-h-[40vh] items-center justify-center">
        <Spinner className="size-7" />
        <span className="sr-only">Loading dashboard</span>
      </div>
    )
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <EmptyState
          title="Admin access required"
          message="This area is reserved for VELORA staff. Sign in with an admin account to run the store."
          action={
            <Button className="uppercase tracking-wider" onClick={() => navigate('/login?next=/admin')}>
              Sign In
            </Button>
          }
        />
      </div>
    )
  }

  /** Jump from an Overview low-stock row straight to that product's stock table. */
  const openInventoryFor = (slug: string) => {
    setInventoryFocus(slug)
    setTab('inventory')
  }

  const switchTab = (key: AdminTabKey) => {
    if (key !== 'inventory') setInventoryFocus(null) // consumed / reset when leaving
    setTab(key)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Velora HQ</p>
        <h1 className="headline text-3xl sm:text-4xl">Dashboard</h1>
      </div>

      <div className="flex gap-1 mb-8 border-b border-border overflow-x-auto" role="tablist" aria-label="Admin sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => switchTab(t.key)}
            className={cn(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium uppercase tracking-wider border-b-2 -mb-px transition-colors whitespace-nowrap',
              tab === t.key ? 'border-accent text-accent' : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab onOpenInventory={openInventoryFor} />}
      {tab === 'products' && <ProductsTab />}
      {tab === 'inventory' && <InventoryTab focusSlug={inventoryFocus} />}
      {tab === 'orders' && <OrdersTab />}
      {tab === 'categories' && <CategoriesTab />}
    </div>
  )
}

export default AdminView
