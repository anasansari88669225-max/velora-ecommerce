'use client'

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { navigate } from '@/lib/router'
import { useNewsletter } from '@/hooks/api'

const SHOP_LINKS = [
  { label: 'All Products', path: '/shop' },
  { label: 'Hoodies', path: '/shop?category=hoodies' },
  { label: 'Oversized T-Shirts', path: '/shop?category=oversized-t-shirts' },
  { label: 'Jackets', path: '/shop?category=jackets' },
  { label: 'Cargo Pants', path: '/shop?category=cargo-pants' },
  { label: 'Sweatshirts', path: '/shop?category=sweatshirts' },
  { label: 'Accessories', path: '/shop?category=accessories' },
]

const COMPANY_LINKS = [
  { label: 'About VELORA', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Track Order', path: '/track' },
  { label: 'My Account', path: '/account' },
]

export function Footer() {
  const [email, setEmail] = useState('')
  const newsletter = useNewsletter()

  return (
    <footer className="mt-auto border-t border-border bg-[#08080A]">
      {/* newsletter */}
      <div className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 flex flex-col lg:flex-row lg:items-center gap-6 justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Newsletter</p>
            <h3 className="headline text-2xl sm:text-3xl">First access. Always.</h3>
            <p className="text-sm text-muted-foreground mt-2 max-w-md">
              Drops sell out in hours. Get early access to new collections and subscriber-only prices.
            </p>
          </div>
          <form
            className="flex w-full max-w-md gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!email.trim()) return
              newsletter.mutate({ email: email.trim() })
              setEmail('')
            }}
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <Input
              id="newsletter-email"
              type="email"
              required
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-background"
            />
            <Button type="submit" disabled={newsletter.isPending} className="uppercase tracking-wider">
              Join
            </Button>
          </form>
        </div>
      </div>

      {/* links */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <p className="headline text-2xl">
            VELORA<span className="text-accent">.</span>
          </p>
          <p className="text-sm text-muted-foreground mt-3 max-w-xs leading-relaxed">
            Streetwear designed for those who move differently. Heavyweight essentials, made in small batches.
          </p>
        </div>
        <nav aria-label="Shop">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground mb-4">Shop</p>
          <ul className="space-y-2.5">
            {SHOP_LINKS.map((l) => (
              <li key={l.path}>
                <button
                  type="button"
                  onClick={() => navigate(l.path)}
                  className="text-sm text-foreground/80 hover:text-accent transition-colors"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Company">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground mb-4">Company</p>
          <ul className="space-y-2.5">
            {COMPANY_LINKS.map((l) => (
              <li key={l.path}>
                <button
                  type="button"
                  onClick={() => navigate(l.path)}
                  className="text-sm text-foreground/80 hover:text-accent transition-colors"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground mb-4">Shipping &amp; Returns</p>
          <ul className="space-y-2.5 text-sm text-muted-foreground">
            <li>Flat $9.99 — free over $150</li>
            <li>Delivery in 3-5 business days</li>
            <li>Cash on Delivery available</li>
            <li>30-day returns, unworn with tags</li>
          </ul>
          <Button
            variant="link"
            className="text-accent p-0 h-auto mt-3 text-sm"
            onClick={() => navigate('/track')}
          >
            Track your order <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* bottom bar */}
      <div className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} VELORA. All rights reserved.</p>
          <p className="uppercase tracking-[0.2em]">Cash on Delivery &middot; Development Checkout</p>
        </div>
      </div>
    </footer>
  )
}
