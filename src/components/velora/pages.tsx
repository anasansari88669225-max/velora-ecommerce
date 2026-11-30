'use client'

import { useState } from 'react'
import { CheckCircle2, Clock, Mail, MapPin, MessageSquare, PackageSearch } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState, StatusBadge } from '@/components/velora/ui-bits'
import { formatDate, formatPrice } from '@/lib/format'
import { useContact, useTrackOrder } from '@/hooks/api'
import { cn } from '@/lib/utils'

export function AboutView() {
  return (
    <div>
      <section className="relative min-h-[46vh] flex items-end overflow-hidden">
        { }
        <img src="/images/about.png" alt="Inside the VELORA atelier" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-background/20" />
        <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 pb-12">
          <p className="text-xs font-semibold tracking-[0.3em] uppercase text-accent mb-3">Since 2021</p>
          <h1 className="headline text-4xl sm:text-6xl max-w-2xl">
            Built in small batches. Worn hard<span className="text-accent">.</span>
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-14">
        <p className="text-base sm:text-lg text-foreground/80 leading-relaxed">
          VELORA exists because premium streetwear had a problem: the good pieces were impossible to
          buy, and the buyable pieces were not good. We make a small number of things and make them
          properly — heavyweight fleece that keeps its shape, boxy cuts that are deliberate, hardware
          that survives daily wear.
        </p>
        <p className="text-base sm:text-lg text-foreground/80 leading-relaxed mt-6">
          Every drop is limited. When a colorway sells out, it is gone — that is not scarcity
          marketing, it is how small-batch production works. Our AI assistant knows exactly what is
          in stock, down to the last size, because it reads the same inventory our warehouse team does.
        </p>

        <div className="grid grid-cols-3 gap-6 mt-12">
          <div>
            <p className="headline text-4xl text-accent">18</p>
            <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">Pieces per drop</p>
          </div>
          <div>
            <p className="headline text-4xl text-accent">480</p>
            <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">GSM max fleece</p>
          </div>
          <div>
            <p className="headline text-4xl text-accent">30</p>
            <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">Day returns</p>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-[#08080A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 grid sm:grid-cols-3 gap-8">
          {[
            { title: 'Fabric first', text: 'Every piece starts at the mill. If the fabric is not exceptional, the design does not matter.' },
            { title: 'Cut on purpose', text: 'Boxy means boxy. Oversized means oversized. Fits are engineered, not improvised.' },
            { title: 'Priced honestly', text: 'No fake discounts, no 300% markups. One fair price that reflects the work.' },
          ].map((v) => (
            <div key={v.title}>
              <p className="headline text-xl mb-3">{v.title}</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{v.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function ContactView() {
  const contact = useContact()
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const valid = form.name.trim().length >= 2 && /.+@.+\..+/.test(form.email) && form.message.trim().length >= 10

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <div className="mb-10">
        <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Say hello</p>
        <h1 className="headline text-3xl sm:text-4xl">Contact</h1>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-10">
        <form
          className="space-y-4 rounded-lg border border-border bg-card p-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (!valid || contact.isPending) return
            contact.mutate(
              { ...form, subject: form.subject || undefined },
              { onSuccess: () => setForm({ name: '', email: '', subject: '', message: '' }) }
            )
          }}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ct-name">Name</Label>
              <Input id="ct-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="ct-email">Email</Label>
              <Input id="ct-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1.5" />
            </div>
          </div>
          <div>
            <Label htmlFor="ct-subject">Subject</Label>
            <Input id="ct-subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Order question, sizing, feedback..." className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="ct-message">Message</Label>
            <Textarea id="ct-message" required rows={6} minLength={10} maxLength={2000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="mt-1.5" />
          </div>
          <Button type="submit" size="lg" disabled={!valid || contact.isPending} className="uppercase tracking-[0.15em] font-bold">
            {contact.isPending ? 'Sending...' : 'Send Message'}
          </Button>
        </form>

        <aside className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-5 text-sm">
            <p className="font-semibold uppercase tracking-wider text-xs mb-3">Support hours</p>
            <p className="text-muted-foreground flex items-center gap-2"><Clock className="size-4 text-accent" /> Mon-Sat, 10:00-19:00 PKT</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-5 text-sm">
            <p className="font-semibold uppercase tracking-wider text-xs mb-3">Reach us</p>
            <p className="text-muted-foreground flex items-center gap-2"><Mail className="size-4 text-accent" /> support@velora.store</p>
            <p className="text-muted-foreground flex items-center gap-2 mt-2"><MapPin className="size-4 text-accent" /> Studio 7, Gulberg III, Lahore</p>
          </div>
          <div className="rounded-lg border border-dashed border-border p-5 text-sm">
            <p className="flex items-center gap-2 font-semibold"><MessageSquare className="size-4 text-accent" /> Faster option</p>
            <p className="text-muted-foreground mt-2 leading-relaxed">
              Our AI assistant answers sizing, stock and order questions instantly — bottom right of every page.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

export function TrackView() {
  const track = useTrackOrder()
  const [number, setNumber] = useState('')
  const [email, setEmail] = useState('')

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      <div className="mb-10 text-center">
        <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-2">Where is my order?</p>
        <h1 className="headline text-3xl sm:text-4xl">Track Order</h1>
      </div>

      <form
        className="flex flex-col sm:flex-row gap-3 mb-8"
        onSubmit={(e) => {
          e.preventDefault()
          if (!number.trim() || !email.trim()) return
          track.mutate({ number: number.trim(), email: email.trim().toLowerCase() })
        }}
      >
        <div className="flex-1">
          <Label htmlFor="track-number" className="sr-only">Order number</Label>
          <Input
            id="track-number"
            placeholder="Order number e.g. VLR-2025-0001"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            className="font-mono uppercase"
          />
        </div>
        <div className="flex-1">
          <Label htmlFor="track-email" className="sr-only">Email</Label>
          <Input id="track-email" type="email" placeholder="Email used at checkout" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <Button type="submit" disabled={track.isPending} className="uppercase tracking-wider shrink-0">
          <PackageSearch className="size-4" /> {track.isPending ? 'Searching...' : 'Track'}
        </Button>
      </form>

      {track.data && (
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono font-semibold">{track.data.orderNumber}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Placed {formatDate(track.data.placedAt)}</p>
            </div>
            <StatusBadge status={track.data.status} />
          </div>
          <div className="mt-5 space-y-3">
            {track.data.items.map((i, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span>{i.productName} <span className="text-muted-foreground">({i.colorName} / {i.size})</span></span>
                <span className="text-muted-foreground">&times; {i.quantity}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 pt-4 border-t border-border flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
            <span>Shipping to {track.data.shippingTo}</span>
            <span className={cn('font-semibold', track.data.status === 'DELIVERED' && 'text-emerald-400')}>
              {track.data.status === 'DELIVERED' && <CheckCircle2 className="inline size-4 mr-1 -mt-0.5" />}
              Total {formatPrice(track.data.totalCents)} ({track.data.paymentMethod})
            </span>
          </div>
        </div>
      )}

      {!track.data && !track.isPending && track.isError && (
        <EmptyState title="Not found" message="Check the order number and the email you used at checkout. Orders from the last 12 months are searchable." />
      )}
    </div>
  )
}
