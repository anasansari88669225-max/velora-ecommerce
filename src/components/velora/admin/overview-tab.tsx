'use client'

import { Package, TrendingUp, Users } from 'lucide-react'
import { StatusBadge } from '@/components/velora/ui-bits'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { formatDateTime, formatPrice } from '@/lib/format'
import { useAdminStats } from './hooks'
import { AdminPanel, PanelEmpty, PanelError, StatCard, TableSkeleton, tableHeadLabel } from './bits'

export function OverviewTab({ onOpenInventory }: { onOpenInventory: (slug: string) => void }) {
  const { data: stats, isLoading, isError, error } = useAdminStats()

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border bg-card p-5 space-y-3">
              <div className="h-3 w-20 bg-secondary animate-pulse rounded" />
              <div className="h-8 w-24 bg-secondary animate-pulse rounded" />
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-card h-72 bg-secondary/30 animate-pulse" />
          <div className="rounded-lg border border-border bg-card h-72 bg-secondary/30 animate-pulse" />
        </div>
      </div>
    )
  }

  if (isError || !stats) {
    return (
      <AdminPanel title="Dashboard stats">
        <PanelError>Could not load stats — {error instanceof Error ? error.message : 'try again later.'}</PanelError>
      </AdminPanel>
    )
  }

  const low = stats.lowStockCount > 0

  return (
    <div className="space-y-6">
      {/* primary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Revenue" value={formatPrice(stats.revenueCents)} hint="Excluding cancelled orders" />
        <StatCard label="Orders" value={stats.ordersCount} />
        <StatCard label="Products" value={stats.productsCount} />
        <StatCard label="Low Stock" value={stats.lowStockCount} accent={low} hint={low ? '3 or fewer units left' : 'Stock levels healthy'} />
      </div>

      {/* secondary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Customers" value={stats.customersCount} />
        <StatCard label="Reviews" value={stats.reviewsCount} />
        {Object.entries(stats.statusBreakdown)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 2)
          .map(([status, count]) => (
            <StatCard key={status} label={`${status} orders`} value={count} />
          ))}
      </div>

      {/* panels */}
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <AdminPanel title="Recent Orders" className="min-h-0">
          {stats.recentOrders.length === 0 ? (
            <PanelEmpty>No orders yet.</PanelEmpty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Order</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 hidden sm:table-cell')}>Customer</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Status</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 text-right')}>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="px-4 sm:px-5 font-medium">
                      {o.orderNumber}
                      <span className="block text-xs text-muted-foreground mt-0.5">{formatDateTime(o.placedAt)}</span>
                    </TableCell>
                    <TableCell className="px-4 sm:px-5 hidden sm:table-cell text-muted-foreground text-xs">
                      {o.email}
                    </TableCell>
                    <TableCell className="px-4 sm:px-5">
                      <StatusBadge status={o.status} />
                    </TableCell>
                    <TableCell className="px-4 sm:px-5 text-right font-semibold tabular-nums">
                      {formatPrice(o.totalCents)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </AdminPanel>

        <AdminPanel title="Low Stock" className="min-h-0">
          {stats.lowStockItems.length === 0 ? (
            <PanelEmpty>Nothing is running low. Nice.</PanelEmpty>
          ) : (
            <ul className="divide-y divide-border">
              {stats.lowStockItems.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => onOpenInventory(i.productSlug)}
                    className="group w-full text-left px-4 sm:px-5 py-3 flex items-center gap-3 hover:bg-secondary/60 transition-colors"
                    aria-label={`Restock ${i.productName} ${i.colorName} ${i.size}`}
                  >
                    <Package className="size-4 text-muted-foreground shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium truncate group-hover:text-accent">{i.productName}</span>
                      <span className="block text-xs text-muted-foreground">
                        {i.colorName} / {i.size} — <span className="font-mono">{i.sku}</span>
                      </span>
                    </span>
                    <span
                      className={cn(
                        'text-sm font-semibold tabular-nums shrink-0',
                        i.stock === 0 ? 'text-destructive' : 'text-accent'
                      )}
                    >
                      {i.stock === 0 ? 'Out' : `${i.stock} left`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>
      </div>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <TrendingUp className="size-3.5" /> Click a low-stock item to jump straight to its inventory.
        <Users className="size-3.5 ml-2" /> {stats.customersCount} customers have joined so far.
      </p>
    </div>
  )
}
