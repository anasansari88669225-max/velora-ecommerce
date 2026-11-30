'use client'

import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/** Shared label style used across the admin dashboard. */
export const fieldLabel = 'text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground'

/** Standard apparel sizes offered in the admin variant builders. */
export const STANDARD_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const

/** Valid 6-digit hex color, e.g. #1A1A1D. */
export const HEX_RE = /^#[0-9a-fA-F]{6}$/

/** Uppercase small header text used in table headers and panel titles. */
export const tableHeadLabel = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground'

export function StatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: ReactNode
  hint?: string
  accent?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-card p-4 sm:p-5 transition-colors',
        accent && 'border-accent/60'
      )}
    >
      <p className={cn(fieldLabel, 'mb-2')}>{label}</p>
      <p className={cn('headline text-2xl sm:text-3xl tabular-nums', accent && 'text-accent')}>{value}</p>
      {hint && <p className="text-xs text-muted-foreground mt-1.5 truncate">{hint}</p>}
    </div>
  )
}

export function AdminPanel({
  title,
  action,
  children,
  className,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-lg border border-border bg-card overflow-hidden flex flex-col', className)}>
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-border">
        <h2 className={cn(tableHeadLabel, 'text-xs')}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 p-4 sm:p-5">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-11 w-full bg-secondary" />
      ))}
    </div>
  )
}

export function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-muted-foreground">{children}</p>
}

export function PanelError({ children }: { children: ReactNode }) {
  return (
    <p className="px-5 py-10 text-center text-sm text-destructive" role="alert">
      {children}
    </p>
  )
}

/** Compact pager used under the products/orders tables. */
export function Pager({
  page,
  pages,
  total,
  onChange,
}: {
  page: number
  pages: number
  total: number
  onChange: (page: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-border">
      <p className="text-xs text-muted-foreground">
        {total} result{total === 1 ? '' : 's'}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-md border border-border hover:border-foreground disabled:opacity-40 disabled:hover:border-border transition-colors"
        >
          Prev
        </button>
        <span className="text-xs text-muted-foreground tabular-nums">
          Page {page} / {Math.max(1, pages)}
        </span>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
          className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-md border border-border hover:border-foreground disabled:opacity-40 disabled:hover:border-border transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  )
}
