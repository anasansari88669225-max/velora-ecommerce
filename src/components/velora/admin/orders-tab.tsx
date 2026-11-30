'use client'

import { useEffect, useState } from 'react'
import { Eye, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Spinner, StatusBadge } from '@/components/velora/ui-bits'
import { cn } from '@/lib/utils'
import { ORDER_STATUSES } from '@/lib/constants'
import { formatDateTime, formatPrice } from '@/lib/format'
import type { OrderView } from '@/lib/types'
import { useAdminOrders, useUpdateOrderStatus } from './hooks'
import { AdminPanel, Pager, PanelEmpty, TableSkeleton, tableHeadLabel } from './bits'

// ---------- order detail dialog ----------

function OrderDetailDialog({
  order,
  open,
  onOpenChange,
}: {
  order: OrderView | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const updateStatus = useUpdateOrderStatus()
  const [nextStatus, setNextStatus] = useState<string>(order?.status ?? 'PENDING')
  const [seenId, setSeenId] = useState<string | null>(null)

  // re-seed the select when a different order is opened
  if (open && order && order.id !== seenId) {
    setSeenId(order.id)
    setNextStatus(order.status)
  }

  if (!order) return null

  const address = [
    order.shippingLine1,
    order.shippingLine2,
    `${order.shippingCity}, ${order.shippingState} ${order.shippingPostalCode}`,
    order.shippingCountry,
  ].filter(Boolean)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="headline text-xl tracking-wide uppercase flex items-center gap-3 flex-wrap">
            {order.orderNumber}
            <StatusBadge status={nextStatus} />
          </DialogTitle>
          <DialogDescription>
            Placed {formatDateTime(order.placedAt)} — {order.email} — paid by {order.paymentMethod.toLowerCase()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1">
          <p className={cn(tableHeadLabel, 'text-xs mb-2')}>Items</p>
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
              <img
                src={item.imageUrl ?? '/logo.svg'}
                alt=""
                className="size-12 rounded border border-border bg-secondary object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {item.colorName} / {item.size} — <span className="font-mono">{item.sku}</span>
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-semibold tabular-nums">{formatPrice(item.lineTotalCents)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatPrice(item.unitPriceCents)} × {item.quantity}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-1.5 text-sm">
            <p className={cn(tableHeadLabel, 'text-xs mb-2')}>Totals</p>
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPrice(order.subtotalCents)}</span>
            </div>
            {order.discountCents > 0 && (
              <div className="flex justify-between text-accent">
                <span>Discount</span>
                <span className="tabular-nums">-{formatPrice(order.discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span className="tabular-nums">{order.shippingCents === 0 ? 'Free' : formatPrice(order.shippingCents)}</span>
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(order.totalCents)}</span>
            </div>
          </div>

          <div className="space-y-1 text-sm">
            <p className={cn(tableHeadLabel, 'text-xs mb-2')}>Ship to</p>
            <p className="font-medium">{order.shippingName}</p>
            {order.shippingPhone && <p className="text-muted-foreground">{order.shippingPhone}</p>}
            {address.map((line, i) => (
              <p key={i} className="text-muted-foreground">{line}</p>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border">
          <Select value={nextStatus} onValueChange={setNextStatus}>
            <SelectTrigger className="w-44" aria-label="Order status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="uppercase tracking-wider"
            disabled={updateStatus.isPending}
            onClick={() =>
              updateStatus.mutate(
                { id: order.id, status: nextStatus },
                { onSuccess: (updated) => setNextStatus(updated.status) }
              )
            }
          >
            {updateStatus.isPending && <Spinner className="size-4" />} Update Status
          </Button>
          <p className="text-xs text-muted-foreground sm:ml-auto">
            Cancelling restocks inventory automatically.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ---------- orders tab ----------

export function OrdersTab() {
  const [status, setStatus] = useState('ALL')
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(1)
  const [viewing, setViewing] = useState<OrderView | null>(null)

  const { data, isLoading } = useAdminOrders({ status: status === 'ALL' ? undefined : status, q: term, page })
  const updateStatus = useUpdateOrderStatus()

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Order number or email…"
            aria-label="Search orders"
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-full" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <AdminPanel title="Orders">
        {isLoading ? (
          <TableSkeleton rows={6} />
        ) : (data?.items.length ?? 0) === 0 ? (
          <PanelEmpty>No orders match these filters.</PanelEmpty>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Order</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 hidden md:table-cell')}>Customer</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 text-right')}>Items</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 text-right')}>Total</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Status</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 hidden lg:table-cell')}>Placed</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Update</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 text-right')}>View</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.map((o) => (
                  <TableRow
                    key={o.id}
                    className="cursor-pointer"
                    onClick={() => setViewing(o)}
                  >
                    <TableCell className="px-4 sm:px-5 font-medium">{o.orderNumber}</TableCell>
                    <TableCell className="px-4 sm:px-5 hidden md:table-cell text-muted-foreground text-xs">
                      {o.email}
                    </TableCell>
                    <TableCell className="px-4 sm:px-5 text-right tabular-nums">{o.items.length}</TableCell>
                    <TableCell className="px-4 sm:px-5 text-right font-semibold tabular-nums">
                      {formatPrice(o.totalCents)}
                    </TableCell>
                    <TableCell className="px-4 sm:px-5" onClick={(e) => e.stopPropagation()}>
                      <StatusBadge status={o.status} />
                    </TableCell>
                    <TableCell className="px-4 sm:px-5 hidden lg:table-cell text-xs text-muted-foreground">
                      {formatDateTime(o.placedAt)}
                    </TableCell>
                    <TableCell className="px-4 sm:px-5" onClick={(e) => e.stopPropagation()}>
                      <Select
                        value={o.status}
                        onValueChange={(v) => updateStatus.mutate({ id: o.id, status: v })}
                      >
                        <SelectTrigger size="sm" className="w-36" aria-label={`Update status for ${o.orderNumber}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ORDER_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="px-4 sm:px-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setViewing(o)}
                        aria-label={`View order ${o.orderNumber}`}
                      >
                        <Eye className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {(data?.pages ?? 1) > 1 && (
              <Pager page={data?.page ?? 1} pages={data?.pages ?? 1} total={data?.total ?? 0} onChange={setPage} />
            )}
          </>
        )}
      </AdminPanel>

      <OrderDetailDialog
        order={viewing}
        open={!!viewing}
        onOpenChange={(o) => !o && setViewing(null)}
      />
    </div>
  )
}
