'use client'

import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Header } from '@/components/velora/header'
import { Footer } from '@/components/velora/footer'
import { HomeView } from '@/components/velora/home'
import { ShopView } from '@/components/velora/shop'
import { ProductView } from '@/components/velora/product'
import { CartView } from '@/components/velora/cart'
import { CheckoutView, OrderSuccessView } from '@/components/velora/checkout'
import { LoginView, RegisterView } from '@/components/velora/auth'
import { AccountView } from '@/components/velora/account'
import { AboutView, ContactView, TrackView } from '@/components/velora/pages'
import { ChatWidget } from '@/components/velora/chat-widget'
import { AdminView } from '@/components/velora/admin'
import { navigate, useRoute } from '@/lib/router'
import { useAuth } from '@/lib/stores'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/velora/ui-bits'

function CurrentView() {
  const route = useRoute()
  const root = route.segments[0] ?? 'home'

  switch (root) {
    case '':
    case 'home':
      return <HomeView />
    case 'shop':
      return <ShopView mode="shop" />
    case 'men':
      return <ShopView mode="men" />
    case 'women':
      return <ShopView mode="women" />
    case 'search':
      return <ShopView mode="search" />
    case 'product':
      return <ProductView slug={route.segments[1] ?? ''} />
    case 'cart':
      return <CartView />
    case 'checkout':
      return <CheckoutView />
    case 'order-success':
      return <OrderSuccessView />
    case 'login':
      return <LoginView />
    case 'register':
      return <RegisterView />
    case 'account':
      return <AccountView />
    case 'track':
      return <TrackView />
    case 'about':
      return <AboutView />
    case 'contact':
      return <ContactView />
    case 'admin':
      return <AdminView />
    default:
      return (
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
          <EmptyState
            title="404 - Off the map"
            message="This page does not exist. The drop, however, does."
            action={<Button className="uppercase tracking-wider" onClick={() => navigate('/')}>Back Home</Button>}
          />
        </div>
      )
  }
}

function VeloraApp() {
  const refresh = useAuth((s) => s.refresh)

  useEffect(() => {
    void refresh()
  }, [refresh])

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1">
        <CurrentView />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  )
}

export default function Page() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <VeloraApp />
    </QueryClientProvider>
  )
}
