'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth, useLastOrder } from '@/lib/stores'
import type {
  AddressView,
  CartView,
  CategoryView,
  Facets,
  HomeData,
  OrderView,
  ProductDetail,
  ProductListResponse,
  ProductSummary,
  ReviewView,
  UserView,
} from '@/lib/types'

/** JSON fetch wrapper with consistent error handling. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  let data: unknown
  try {
    data = await res.json()
  } catch {
    if (res.ok) throw new Error('The server returned an invalid response.')
  }
  const message =
    typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string'
      ? data.error
      : `Request failed (${res.status})`
  if (!res.ok) throw new Error(message)
  return data as T
}

// ---------- catalog ----------

export function useProducts(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString()
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => api<ProductListResponse>(`/api/products${qs ? `?${qs}` : ''}`),
  })
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => api<ProductDetail>(`/api/products/${slug}`),
    enabled: !!slug,
  })
}

export function useRelated(slug: string) {
  return useQuery({
    queryKey: ['related', slug],
    queryFn: () => api<{ items: ProductSummary[] }>(`/api/products/${slug}/related`),
    enabled: !!slug,
  })
}

export function useReviews(slug: string) {
  return useQuery({
    queryKey: ['reviews', slug],
    queryFn: () => api<{ items: ReviewView[] }>(`/api/products/${slug}/reviews`),
    enabled: !!slug,
  })
}

export function useSubmitReview(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { rating: number; title?: string; comment: string }) =>
      api<{ review: ReviewView }>(`/api/products/${slug}/reviews`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      toast.success('Thanks — your review is live.')
      qc.invalidateQueries({ queryKey: ['reviews', slug] })
      qc.invalidateQueries({ queryKey: ['product', slug] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useHome() {
  return useQuery({ queryKey: ['home'], queryFn: () => api<HomeData>('/api/home') })
}

export function useFacets() {
  return useQuery({ queryKey: ['facets'], queryFn: () => api<Facets>('/api/facets') })
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ items: CategoryView[] }>('/api/categories'),
  })
}

// ---------- cart ----------

export function useCart() {
  return useQuery({ queryKey: ['cart'], queryFn: () => api<CartView>('/api/cart') })
}

export function useAddToCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { inventoryItemId: string; quantity?: number }) =>
      api<CartView>('/api/cart/items', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (cart) => {
      qc.setQueryData(['cart'], cart)
      toast.success('Added to cart')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      api<CartView>(`/api/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
    onSuccess: (cart) => qc.setQueryData(['cart'], cart),
    onError: (e: Error) => {
      toast.error(e.message)
      qc.invalidateQueries({ queryKey: ['cart'] })
    },
  })
}

export function useRemoveCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<CartView>(`/api/cart/items/${id}`, { method: 'DELETE' }),
    onSuccess: (cart) => {
      qc.setQueryData(['cart'], cart)
      toast.success('Removed from cart')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

// ---------- auth ----------

export function useLogin() {
  const setUser = useAuth((s) => s.setUser)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      api<UserView>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (user) => {
      setUser(user)
      qc.invalidateQueries({ queryKey: ['cart'] }) // cart merges server-side
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`)
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useRegister() {
  const setUser = useAuth((s) => s.setUser)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { name: string; email: string; password: string }) =>
      api<UserView>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (user) => {
      setUser(user)
      qc.invalidateQueries({ queryKey: ['cart'] })
      toast.success(`Welcome to VELORA, ${user.name.split(' ')[0]}`)
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useLogout() {
  const logout = useAuth((s) => s.logout)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api<{ success: true }>('/api/auth/logout', { method: 'POST' }),
    onSuccess: async () => {
      await logout()
      qc.clear()
      toast.success('Signed out')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

// ---------- orders ----------

export function useOrders() {
  const user = useAuth((s) => s.user)
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => api<{ items: OrderView[] }>('/api/orders'),
    enabled: !!user,
  })
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => api<OrderView>(`/api/orders/${id}`),
    enabled: !!id,
    retry: false,
  })
}

export function usePlaceOrder() {
  const qc = useQueryClient()
  const setLastOrder = useLastOrder((s) => s.setLastOrder)
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api<OrderView>('/api/orders', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (order) => {
      setLastOrder(order)
      qc.setQueryData(['cart'], { items: [], itemCount: 0, subtotalCents: 0, discountCents: 0, shippingCents: 0, totalCents: 0 })
      qc.invalidateQueries({ queryKey: ['orders'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useTrackOrder() {
  return useMutation({
    mutationFn: ({ number, email }: { number: string; email: string }) =>
      api<{
        orderNumber: string
        status: string
        placedAt: string
        updatedAt: string
        totalCents: number
        itemCount: number
        items: { productName: string; colorName: string; size: string; quantity: number }[]
        shippingTo: string
        paymentMethod: string
      }>(`/api/orders/track?number=${encodeURIComponent(number)}&email=${encodeURIComponent(email)}`),
    onError: (e: Error) => toast.error(e.message),
  })
}

// ---------- account ----------

export function useAccount() {
  const user = useAuth((s) => s.user)
  return useQuery({
    queryKey: ['account'],
    queryFn: () => api<{ user: UserView; addresses: AddressView[] }>('/api/account'),
    enabled: !!user,
  })
}

export function useUpdateProfile() {
  const setUser = useAuth((s) => s.setUser)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { name: string }) =>
      api<{ user: UserView }>('/api/account', { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: (data) => {
      setUser(data.user)
      qc.invalidateQueries({ queryKey: ['account'] })
      toast.success('Profile updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAddAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api<{ address: AddressView }>('/api/account/addresses', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account'] })
      toast.success('Address saved')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<{ address: AddressView }>(`/api/account/addresses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account'] })
      toast.success('Address updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ success: true }>(`/api/account/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account'] })
      toast.success('Address removed')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

// ---------- contact / newsletter ----------

export function useContact() {
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api<{ message: string }>('/api/contact', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (d) => toast.success(d.message),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useNewsletter() {
  return useMutation({
    mutationFn: (body: { email: string }) =>
      api<{ message: string }>('/api/newsletter', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => toast.success('You are on the list.'),
    onError: (e: Error) => toast.error(e.message),
  })
}
