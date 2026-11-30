'use client'

import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { useMutation } from '@tanstack/react-query'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Spinner } from '@/components/velora/ui-bits'
import { useCategories } from '@/hooks/api'
import { cn } from '@/lib/utils'
import { GENDERS, PRODUCT_STATUSES } from '@/lib/constants'
import { formatPrice } from '@/lib/format'
import type { ProductDetail } from '@/lib/types'
import {
  uploadAdminImage,
  useAdminProducts,
  useCreateProduct,
  useDeleteProduct,
  useUpdateProduct,
  type ProductEditInput,
  type ProductInput,
  type VariantInput,
} from './hooks'
import { AdminPanel, HEX_RE, Pager, PanelEmpty, STANDARD_SIZES, TableSkeleton, fieldLabel, tableHeadLabel } from './bits'

type VariantRow = { colorName: string; colorHex: string; stocks: Record<string, string> }

// ---------- product form dialog ----------

function ProductForm({ product, onDone }: { product: ProductDetail | null; onDone: () => void }) {
  const create = useCreateProduct()
  const update = useUpdateProduct()
  const { data: cats } = useCategories()

  const [name, setName] = useState(product?.name ?? '')
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [details, setDetails] = useState(product?.details ?? '')
  const [price, setPrice] = useState(product ? (product.priceCents / 100).toFixed(2) : '')
  const [discount, setDiscount] = useState(product ? String(product.discountPct) : '0')
  const [gender, setGender] = useState<'MEN' | 'WOMEN' | 'UNISEX'>(product?.gender ?? 'MEN')
  const [status, setStatus] = useState<'ACTIVE' | 'DRAFT' | 'ARCHIVED'>('ACTIVE')
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false)
  const [isNewArrival, setIsNewArrival] = useState(product?.isNewArrival ?? false)
  const [isBestSeller, setIsBestSeller] = useState(product?.isBestSeller ?? false)
  const [images, setImages] = useState<string[]>(product ? product.images.map((i) => i.url) : [])
  const [variants, setVariants] = useState<VariantRow[]>([{ colorName: '', colorHex: '#1A1A1D', stocks: {} }])

  const pending = create.isPending || update.isPending

  const upload = useMutation({
    mutationFn: uploadAdminImage,
    onSuccess: (url) => {
      setImages((prev) => (prev.length >= 8 ? prev : [...prev, url]))
      toast.success('Image uploaded')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const fileRef = useRef<HTMLInputElement>(null)

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same file again
    if (file) upload.mutate(file)
  }

  function setStock(vi: number, size: string, value: string) {
    setVariants((prev) =>
      prev.map((v, i) => (i === vi ? { ...v, stocks: { ...v.stocks, [size]: value } } : v))
    )
  }

  function buildVariants(): { ok: true; variants: VariantInput[] } | { ok: false; error: string } {
    const out: VariantInput[] = []
    for (const [i, row] of variants.entries()) {
      const colorName = row.colorName.trim()
      const sizes = STANDARD_SIZES.filter((s) => (row.stocks[s] ?? '').trim() !== '').map((s) => ({
        size: s,
        stock: Number(row.stocks[s]),
      }))
      if (!colorName && sizes.length === 0) continue // untouched row
      if (!colorName) return { ok: false, error: `Variant ${i + 1}: enter a color name.` }
      if (!HEX_RE.test(row.colorHex)) return { ok: false, error: `Color "${colorName}": hex must look like #1A1A1D.` }
      if (sizes.length === 0) return { ok: false, error: `Color "${colorName}": add stock for at least one size.` }
      for (const s of sizes) {
        if (!Number.isInteger(s.stock) || s.stock < 0 || s.stock > 9999) {
          return { ok: false, error: `Color "${colorName}" size ${s.size}: stock must be a whole number 0–9999.` }
        }
      }
      out.push({ colorName, colorHex: row.colorHex, sizes })
    }
    if (out.length === 0) return { ok: false, error: 'Add at least one color with stock for one size.' }
    return { ok: true, variants: out }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmedName = name.trim()
    const trimmedDesc = description.trim()
    const priceNum = Number(price)
    const discountNum = discount.trim() === '' ? 0 : Number(discount)
    const cleanImages = images.map((s) => s.trim()).filter(Boolean)

    if (trimmedName.length < 2) return toast.error('Product name is required (min 2 characters).')
    if (!categoryId) return toast.error('Pick a category.')
    if (trimmedDesc.length < 10) return toast.error('Description needs at least 10 characters.')
    if (!Number.isFinite(priceNum) || priceNum < 1) return toast.error('Enter a price of at least $1.00.')
    const priceCents = Math.round(priceNum * 100)
    if (priceCents > 1_000_000) return toast.error('Price cannot exceed $10,000.00.')
    if (!Number.isInteger(discountNum) || discountNum < 0 || discountNum > 90) {
      return toast.error('Discount must be a whole number between 0 and 90.')
    }
    if (cleanImages.length > 8) return toast.error('A product can have at most 8 images.')

    const base = {
      name: trimmedName,
      categoryId,
      description: trimmedDesc,
      details: details.trim(),
      priceCents,
      discountPct: discountNum,
      gender,
      status,
      isFeatured,
      isNewArrival,
      isBestSeller,
      images: cleanImages,
    }

    if (product) {
      const body: ProductEditInput = base
      update.mutate({ id: product.id, body }, { onSuccess: onDone })
    } else {
      const built = buildVariants()
      if (!built.ok) return toast.error(built.error)
      const body: ProductInput = { ...base, variants: built.variants }
      create.mutate(body, { onSuccess: onDone })
    }
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="pf-name" className={fieldLabel}>Name</Label>
          <Input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Apex Oversized Hoodie" required />
        </div>
        <div className="space-y-1.5">
          <Label className={fieldLabel}>Category</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-full" aria-label="Category">
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              {cats?.items.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="pf-price" className={fieldLabel}>Price (USD)</Label>
          <Input id="pf-price" type="number" min={1} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="99.00" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pf-discount" className={fieldLabel}>Discount %</Label>
          <Input id="pf-discount" type="number" min={0} max={90} step={1} value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className={fieldLabel}>Collection</Label>
          <Select value={gender} onValueChange={(v: 'MEN' | 'WOMEN' | 'UNISEX') => setGender(v)}>
            <SelectTrigger className="w-full" aria-label="Collection">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GENDERS.map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className={fieldLabel}>Status</Label>
          <Select value={status} onValueChange={(v: 'ACTIVE' | 'DRAFT' | 'ARCHIVED') => setStatus(v)}>
            <SelectTrigger className="w-full" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRODUCT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pf-desc" className={fieldLabel}>Description</Label>
        <Textarea id="pf-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="At least 10 characters…" rows={3} required />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pf-details" className={fieldLabel}>Details (optional)</Label>
        <Textarea id="pf-details" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Fabric, fit, care instructions…" rows={2} />
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={isFeatured} onCheckedChange={(v) => setIsFeatured(v === true)} aria-label="Featured" />
          Featured
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={isNewArrival} onCheckedChange={(v) => setIsNewArrival(v === true)} aria-label="New arrival" />
          New Arrival
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={isBestSeller} onCheckedChange={(v) => setIsBestSeller(v === true)} aria-label="Best seller" />
          Best Seller
        </label>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label className={fieldLabel}>Images ({images.length}/8)</Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setImages((prev) => (prev.length >= 8 ? prev : [...prev, '']))}
              disabled={images.length >= 8}
            >
              <Plus className="size-3.5" /> URL
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={upload.isPending || images.length >= 8}>
              {upload.isPending ? <Spinner className="size-3.5" /> : <Upload className="size-3.5" />} Upload
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={onFile}
              aria-label="Upload product image"
            />
          </div>
        </div>
        {images.length === 0 && <p className="text-xs text-muted-foreground">No images yet — upload a file or paste a URL.</p>}
        <div className="space-y-2">
          {images.map((url, i) => (
            <div key={i} className="flex items-center gap-2">
              <img src={url || '/logo.svg'} alt="" className="size-10 rounded border border-border bg-secondary object-cover shrink-0" />
              <Input
                value={url}
                onChange={(e) => setImages((prev) => prev.map((u, j) => (j === i ? e.target.value : u)))}
                placeholder="/images/products/…"
                aria-label={`Image ${i + 1} URL`}
                className="h-9"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                aria-label={`Remove image ${i + 1}`}
                className="shrink-0 hover:text-destructive"
              >
                <X className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {product ? (
        <p className="text-xs text-muted-foreground border border-dashed border-border rounded-md px-3 py-2.5">
          Variants and stock levels are managed on the Inventory tab.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Label className={fieldLabel}>Color variants</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setVariants((prev) => [...prev, { colorName: '', colorHex: '#1A1A1D', stocks: {} }])}
            >
              <Plus className="size-3.5" /> Color
            </Button>
          </div>
          {variants.map((v, vi) => {
            const hexSafe = HEX_RE.test(v.colorHex) ? v.colorHex : '#000000'
            return (
              <div key={vi} className="rounded-md border border-border p-3 space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    value={v.colorName}
                    onChange={(e) => setVariants((prev) => prev.map((r, i) => (i === vi ? { ...r, colorName: e.target.value } : r)))}
                    placeholder="Color name (e.g. Black)"
                    aria-label={`Variant ${vi + 1} color name`}
                    className="h-9 flex-1"
                  />
                  <input
                    type="color"
                    value={hexSafe}
                    onChange={(e) => setVariants((prev) => prev.map((r, i) => (i === vi ? { ...r, colorHex: e.target.value } : r)))}
                    className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-1"
                    aria-label={`Variant ${vi + 1} color picker`}
                    title="Pick color"
                  />
                  <Input
                    value={v.colorHex}
                    onChange={(e) => setVariants((prev) => prev.map((r, i) => (i === vi ? { ...r, colorHex: e.target.value } : r)))}
                    aria-label={`Variant ${vi + 1} hex value`}
                    className="h-9 w-28 font-mono shrink-0"
                    placeholder="#1A1A1D"
                  />
                  {variants.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== vi))}
                      aria-label={`Remove variant ${vi + 1}`}
                      className="shrink-0 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {STANDARD_SIZES.map((s) => (
                    <label key={s} className="space-y-1 block">
                      <span className={cn(fieldLabel, 'text-[10px]')}>{s}</span>
                      <Input
                        type="number"
                        min={0}
                        max={9999}
                        value={v.stocks[s] ?? ''}
                        onChange={(e) => setStock(vi, s, e.target.value)}
                        placeholder="—"
                        aria-label={`Stock for size ${s}`}
                        className="h-9"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
          <p className="text-xs text-muted-foreground">Leave a size blank to skip it. Only colors with stock are created.</p>
        </div>
      )}

      <DialogFooter className="gap-2">
        <p className="mr-auto text-xs text-muted-foreground hidden sm:block">
          {product ? 'Changes apply immediately to the storefront.' : 'The product goes live as soon as you create it.'}
        </p>
        <Button type="submit" disabled={pending} className="uppercase tracking-wider">
          {pending && <Spinner className="size-4" />}
          {product ? 'Save Product' : 'Create Product'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ProductFormDialog({
  product,
  open,
  onOpenChange,
}: {
  product: ProductDetail | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="headline text-xl tracking-wide uppercase">
            {product ? 'Edit Product' : 'New Product'}
          </DialogTitle>
          <DialogDescription>
            {product
              ? `Update the listing for “${product.name}”.`
              : 'Create a listing — set at least one color with stock so it can be sold.'}
          </DialogDescription>
        </DialogHeader>
        {open && <ProductForm key={product ? product.id : 'new'} product={product} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

// ---------- products table ----------

export function ProductsTab() {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProductDetail | null>(null)
  const [deleting, setDeleting] = useState<ProductDetail | null>(null)

  const { data, isLoading } = useAdminProducts({ q: term, page })
  const deleteProduct = useDeleteProduct()

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (p: ProductDetail) => {
    setEditing(p)
    setFormOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or slug…"
            aria-label="Search products"
            className="pl-9"
          />
        </div>
        <Button onClick={openCreate} className="uppercase tracking-wider">
          <Plus className="size-4" /> Add Product
        </Button>
      </div>

      <AdminPanel title="Catalog">
        {isLoading ? (
          <TableSkeleton rows={6} />
        ) : (data?.items.length ?? 0) === 0 ? (
          <PanelEmpty>{term ? `No products match “${term}”.` : 'No products yet — add your first one.'}</PanelEmpty>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Product</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 hidden md:table-cell')}>Category</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Price</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 hidden lg:table-cell')}>Gender</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Status</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 text-right')}>Stock</TableHead>
                  <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 text-right')}>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.map((p) => {
                  const stock = p.variants.reduce((s, v) => s + v.totalStock, 0)
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="px-4 sm:px-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.image ?? p.images[0]?.url ?? '/logo.svg'}
                            alt=""
                            className="size-10 rounded border border-border bg-secondary object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium truncate max-w-[180px] sm:max-w-[240px]">{p.name}</p>
                            <p className="text-xs text-muted-foreground truncate max-w-[180px] sm:max-w-[240px]">{p.slug}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 sm:px-5 hidden md:table-cell text-muted-foreground text-xs uppercase tracking-wider">
                        {p.categoryName}
                      </TableCell>
                      <TableCell className="px-4 sm:px-5">
                        {p.discountPct > 0 ? (
                          <span className="block">
                            <span className="text-xs text-muted-foreground line-through">{formatPrice(p.priceCents)}</span>
                            <span className="block text-accent font-semibold tabular-nums">{formatPrice(p.effectivePriceCents)}</span>
                          </span>
                        ) : (
                          <span className="tabular-nums">{formatPrice(p.priceCents)}</span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 sm:px-5 hidden lg:table-cell text-muted-foreground text-xs uppercase tracking-wider">
                        {p.gender}
                      </TableCell>
                      <TableCell className="px-4 sm:px-5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider',
                            p.inStock ? 'text-emerald-400' : 'text-destructive'
                          )}
                        >
                          <span className={cn('size-1.5 rounded-full', p.inStock ? 'bg-emerald-400' : 'bg-destructive')} />
                          {p.inStock ? 'Live' : 'Out'}
                        </span>
                      </TableCell>
                      <TableCell className={cn('px-4 sm:px-5 text-right font-semibold tabular-nums', stock === 0 && 'text-destructive')}>
                        {stock}
                      </TableCell>
                      <TableCell className="px-4 sm:px-5 text-right">
                        <div className="inline-flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleting(p)}
                            aria-label={`Delete ${p.name}`}
                            className="hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            {(data?.pages ?? 1) > 1 && (
              <Pager page={data?.page ?? 1} pages={data?.pages ?? 1} total={data?.total ?? 0} onChange={setPage} />
            )}
          </>
        )}
      </AdminPanel>

      <ProductFormDialog
        product={editing}
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o)
          if (!o) setEditing(null)
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the product, its variants and inventory. Orders that already reference it keep
              their history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault() // keep the dialog open until the request settles
                if (deleting) {
                  deleteProduct.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
                }
              }}
            >
              {deleteProduct.isPending && <Spinner className="size-4" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
