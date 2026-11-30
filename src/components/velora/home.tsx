'use client'

import { motion } from 'framer-motion'
import { ArrowRight, Quote, RefreshCcw, ShieldCheck, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductGrid, RatingStars, SectionHeading } from '@/components/velora/ui-bits'
import { navigate } from '@/lib/router'
import { useHome } from '@/hooks/api'
import type { HomeData, ProductSummary } from '@/lib/types'

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: 'easeOut' as const },
}

function Ticker() {
  const items = [
    'NEW FW25 DROP — HEAVYWEIGHT ESSENTIALS',
    'FREE SHIPPING OVER $150',
    'CASH ON DELIVERY AVAILABLE',
    '30-DAY RETURNS',
    'SMALL BATCH. NO RESTOCKS.',
  ]
  const row = [...items, ...items]
  return (
    <div className="border-y border-border bg-[#08080A] overflow-hidden py-3" aria-hidden="true" style={{ maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)', WebkitMaskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)' }}>
      <div className="marquee-track">
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0">
            {row.map((item, i) => (
              <span key={`${half}-${i}`} className="flex items-center text-[11px] font-semibold tracking-[0.22em] uppercase text-muted-foreground whitespace-nowrap">
                {item}
                <span className="mx-6 inline-block size-1 rounded-full bg-accent" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="relative min-h-[82vh] sm:min-h-[88vh] flex items-end overflow-hidden">
      { }
      <img
        src="/images/hero.png"
        alt="Two models wearing VELORA heavyweight black streetwear in a concrete industrial space"
        className="absolute inset-0 size-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/70 via-transparent to-transparent" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 pb-16 sm:pb-24 pt-32">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }}>
          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.3em] uppercase text-accent mb-4">
            FW25 Drop 01 — Heavyweight Essentials
          </p>
          <h1 className="headline text-[17vw] sm:text-7xl lg:text-8xl max-w-4xl">
            Own your style<span className="text-accent">.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm sm:text-base text-foreground/90 leading-relaxed drop-shadow-[0_1px_8px_rgba(0,0,0,0.9)]">
            Streetwear designed for those who move differently.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" className="uppercase tracking-[0.15em] font-bold h-12 px-8" onClick={() => navigate('/shop')}>
              Explore Collection
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="uppercase tracking-[0.15em] font-bold h-12 px-8 border-border bg-background/40 backdrop-blur"
              onClick={() => navigate('/shop?sort=newest&tag=new')}
            >
              New Arrivals
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function CollectionSection({
  eyebrow,
  title,
  products,
  viewAllPath,
}: {
  eyebrow: string
  title: string
  products?: ProductSummary[]
  viewAllPath: string
}) {
  if (!products || products.length === 0) return null
  return (
    <motion.section {...fadeUp} className="mx-auto max-w-7xl px-4 sm:px-6 py-14 sm:py-20">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        action={{ label: 'View All', onClick: () => navigate(viewAllPath) }}
      />
      <ProductGrid products={products} />
    </motion.section>
  )
}

function CollectionsSplit({ men, women }: { men: HomeData['men']; women: HomeData['women'] }) {
  const tiles = [
    {
      key: 'men',
      image: '/images/mens.png',
      eyebrow: "The Men's Line",
      title: 'Built Heavy',
      path: '/men',
      count: men?.length ?? 0,
    },
    {
      key: 'women',
      image: '/images/womens.png',
      eyebrow: "The Women's Line",
      title: 'Cut Oversized',
      path: '/women',
      count: women?.length ?? 0,
    },
  ]
  return (
    <motion.section {...fadeUp} className="mx-auto max-w-7xl px-4 sm:px-6 py-14 sm:py-20">
      <SectionHeading eyebrow="Collections" title="Men's & Women's" />
      <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
        {tiles.map((tile) => (
          <button
            key={tile.key}
            type="button"
            onClick={() => navigate(tile.path)}
            className="group relative overflow-hidden rounded-md aspect-[4/5] sm:aspect-[3/4] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Shop ${tile.eyebrow}`}
          >
            { }
            <img
              src={tile.image}
              alt={tile.eyebrow}
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/25 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8">
              <p className="text-[11px] font-semibold tracking-[0.25em] uppercase text-accent">{tile.eyebrow}</p>
              <div className="flex items-center justify-between mt-2">
                <h3 className="headline text-3xl sm:text-4xl">{tile.title}</h3>
                <span className="flex items-center gap-1 text-xs uppercase tracking-widest text-foreground/80 group-hover:text-accent transition-colors">
                  Shop <ArrowRight className="size-4" />
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </motion.section>
  )
}

function PromoBanner() {
  return (
    <motion.section {...fadeUp} className="relative overflow-hidden">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative rounded-lg overflow-hidden min-h-[320px] sm:min-h-[360px] flex items-center">
          { }
          <img
            src="/images/banner.png"
            alt="Premium streetwear jackets hanging on an industrial rack"
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/70 to-background/25" />
          <div className="relative p-8 sm:p-14 max-w-xl">
            <p className="text-[11px] font-semibold tracking-[0.3em] uppercase text-accent mb-3">Outerwear Season</p>
            <h3 className="headline text-4xl sm:text-5xl leading-[0.95]">
              Up to 20% off outerwear
            </h3>
            <p className="mt-4 text-sm sm:text-base text-foreground/75 max-w-sm leading-relaxed">
              Bombers, overshirts and technical shells. When the temperature drops, the fit goes up.
            </p>
            <Button size="lg" className="mt-7 uppercase tracking-[0.15em] font-bold h-12 px-8" onClick={() => navigate('/shop?category=jackets')}>
              Shop Jackets
            </Button>
          </div>
        </div>
      </div>
    </motion.section>
  )
}

function BrandIntro() {
  const points = [
    { icon: ShieldCheck, title: 'Heavyweight Only', text: '240-480 GSM fabrics. If it feels thin, we do not make it.' },
    { icon: RefreshCcw, title: 'Small Batches', text: 'Limited runs per drop. No restocks, no endless inventory.' },
    { icon: Truck, title: 'Fast & Simple', text: 'Flat $9.99 shipping, free over $150. Cash on Delivery.' },
  ]
  return (
    <motion.section {...fadeUp} className="mx-auto max-w-7xl px-4 sm:px-6 py-14 sm:py-20">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div className="relative overflow-hidden rounded-lg aspect-[4/3] order-2 lg:order-1">
          { }
          <img
            src="/images/about.png"
            alt="The VELORA atelier with folded heavyweight garments and fabric rolls"
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
        <div className="order-1 lg:order-2">
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-accent mb-3">The Brand</p>
          <h2 className="headline text-4xl sm:text-5xl leading-[0.95]">
            Not for everyone.
            <br />
            On purpose<span className="text-accent">.</span>
          </h2>
          <p className="mt-5 text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md">
            VELORA started with one rule: make the pieces we could never find — heavyweight, boxy,
            minimal and priced like we would pay ourselves. No loud logos. No filler. Every drop is
            designed, tested and cut in small batches.
          </p>
          <div className="mt-8 grid sm:grid-cols-3 gap-6">
            {points.map((p) => (
              <div key={p.title}>
                <p.icon className="size-5 text-accent mb-2" aria-hidden="true" />
                <p className="text-sm font-semibold">{p.title}</p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{p.text}</p>
              </div>
            ))}
          </div>
          <Button variant="outline" className="mt-8 uppercase tracking-widest text-xs" onClick={() => navigate('/about')}>
            Read Our Story <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </motion.section>
  )
}

function Reviews({ reviews }: { reviews: HomeData['reviews'] }) {
  if (!reviews || reviews.length === 0) return null
  return (
    <motion.section {...fadeUp} className="border-y border-border bg-[#08080A]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 sm:py-20">
        <SectionHeading eyebrow="Verified Buyers" title="Word on the street" />
        <div className="grid md:grid-cols-3 gap-4 sm:gap-6">
          {reviews.map((r) => (
            <figure key={r.id} className="rounded-lg border border-border bg-card p-6 flex flex-col">
              <Quote className="size-5 text-accent mb-4" aria-hidden="true" />
              <blockquote className="text-sm text-foreground/85 leading-relaxed flex-1">
                &ldquo;{r.comment}&rdquo;
              </blockquote>
              <figcaption className="mt-5 pt-4 border-t border-border flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{r.authorName}</p>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${r.productSlug}`)}
                    className="text-xs text-muted-foreground hover:text-accent transition-colors"
                  >
                    on {r.productName}
                  </button>
                </div>
                <RatingStars value={r.rating} />
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </motion.section>
  )
}

export function HomeView() {
  const { data, isLoading } = useHome()

  return (
    <>
      <Hero />
      <Ticker />
      <CollectionSection
        eyebrow="Just Landed"
        title="New Collection"
        products={data?.newArrivals}
        viewAllPath="/shop?sort=newest"
      />
      <CollectionSection
        eyebrow="Handpicked"
        title="Featured"
        products={data?.featured}
        viewAllPath="/shop"
      />
      <CollectionsSplit men={data?.men ?? []} women={data?.women ?? []} />
      <CollectionSection
        eyebrow="Most Wanted"
        title="Best Sellers"
        products={data?.bestSellers}
        viewAllPath="/shop?sort=best"
      />
      <PromoBanner />
      <BrandIntro />
      {isLoading && !data && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 grid grid-cols-2 md:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/5] rounded-md bg-secondary" />
          ))}
        </div>
      )}
      <Reviews reviews={data?.reviews ?? []} />
    </>
  )
}
