'use client'

import { create } from 'zustand'
import type { OrderView, UserView } from '@/lib/types'

// ---- auth ----
type AuthState = {
  user: UserView | null
  ready: boolean
  setUser: (user: UserView | null) => void
  refresh: () => Promise<void>
  logout: () => Promise<void>
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  setUser: (user) => set({ user, ready: true }),
  refresh: async () => {
    try {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      set({ user: data.user ?? null, ready: true })
    } catch {
      set({ user: null, ready: true })
    }
  },
  logout: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore network errors on logout
    }
    set({ user: null })
  },
}))

// ---- last placed order (guest checkout success page) ----
type OrderState = {
  lastOrder: OrderView | null
  setLastOrder: (order: OrderView) => void
  clearLastOrder: () => void
}

export const useLastOrder = create<OrderState>((set) => ({
  lastOrder: null,
  setLastOrder: (lastOrder) => set({ lastOrder }),
  clearLastOrder: () => set({ lastOrder: null }),
}))
