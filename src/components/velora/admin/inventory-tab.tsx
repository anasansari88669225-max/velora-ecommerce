'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ColorDot, Spinner } from '@/components/velora/ui-bits'
import { cn } from '@/lib/utils'
import type { ProductDetail, SizeStock } from '@/lib/types'
import { useAddVariant, useAdminProducts, useUpdateInventory } from './hooks'
import { AdminPanel, HEX_RE, PanelEmpty, STANDARD_SIZES, TableSkeleton, fieldLabel, tableHeadLabel } from './bits'

// ---------- add color dialog ----------

function AddVariantForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const addVariant = useAddVariant()
  const [colorName, setColorName] = useState('')
  const [colorHex, setColorHex] = useState('#1A1A1D')
  const [stocks, setStocks] = useState<Record<string, string>>({})

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const name = colorName.trim()
    const sizes = STANDARD_SIZES.filter((s) => (stocks[s] ?? '').trim() !== '').map((s) => ({
      size: s,
      stock: Number(stocks[s]),
    }))
    if (name.length < 1) return toast.error('Enter a color name.')
    if (!HEX_RE.test(colorHex)) return toast.error('Color hex must look like #1A1A1D.')
    if (sizes.length === 0) return toast.error('Add stock for at least one size.')
    if (sizes.some((s) => !Number.isInteger(s.stock) || s.stock < 0 || s.stock > 9999)) {
      return toast.error('Stock must be a whole number between 0 and 9999.')
    }
    addVariant.mutate(
      { id: productId, body: { colorName: name, colorHex, sizes } },
      { onSuccess: onDone }
    )
  }

  const hexSafe = HEX_RE.test(colorHex) ? colorHex : '#000000'

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="flex items-center gap-2">
        <div className="space-y-1.5 flex-1">
          <Label htmlFor="av-name" className={fieldLabel}>Color name</Label>
          <Input id="av-name" value={colorName} onChange={(e) => setColorName(e.target.value)} placeholder="Sand" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="space-y-1.5 flex-1">
          <Label htmlFor="av-hex" className={fieldLabel}>Hex value</Label>
          <Input id="av-hex" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="font-mono" placeholder="#C9B99A" />
        </div>
        <input
          type="color"
          value={hexSafe}
          onChange={(e) => setColorHex(e.target.value)}
          className="mt-5 h-9 w-14 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-1"
          aria-label="Pick color"
          title="Pick color"
        />
      </div>
      <div className="space-y-2">
        <Label className={fieldLabel}>Stock by size</Label>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {STANDARD_SIZES.map((s) => (
            <label key={s} className="space-y-1 block">
              <span className={cn(fieldLabel, 'text-[10px]')}>{s}</span>
              <Input
                type="number"
                min={0}
                max={9999}
                value={stocks[s] ?? ''}
                onChange={(e) => setStocks((prev) => ({ ...prev, [s]: e.target.value }))}
                placeholder="—"
                aria-label={`Stock for size ${s}`}
                className="h-9"
              />
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Leave a size blank to skip it.</p>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={addVariant.isPending} className="uppercase tracking-wider">
          {addVariant.isPending && <Spinner className="size-4" />} Add Color
        </Button>
      </DialogFooter>
    </form>
  )
}

function AddVariantDialog({
  product,
  open,
  onOpenChange,
}: {
  product: ProductDetail
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="headline text-xl tracking-wide uppercase">Add Color</DialogTitle>
          <DialogDescription>
            Add a new colorway to “{product.name}”. Existing colors are managed below.
          </DialogDescription>
        </DialogHeader>
        {open && <AddVariantForm key={product.id} productId={product.id} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

// ---------- inventory tab ----------

export function InventoryTab({ focusSlug }: { focusSlug: string | null }) {
  const { data, isLoading } = useAdminProducts({})
  const products = data?.items ?? []

  const [selectedId, setSelectedId] = useState('')
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [appliedFocus, setAppliedFocus] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const updateInventory = useUpdateInventory()

  // jump to a product coming from the Overview low-stock list (React's
  // render-phase state adjustment — applies as soon as products resolve)
  if (focusSlug && focusSlug !== appliedFocus) {
    const match = products.find((p) => p.slug === focusSlug)
    if (match) {
      setAppliedFocus(focusSlug)
      setSelectedId(match.id)
      setEdits({})
    }
  }

  const product = products.find((p) => p.id === selectedId) ?? products[0] ?? null

  const stockOf = (row: SizeStock): number => {
    const raw = edits[row.id]
    if (raw === undefined || raw.trim() === '') return row.stock
    return Number(raw)
  }
  const changed = (row: SizeStock): boolean =>
    edits[row.id] !== undefined && edits[row.id].trim() !== '' && Number(edits[row.id]) !== row.stock

  const changeCount = product
    ? product.variants.reduce((n, v) => n + v.sizes.filter(changed).length, 0)
    : 0

  function save() {
    if (!product) return
    const updates: { inventoryItemId: string; stock: number }[] = []
    for (const v of product.variants) {
      for (const row of v.sizes) {
        if (!changed(row)) continue
        const n = stockOf(row)
        if (!Number.isInteger(n) || n < 0 || n > 9999) {
          toast.error(`Stock for ${v.colorName} ${row.size} must be a whole number between 0 and 9999.`)
          return
        }
        updates.push({ inventoryItemId: row.id, stock: n })
      }
    }
    if (updates.length === 0) return
    updateInventory.mutate(updates, { onSuccess: () => setEdits({}) })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end sm:justify-between">
        <div className="space-y-1.5 w-full sm:max-w-xs">
          <Label className={fieldLabel} htmlFor="inv-product">Product</Label>
          <Select
            value={product?.id ?? ''}
            onValueChange={(v) => {
              setSelectedId(v)
              setEdits({})
            }}
          >
            <SelectTrigger id="inv-product" className="w-full" disabled={products.length === 0}>
              <SelectValue placeholder={isLoading ? 'Loading…' : 'Choose product'} />
            </SelectTrigger>
            <SelectContent>
              {products.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setAddOpen(true)} disabled={!product} className="uppercase tracking-wider">
            <Plus className="size-4" /> Add Color
          </Button>
          <Button onClick={save} disabled={changeCount === 0 || updateInventory.isPending} className="uppercase tracking-wider">
            {updateInventory.isPending ? <Spinner className="size-4" /> : <Save className="size-4" />}
            Save Changes{changeCount > 0 ? ` (${changeCount})` : ''}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <AdminPanel title="Stock levels">
          <TableSkeleton rows={6} />
        </AdminPanel>
      ) : !product ? (
        <AdminPanel title="Stock levels">
          <PanelEmpty>No products yet — create one on the Products tab.</PanelEmpty>
        </AdminPanel>
      ) : (
        <div className="space-y-4">
          {product.variants.length === 0 && (
            <AdminPanel title={`${product.name} — stock levels`}>
              <PanelEmpty>No color variants yet — add the first one.</PanelEmpty>
            </AdminPanel>
          )}
          {product.variants.map((v) => {
            const total = v.sizes.reduce((n, row) => n + stockOf(row), 0)
            return (
              <section key={v.id} className="rounded-lg border border-border bg-card overflow-hidden">
                <div className="flex items-center gap-3 px-4 sm:px-5 py-3 border-b border-border">
                  <ColorDot name={v.colorName} hex={v.colorHex} />
                  <p className="text-sm font-medium">{v.colorName}</p>
                  <p className="text-xs font-mono text-muted-foreground">{v.colorHex}</p>
                  <span className="ml-auto flex items-center gap-2">
                    <span className={cn(tableHeadLabel, 'text-[10px]')}>Total</span>
                    <span className={cn('text-sm font-semibold tabular-nums', total === 0 && 'text-destructive')}>
                      {total}
                    </span>
                  </span>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Size</TableHead>
                      <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>SKU</TableHead>
                      <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 w-32')}>Stock</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {v.sizes.map((row) => {
                      const isChanged = changed(row)
                      return (
                        <TableRow key={row.id}>
                          <TableCell className="px-4 sm:px-5 font-medium">{row.size}</TableCell>
                          <TableCell className="px-4 sm:px-5 font-mono text-xs text-muted-foreground">{row.sku}</TableCell>
                          <TableCell className="px-4 sm:px-5">
                            <Input
                              type="number"
                              min={0}
                              max={9999}
                              value={edits[row.id] ?? String(row.stock)}
                              onChange={(e) => setEdits((prev) => ({ ...prev, [row.id]: e.target.value }))}
                              aria-label={`Stock for ${product.name} ${v.colorName} ${row.size}`}
                              className={cn('h-8 w-24 tabular-nums', isChanged && 'border-accent text-accent font-semibold')}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </section>
            )
          })}
        </div>
      )}

      {product && (
        <AddVariantDialog product={product} open={addOpen} onOpenChange={setAddOpen} />
      )}
    </div>
  )
}
