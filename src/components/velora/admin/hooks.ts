'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '@/hooks/api'
import type { CategoryView, OrderView, ProductDetail } from '@/lib/types'

// ---------- types ----------

export type AdminRecentOrder = {
  id: string
  orderNumber: string
  email: string
  status: string
  totalCents: number
  placedAt: string
  itemCount: number
}

export type AdminLowStockItem = {
  id: string
  sku: string
  size: string
  stock: number
  colorName: string
  productName: string
  productSlug: string
}

export type AdminStats = {
  revenueCents: number
  ordersCount: number
  productsCount: number
  lowStockCount: number
  customersCount: number
  reviewsCount: number
  statusBreakdown: Record<string, number>
  recentOrders: AdminRecentOrder[]
  lowStockItems: AdminLowStockItem[]
}

export type AdminCategory = CategoryView & { productCount: number }

export type AdminProductList = {
  items: ProductDetail[]
  total: number
  page: number
  perPage: number
  pages: number
}

export type AdminOrderList = {
  items: OrderView[]
  total: number
  page: number
  perPage: number
  pages: number
}

export type VariantInput = {
  colorName: string
  colorHex: string
  sizes: { size: string; stock: number }[]
}

export type ProductInput = {
  name: string
  description: string
  details?: string
  categoryId: string
  priceCents: number
  discountPct: number
  gender: 'MEN' | 'WOMEN' | 'UNISEX'
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED'
  isFeatured: boolean
  isNewArrival: boolean
  isBestSeller: boolean
  images: string[]
  variants: VariantInput[]
}

export type ProductEditInput = Omit<ProductInput, 'variants'>

/** Multipart upload (JSON content-type must NOT be set, so plain fetch). */
export async function uploadAdminImage(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
  if (!res.ok) {
    const d = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(d?.error ?? 'Upload failed')
  }
  return ((await res.json()) as { url: string }).url
}

/** Invalidate every admin query plus the storefront caches a mutation can affect. */
function useInvalidateCatalog() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['admin'] })
    void qc.invalidateQueries({ queryKey: ['products'] })
    void qc.invalidateQueries({ queryKey: ['product'] })
    void qc.invalidateQueries({ queryKey: ['home'] })
  }
}

// ---------- stats ----------

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api<AdminStats>('/api/admin/stats'),
  })
}

// ---------- products ----------

export function useAdminProducts(params: { q?: string; page?: number }) {
  const q = params.q?.trim() ?? ''
  const page = params.page && params.page > 1 ? params.page : 1
  const qs = new URLSearchParams()
  if (q) qs.set('q', q)
  if (page > 1) qs.set('page', String(page))
  const s = qs.toString()
  return useQuery({
    queryKey: ['admin', 'products', q, page],
    queryFn: () => api<AdminProductList>(`/api/admin/products${s ? `?${s}` : ''}`),
    placeholderData: (prev) => prev,
  })
}

export function useCreateProduct() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (body: ProductInput) =>
      api<ProductDetail>('/api/admin/products', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (p) => {
      toast.success(`Product "${p.name}" created`)
      invalidate()
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateProduct() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ProductEditInput }) =>
      api<ProductDetail>(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: (p) => {
      toast.success(`Product "${p.name}" updated`)
      invalidate()
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteProduct() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (id: string) => api<{ success: true }>(`/api/admin/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Product deleted')
      invalidate()
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAddVariant() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: VariantInput }) =>
      api<ProductDetail>(`/api/admin/products/${id}/variants`, { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (p) => {
      toast.success(`Color added to "${p.name}"`)
      invalidate()
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

// ---------- inventory ----------

export function useUpdateInventory() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (updates: { inventoryItemId: string; stock: number }[]) =>
      api<{ success: true; updated: number }>('/api/admin/inventory', {
        method: 'PUT',
        body: JSON.stringify({ updates }),
      }),
    onSuccess: (d) => {
      toast.success(`Updated ${d.updated} stock level${d.updated === 1 ? '' : 's'}`)
      invalidate()
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

// ---------- orders ----------

export function useAdminOrders(params: { status?: string; q?: string; page?: number }) {
  const status = params.status ?? ''
  const q = params.q?.trim() ?? ''
  const page = params.page && params.page > 1 ? params.page : 1
  const qs = new URLSearchParams()
  if (status) qs.set('status', status)
  if (q) qs.set('q', q)
  if (page > 1) qs.set('page', String(page))
  const s = qs.toString()
  return useQuery({
    queryKey: ['admin', 'orders', status, q, page],
    queryFn: () => api<AdminOrderList>(`/api/admin/orders${s ? `?${s}` : ''}`),
    placeholderData: (prev) => prev,
  })
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api<OrderView>(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: (o) => {
      toast.success(`Order ${o.orderNumber} marked ${o.status}`)
      void qc.invalidateQueries({ queryKey: ['admin'] })
      void qc.invalidateQueries({ queryKey: ['orders'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

// ---------- categories ----------

export function useAdminCategories() {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => api<{ items: AdminCategory[] }>('/api/admin/categories'),
  })
}

export function useCreateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { name: string; description?: string; imageUrl?: string }) =>
      api<{ category: AdminCategory }>('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (d) => {
      toast.success(`Category "${d.category.name}" saved`)
      void qc.invalidateQueries({ queryKey: ['admin'] })
      void qc.invalidateQueries({ queryKey: ['categories'] })
      void qc.invalidateQueries({ queryKey: ['home'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { name: string; description?: string; imageUrl?: string } }) =>
      api<{ category: AdminCategory }>(`/api/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: (d) => {
      toast.success(`Category "${d.category.name}" updated`)
      void qc.invalidateQueries({ queryKey: ['admin'] })
      void qc.invalidateQueries({ queryKey: ['categories'] })
      void qc.invalidateQueries({ queryKey: ['products'] })
      void qc.invalidateQueries({ queryKey: ['home'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ success: true }>(`/api/admin/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Category deleted')
      void qc.invalidateQueries({ queryKey: ['admin'] })
      void qc.invalidateQueries({ queryKey: ['categories'] })
      void qc.invalidateQueries({ queryKey: ['products'] })
      void qc.invalidateQueries({ queryKey: ['home'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
