'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useAuth } from '@/lib/stores'
import { navigate, useRoute } from '@/lib/router'
import { useCart, useLogout, useProducts } from '@/hooks/api'
import { formatPrice } from '@/lib/format'
import { cn } from '@/lib/utils'

const NAV = [
  { label: 'Shop', path: '/shop' },
  { label: 'Men', path: '/men' },
  { label: 'Women', path: '/women' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
]

function Logo() {
  return (
    <button
      type="button"
      onClick={() => navigate('/')}
      className="headline text-xl sm:text-2xl tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring px-1"
      aria-label="VELORA home"
    >
      VELORA<span className="text-accent">.</span>
    </button>
  )
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const { data, isFetching } = useProducts(
    debounced ? { q: debounced, perPage: '6' } : { perPage: '6', sort: 'best' }
  )

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 60)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300)
    return () => clearTimeout(t)
  }, [q])

  if (!open) return null

  return (
    <div className="absolute inset-x-0 top-full border-b border-border bg-popover/95 backdrop-blur supports-[backdrop-filter]:bg-popover/85">
      <div className="mx-auto max-w-3xl px-4 py-6">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!q.trim()) return
            navigate(`/search?q=${encodeURIComponent(q.trim())}`)
            onClose()
          }}
          className="flex items-center gap-3 border-b border-border pb-3"
        >
          <Search className="size-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search hoodies, cargos, tees..."
            className="w-full bg-transparent text-lg outline-none placeholder:text-muted-foreground"
            aria-label="Search products"
          />
          {isFetching && <span className="size-4 rounded-full border-2 border-muted-foreground border-t-accent animate-spin" />}
          <Button type="submit" size="sm" variant="secondary" className="uppercase tracking-wider">
            Search
          </Button>
        </form>

        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            {debounced ? 'Results' : 'Popular right now'}
          </p>
          <div className="grid gap-1">
            {data?.items.length === 0 && (
              <p className="text-sm text-muted-foreground py-2">
                Nothing found for &quot;{debounced}&quot;. Try another term.
              </p>
            )}
            {data?.items.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  navigate(`/product/${p.slug}`)
                  onClose()
                }}
                className="flex items-center gap-3 rounded-md p-2 text-left hover:bg-secondary transition-colors"
              >
                { }
                <img src={p.image ?? '/logo.svg'} alt="" className="size-11 rounded object-cover bg-secondary" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">{p.name}</span>
                  <span className="block text-xs text-muted-foreground">{p.categoryName}</span>
                </span>
                <span className="text-sm font-semibold">{formatPrice(p.effectivePriceCents)}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function Header() {
  const route = useRoute()
  const user = useAuth((s) => s.user)
  const { data: cart } = useCart()
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const logout = useLogout()

  const itemCount = cart?.itemCount ?? 0
  const activePath = `/${route.segments[0] ?? ''}`

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* left: mobile menu + logo */}
          <div className="flex items-center gap-2">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 bg-background border-border p-0">
                <SheetHeader className="border-b border-border p-4">
                  <SheetTitle className="headline text-xl text-left">
                    VELORA<span className="text-accent">.</span>
                  </SheetTitle>
                </SheetHeader>
                <nav className="p-4 flex flex-col gap-1" aria-label="Mobile navigation">
                  {NAV.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path)
                        setMenuOpen(false)
                      }}
                      className={cn(
                        'text-left px-3 py-3 rounded-md text-sm font-medium uppercase tracking-wider hover:bg-secondary',
                        activePath === item.path && 'text-accent'
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                  <div className="border-t border-border my-3" />
                  {user ? (
                    <>
                      <button type="button" onClick={() => { navigate('/account'); setMenuOpen(false) }} className="text-left px-3 py-3 rounded-md text-sm hover:bg-secondary">
                        My Account
                      </button>
                      <button type="button" onClick={() => { navigate('/track'); setMenuOpen(false) }} className="text-left px-3 py-3 rounded-md text-sm hover:bg-secondary">
                        Track Order
                      </button>
                      {user.role === 'ADMIN' && (
                        <button type="button" onClick={() => { navigate('/admin'); setMenuOpen(false) }} className="text-left px-3 py-3 rounded-md text-sm text-accent hover:bg-secondary">
                          Admin Dashboard
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          logout.mutate()
                        }}
                        className="text-left px-3 py-3 rounded-md text-sm text-muted-foreground hover:bg-secondary"
                      >
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => { navigate('/login'); setMenuOpen(false) }} className="text-left px-3 py-3 rounded-md text-sm hover:bg-secondary">
                      Sign In
                    </button>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
            <Logo />
          </div>

          {/* center: desktop nav */}
          <nav className="hidden lg:flex items-center gap-1 absolute left-1/2 -translate-x-1/2" aria-label="Main navigation">
            {NAV.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={cn(
                  'px-3 py-2 text-[13px] font-semibold uppercase tracking-[0.14em] rounded-sm transition-colors hover:text-accent',
                  activePath === item.path ? 'text-accent' : 'text-foreground/85'
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* right: actions */}
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Search" onClick={() => setSearchOpen((v) => !v)}>
              {searchOpen ? <X className="size-5" /> : <Search className="size-5" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Account">
                  <User className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {user ? (
                  <>
                    <DropdownMenuLabel className="text-xs">
                      {user.name}
                      <span className="block text-muted-foreground font-normal">{user.email}</span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/account')}>
                      <User className="size-4" /> My Account
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/account?tab=orders')}>
                      <Package className="size-4" /> Orders
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/track')}>
                      <Package className="size-4" /> Track Order
                    </DropdownMenuItem>
                    {user.role === 'ADMIN' && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate('/admin')} className="text-accent">
                          <ShieldCheck className="size-4" /> Admin Dashboard
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => logout.mutate()} className="text-muted-foreground">
                      <LogOut className="size-4" /> Sign Out
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuItem onClick={() => navigate('/login')}>
                      <User className="size-4" /> Sign In
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/register')}>
                      <LayoutDashboard className="size-4" /> Create Account
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/track')}>
                      <Package className="size-4" /> Track Order
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="ghost" size="icon" aria-label={`Cart, ${itemCount} items`} onClick={() => navigate('/cart')} className="relative">
              <ShoppingBag className="size-5" />
              <AnimatePresence>
                {itemCount > 0 && (
                  <motion.span
                    key={itemCount}
                    initial={{ scale: 0.4 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                  >
                    {itemCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
          </div>
        </div>
      </div>
      <AnimatePresence>{searchOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >
          <SearchOverlay onClose={() => setSearchOpen(false)} />
        </motion.div>
      )}
      </AnimatePresence>
    </header>
  )
}
