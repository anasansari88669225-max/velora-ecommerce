/**
 * VELORA seed script (demo data - clearly identified).
 * Run: bun prisma/seed.ts
 */
import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

const C = {
  Black: '#1A1A1D',
  Charcoal: '#2E2E33',
  Bone: '#E8E3D9',
  Olive: '#5C5F4A',
  Sand: '#C9B99A',
  Mocha: '#6B4F3F',
  Chocolate: '#4A3628',
}

const APPAREL = ['S', 'M', 'L', 'XL', 'XXL']
const ONE = ['One Size']

// stock helper: maps sizes array to quantities
const st = (sizes: string[], qtys: number[]): Record<string, number> => {
  const m: Record<string, number> = {}
  sizes.forEach((s, i) => (m[s] = qtys[i] ?? 0))
  return m
}

const eff = (price: number, discount: number) => Math.round((price * (100 - discount)) / 100)

type SeedColor = { name: string; sizes: Record<string, number> }
type SeedProduct = {
  code: string
  name: string
  slug: string
  category: string
  description: string
  details: string
  price: number
  discount?: number
  gender: 'MEN' | 'WOMEN' | 'UNISEX'
  isNew?: boolean
  isFeatured?: boolean
  isBest?: boolean
  images: string[]
  colors: SeedColor[]
}

const CATEGORIES = [
  { name: 'Hoodies', slug: 'hoodies', description: 'Heavyweight pullovers and zip hoodies built for layering.', sortOrder: 1 },
  { name: 'Oversized T-Shirts', slug: 'oversized-t-shirts', description: 'Boxy cuts, heavyweight cotton, dropped shoulders.', sortOrder: 2 },
  { name: 'Jackets', slug: 'jackets', description: 'Bombers, overshirts and technical shells.', sortOrder: 3 },
  { name: 'Cargo Pants', slug: 'cargo-pants', description: 'Utility silhouettes with real storage.', sortOrder: 4 },
  { name: 'Sweatshirts', slug: 'sweatshirts', description: 'Crewnecks in boxy and classic fits.', sortOrder: 5 },
  { name: 'Accessories', slug: 'accessories', description: 'Beanies, caps and carry essentials.', sortOrder: 6 },
]

const PRODUCTS: SeedProduct[] = [
  {
    code: 'APX', name: 'Apex Oversized Hoodie', slug: 'apex-oversized-hoodie', category: 'hoodies',
    description: 'Our flagship hoodie. 480 GSM brushed-back fleece with a boxy oversized body, dropped shoulders and a double-layer hood that holds its shape. A small burnt-orange embroidered mark sits on the chest - nothing louder.',
    details: '480 GSM brushed-back fleece\nBoxy oversized fit, dropped shoulders\nDouble-layer hood, flat drawcords\nRibbed cuffs and hem\nMachine wash cold, dry flat',
    price: 9200, gender: 'MEN', isNew: true, isFeatured: true, isBest: true,
    images: ['/images/products/apex-oversized-hoodie.png', '/images/products/apex-oversized-hoodie-2.png'],
    colors: [
      { name: 'Black', sizes: st(APPAREL, [4, 6, 3, 0, 2]) },
      { name: 'Bone', sizes: st(APPAREL, [5, 4, 5, 2, 0]) },
      { name: 'Olive', sizes: st(APPAREL, [3, 2, 4, 3, 1]) },
    ],
  },
  {
    code: 'SHD', name: 'Shadow Panel Hoodie', slug: 'shadow-panel-hoodie', category: 'hoodies',
    description: 'A tonal take on the classic pullover: charcoal body with contrast black side panels and a deep kangaroo pocket. 400 GSM loopback cotton that softens with every wash.',
    details: '400 GSM loopback cotton\nContrast side panels\nKangaroo pocket\nRegular fit\nMachine wash cold',
    price: 8800, discount: 10, gender: 'UNISEX', isFeatured: true,
    images: ['/images/products/shadow-panel-hoodie.png'],
    colors: [
      { name: 'Charcoal', sizes: st(APPAREL, [3, 5, 6, 2, 1]) },
      { name: 'Black', sizes: st(APPAREL, [2, 4, 3, 4, 0]) },
    ],
  },
  {
    code: 'HRZ', name: 'Heritage Zip Hoodie', slug: 'heritage-zip-hoodie', category: 'hoodies',
    description: 'Full-zip and built to last: matte black hardware, a heavyweight shell and ribbed cuffs that snap back. Cut slightly slimmer than the Apex for layering under jackets.',
    details: '440 GSM fleece\nMatte black YKK zip\nSlimmer layering fit\nTwo-way front zip\nMachine wash cold',
    price: 10400, gender: 'MEN', isNew: true,
    images: ['/images/products/heritage-zip-hoodie.png'],
    colors: [
      { name: 'Black', sizes: st(APPAREL, [2, 3, 4, 3, 2]) },
      { name: 'Sand', sizes: st(APPAREL, [3, 2, 2, 4, 1]) },
    ],
  },
  {
    code: 'COT', name: 'Core Oversized Tee', slug: 'core-oversized-tee', category: 'oversized-t-shirts',
    description: 'The one you reach for daily. 240 GSM carded cotton with a boxy body and dropped shoulders. Pre-shrunk so the fit stays after wash ten.',
    details: '240 GSM carded cotton\nBoxy oversized fit\nRibbed collar, taped neck\nPre-shrunk\nMachine wash cold',
    price: 4200, gender: 'UNISEX', isBest: true,
    images: ['/images/products/core-oversized-tee.png'],
    colors: [
      { name: 'Black', sizes: st(APPAREL, [8, 10, 7, 5, 3]) },
      { name: 'Bone', sizes: st(APPAREL, [6, 5, 6, 4, 2]) },
      { name: 'Olive', sizes: st(APPAREL, [4, 3, 5, 2, 1]) },
    ],
  },
  {
    code: 'EDT', name: 'Editorial Graphic Tee', slug: 'editorial-graphic-tee', category: 'oversized-t-shirts',
    description: 'A small abstract print, screened in water-based ink on a bone oversized body. Artwork drawn in-house, printed in limited runs.',
    details: '240 GSM carded cotton\nWater-based screen print\nOversized fit\nLimited run\nMachine wash cold, inside out',
    price: 4800, gender: 'WOMEN', isNew: true, isFeatured: true,
    images: ['/images/products/editorial-graphic-tee.png'],
    colors: [
      { name: 'Bone', sizes: st(APPAREL, [4, 6, 5, 3, 2]) },
      { name: 'Black', sizes: st(APPAREL, [3, 4, 4, 2, 0]) },
    ],
  },
  {
    code: 'DRP', name: 'Drape Boxy Tee', slug: 'drape-boxy-tee', category: 'oversized-t-shirts',
    description: 'Softer and looser than the Core: a draped boxy body with a raw-edge hem that falls exactly where it should. Sand tones down any fit.',
    details: '220 GSM combed cotton\nDraped boxy fit\nRaw-edge hem\nSide vents\nMachine wash cold',
    price: 4500, discount: 15, gender: 'WOMEN', isNew: true,
    images: ['/images/products/drape-boxy-tee.png'],
    colors: [
      { name: 'Sand', sizes: st(APPAREL, [3, 5, 4, 2, 1]) },
      { name: 'Charcoal', sizes: st(APPAREL, [2, 3, 3, 2, 0]) },
    ],
  },
  {
    code: 'UBJ', name: 'Utility Bomber Jacket', slug: 'utility-bomber-jacket', category: 'jackets',
    description: 'Our most requested piece. Matte utility bomber with six pockets, a two-way zip and storm cuffs. Water-repellent shell, fully lined.',
    details: 'Water-repellent matte shell\nSix utility pockets\nTwo-way YKK zip\nStorm cuffs, inner pocket\nSpot clean or gentle cold wash',
    price: 16800, gender: 'MEN', isFeatured: true, isBest: true,
    images: ['/images/products/utility-bomber-jacket.png', '/images/products/utility-bomber-jacket-2.png'],
    colors: [
      { name: 'Black', sizes: st(APPAREL, [2, 4, 3, 2, 1]) },
      { name: 'Olive', sizes: st(APPAREL, [3, 2, 2, 3, 0]) },
    ],
  },
  {
    code: 'CDO', name: 'Corduroy Overshirt', slug: 'corduroy-overshirt', category: 'jackets',
    description: 'An 8-wale corduroy overshirt in deep chocolate. Wear it open over a tee or buttoned as a shirt - the weight falls somewhere between both.',
    details: '8-wale corduroy\nBoxy overshirt fit\nChest pockets, corozo buttons\nUnlined\nMachine wash cold, hang dry',
    price: 12800, discount: 20, gender: 'UNISEX', isNew: true,
    images: ['/images/products/corduroy-overshirt.png'],
    colors: [
      { name: 'Chocolate', sizes: st(APPAREL, [2, 3, 3, 2, 1]) },
      { name: 'Black', sizes: st(APPAREL, [1, 2, 3, 2, 0]) },
    ],
  },
  {
    code: 'TSJ', name: 'Tech Shell Jacket', slug: 'tech-shell-jacket', category: 'jackets',
    description: 'A clean technical shell with a stand collar and fully taped seams. Rated for real weather, cut clean enough for the city.',
    details: '3-layer waterproof shell, 10K/10K\nFully taped seams\nStand collar, storm placket\nAdjustable hem\nMachine wash cold, no softener',
    price: 18500, gender: 'MEN', isNew: true,
    images: ['/images/products/tech-shell-jacket.png'],
    colors: [
      { name: 'Black', sizes: st(APPAREL, [2, 3, 2, 2, 1]) },
      { name: 'Charcoal', sizes: st(APPAREL, [1, 2, 3, 1, 0]) },
    ],
  },
  {
    code: 'VCP', name: 'Vector Cargo Pants', slug: 'vector-cargo-pants', category: 'cargo-pants',
    description: 'Relaxed cargos with six pockets, an adjustable hem and a clean taper. Ripstop cotton that wears hard and washes soft.',
    details: 'Cotton ripstop\nRelaxed tapered fit\nSix-pocket layout\nAdjustable hem cinch\nMachine wash cold',
    price: 9800, gender: 'MEN', isFeatured: true, isBest: true,
    images: ['/images/products/vector-cargo-pants.png', '/images/products/vector-cargo-pants-2.png'],
    colors: [
      { name: 'Black', sizes: st(APPAREL, [3, 5, 4, 2, 2]) },
      { name: 'Olive', sizes: st(APPAREL, [2, 4, 3, 3, 0]) },
    ],
  },
  {
    code: 'TUC', name: 'Tapered Utility Cargo', slug: 'tapered-utility-cargo', category: 'cargo-pants',
    description: 'A sharper cargo: knee darts, hidden side pockets and a strong taper from thigh to ankle. Charcoal twill goes with everything you own.',
    details: 'Cotton twill\nTapered fit, knee darts\nHidden side-entry pockets\nElastic back waist\nMachine wash cold',
    price: 9400, discount: 10, gender: 'WOMEN', isNew: true,
    images: ['/images/products/tapered-utility-cargo.png'],
    colors: [
      { name: 'Charcoal', sizes: st(APPAREL, [3, 4, 4, 2, 1]) },
      { name: 'Black', sizes: st(APPAREL, [2, 3, 3, 3, 0]) },
    ],
  },
  {
    code: 'WLC', name: 'Wide-Leg Cargo Pants', slug: 'wide-leg-cargo-pants', category: 'cargo-pants',
    description: 'Wide through the leg with big patch pockets and a high rise. Bone canvas that breaks in like denim.',
    details: 'Cotton canvas\nWide-leg fit, high rise\nPatch cargo pockets\nFull-length drawcord\nMachine wash cold',
    price: 10200, gender: 'UNISEX', isNew: true,
    images: ['/images/products/wide-leg-cargo-pants.png'],
    colors: [
      { name: 'Bone', sizes: st(APPAREL, [2, 3, 4, 2, 1]) },
      { name: 'Olive', sizes: st(APPAREL, [3, 2, 2, 2, 0]) },
    ],
  },
  {
    code: 'ESN', name: 'Essential Crewneck', slug: 'essential-crewneck', category: 'sweatshirts',
    description: 'The crewneck, done properly. 400 GSM loopback, a collar that does not sag and a body that is boxy without being a costume.',
    details: '400 GSM loopback cotton\nBoxy regular fit\nRibbed collar, cuffs, hem\nPre-shrunk\nMachine wash cold',
    price: 6800, gender: 'UNISEX', isBest: true,
    images: ['/images/products/essential-crewneck.png'],
    colors: [
      { name: 'Black', sizes: st(APPAREL, [5, 7, 6, 4, 2]) },
      { name: 'Bone', sizes: st(APPAREL, [4, 5, 5, 3, 1]) },
      { name: 'Charcoal', sizes: st(APPAREL, [3, 4, 4, 2, 0]) },
    ],
  },
  {
    code: 'BDS', name: 'Boxy Drop-Shoulder Sweatshirt', slug: 'boxy-drop-shoulder-sweatshirt', category: 'sweatshirts',
    description: 'Extreme boxy cut with drop shoulders and a wide ribbed hem. Sand garment-dyed cotton that fades beautifully.',
    details: '380 GSM garment-dyed cotton\nBoxy drop-shoulder fit\nWide ribbed hem\nRelaxed crew collar\nMachine wash cold separately',
    price: 7400, gender: 'WOMEN', isNew: true, isFeatured: true,
    images: ['/images/products/boxy-drop-shoulder-sweatshirt.png'],
    colors: [
      { name: 'Sand', sizes: st(APPAREL, [3, 4, 3, 2, 1]) },
      { name: 'Olive', sizes: st(APPAREL, [2, 3, 2, 2, 0]) },
    ],
  },
  {
    code: 'RHC', name: 'Ribbed Hem Crew', slug: 'ribbed-hem-crew', category: 'sweatshirts',
    description: 'A deep mocha crewneck with a wide ribbed hem that sits exactly at the waist. Subtle texture, heavyweight feel.',
    details: '420 GSM brushed fleece\nWide ribbed hem and cuffs\nRegular fit\nTonal stitching\nMachine wash cold',
    price: 7200, discount: 15, gender: 'MEN',
    images: ['/images/products/ribbed-hem-crew.png'],
    colors: [
      { name: 'Mocha', sizes: st(APPAREL, [2, 4, 3, 2, 1]) },
      { name: 'Black', sizes: st(APPAREL, [3, 3, 2, 2, 0]) },
    ],
  },
  {
    code: 'RKB', name: 'Rib-Knit Beanie', slug: 'rib-knit-beanie', category: 'accessories',
    description: 'A chunky rib-knit beanie with a folded cuff. One size, warm everywhere.',
    details: 'Chunky rib knit\nFolded cuff\nOne size fits most\nMerino blend\nHand wash cold',
    price: 3200, gender: 'UNISEX', isFeatured: true,
    images: ['/images/products/rib-knit-beanie.png'],
    colors: [
      { name: 'Black', sizes: st(ONE, [12]) },
      { name: 'Bone', sizes: st(ONE, [8]) },
      { name: 'Olive', sizes: st(ONE, [5]) },
    ],
  },
  {
    code: 'HCT', name: 'Heavy Canvas Tote', slug: 'heavy-canvas-tote', category: 'accessories',
    description: '16 oz canvas, boxed base, handles that go over the shoulder. Carries groceries, records and everything else.',
    details: '16 oz cotton canvas\nBoxed base\nReinforced shoulder handles\nInternal pocket\nMachine wash cold',
    price: 3800, gender: 'UNISEX', isBest: true,
    images: ['/images/products/heavy-canvas-tote.png'],
    colors: [
      { name: 'Bone', sizes: st(ONE, [10]) },
      { name: 'Black', sizes: st(ONE, [7]) },
    ],
  },
  {
    code: 'LCC', name: 'Logo Corduroy Cap', slug: 'logo-corduroy-cap', category: 'accessories',
    description: 'Six-panel corduroy cap with a small burnt-orange V embroidered up front. Adjustable strap at the back.',
    details: 'Cotton corduroy\nSix-panel construction\nEmbroidered V mark\nAdjustable strap\nSpot clean',
    price: 3600, gender: 'UNISEX', isNew: true,
    images: ['/images/products/logo-corduroy-cap.png'],
    colors: [
      { name: 'Black', sizes: st(ONE, [9]) },
      { name: 'Sand', sizes: st(ONE, [6]) },
    ],
  },
]

const REVIEWS: { slug: string; author: string; rating: number; title: string; comment: string }[] = [
  { slug: 'apex-oversized-hoodie', author: 'Daniyal R.', rating: 5, title: 'Worth every rupee', comment: 'The weight on this thing is unreal. Hood holds shape and the fit is exactly the boxy silhouette I wanted. Bought a second one in Bone.' },
  { slug: 'apex-oversized-hoodie', author: 'Mara K.', rating: 5, title: 'Best hoodie I own', comment: '480 GSM is no joke. Sizing note: stay true to size if you want the oversized look.' },
  { slug: 'apex-oversized-hoodie', author: 'Owais T.', rating: 4, title: 'Solid, runs boxy', comment: 'Quality is top tier. Docked one star only because I wanted a longer body, but that is on me - the cut is exactly as described.' },
  { slug: 'core-oversized-tee', author: 'Sana B.', rating: 5, title: 'Daily driver', comment: 'Bought three. Washed ten times, still boxy, collar still snaps back.' },
  { slug: 'core-oversized-tee', author: 'Zain A.', rating: 4, title: 'Good weight', comment: 'Not see-through like most oversized tees. Olive is a great tone in person.' },
  { slug: 'utility-bomber-jacket', author: 'Hira S.', rating: 5, title: 'Six pockets of glory', comment: 'Pockets everywhere and somehow still clean-looking. Water repellency held up in a proper downpour.' },
  { slug: 'utility-bomber-jacket', author: 'Faisal M.', rating: 5, title: 'Premium feel', comment: 'The matte finish looks expensive. Two-way zip is a small detail that changes everything on a bike.' },
  { slug: 'vector-cargo-pants', author: 'Adeel N.', rating: 5, title: 'Taper done right', comment: 'Baggy at the thigh, clean at the ankle. The hem cinch is actually useful.' },
  { slug: 'vector-cargo-pants', author: 'Rida F.', rating: 4, title: 'Sturdy ripstop', comment: 'Fabric feels like it will outlive me. Took one wash to soften up.' },
  { slug: 'essential-crewneck', author: 'Bilal H.', rating: 5, title: 'Perfect boxy cut', comment: 'Finally a crewneck that is boxy without looking like a dress. Collar is properly reinforced.' },
  { slug: 'essential-crewneck', author: 'Noor E.', rating: 5, title: 'New favorite', comment: 'Bone color is a perfect off-white, not yellow-ish. Ordering the black next.' },
  { slug: 'editorial-graphic-tee', author: 'Mehak J.', rating: 5, title: 'The print is art', comment: 'Water-based ink means it feels like part of the shirt, not a sticker on top. Got asked about it twice in one day.' },
  { slug: 'boxy-drop-shoulder-sweatshirt', author: 'Ayesha W.', rating: 5, title: 'Obsessed with the hem', comment: 'The wide ribbed hem sits perfectly. Sand color goes with everything.' },
  { slug: 'tech-shell-jacket', author: 'Hamza Q.', rating: 4, title: 'Real tech, clean look', comment: 'Actually waterproof, tested it in Islamabad rain. Slightly stiff out of the box but breaks in.' },
  { slug: 'heritage-zip-hoodie', author: 'Umar D.', rating: 5, title: 'Layering king', comment: 'Slimmer cut works perfectly under my bomber. Hardware feels premium.' },
  { slug: 'shadow-panel-hoodie', author: 'Kiran L.', rating: 4, title: 'Tonal details win', comment: 'The side panels are subtle in the best way. Charcoal is more of a true dark grey - love it.' },
  { slug: 'drape-boxy-tee', author: 'Esha P.', rating: 5, title: 'Exactly the drape', comment: 'Raw edge hem has not frayed after five washes. Sand is a staple color.' },
  { slug: 'corduroy-overshirt', author: 'Talha V.', rating: 5, title: 'Wearing it 4 days a week', comment: 'Wale corduroy with corozo buttons at this price is criminal. Fits exactly like the photos.' },
  { slug: 'tapered-utility-cargo', author: 'Amna G.', rating: 4, title: 'Great silhouette', comment: 'Knee darts make these look tailored. Hidden pockets fit a phone without bulging.' },
  { slug: 'wide-leg-cargo-pants', author: 'Saad Y.', rating: 5, title: 'Canvas that breaks in', comment: 'Stiff for a week, perfect after. The bone color takes dye character over time like raw denim.' },
  { slug: 'ribbed-hem-crew', author: 'Fatima Z.', rating: 5, title: 'Mocha is underrated', comment: 'The wide hem actually stays put. Fabric is brushed inside - very cozy.' },
  { slug: 'rib-knit-beanie', author: 'Junaid C.', rating: 5, title: 'Chunky and warm', comment: 'Does not itch, holds shape, covers ears. All I ask of a beanie.' },
  { slug: 'heavy-canvas-tote', author: 'Laiba X.', rating: 4, title: 'Genuinely heavy', comment: 'Carried a 12" record haul with zero strap stress. Internal pocket for keys is smart.' },
  { slug: 'logo-corduroy-cap', author: 'Shahzad I.', rating: 5, title: 'Little V goes hard', comment: 'The burnt orange stitch matches the Apex hoodie logo. Accident? I think not.' },
]

async function main() {
  console.log('Seeding VELORA...')

  // wipe in FK-safe order
  await db.orderItem.deleteMany()
  await db.order.deleteMany()
  await db.cartItem.deleteMany()
  await db.cart.deleteMany()
  await db.review.deleteMany()
  await db.inventoryItem.deleteMany()
  await db.productVariant.deleteMany()
  await db.productImage.deleteMany()
  await db.product.deleteMany()
  await db.category.deleteMany()
  await db.address.deleteMany()
  await db.user.deleteMany()
  await db.contactMessage.deleteMany()
  await db.subscriber.deleteMany()

  // categories
  const cats = await Promise.all(
    CATEGORIES.map((c) => db.category.create({ data: c }))
  )
  const catBySlug = new Map(cats.map((c) => [c.slug, c.id]))

  // users
  const admin = await db.user.create({
    data: {
      name: 'VELORA Admin',
      email: 'admin@velora.store',
      passwordHash: bcrypt.hashSync('Admin123!', 10),
      role: 'ADMIN',
    },
  })
  const demo = await db.user.create({
    data: {
      name: 'Demo Customer',
      email: 'demo@velora.store',
      passwordHash: bcrypt.hashSync('Demo123!', 10),
      role: 'CUSTOMER',
    },
  })
  await db.address.create({
    data: {
      userId: demo.id,
      label: 'Home',
      fullName: 'Demo Customer',
      phone: '+92 300 1234567',
      line1: 'House 14, Street 7, Gulberg III',
      city: 'Lahore',
      state: 'Punjab',
      postalCode: '54660',
      country: 'Pakistan',
      isDefault: true,
    },
  })

  // products + variants + inventory + images
  const slugToFirstInv = new Map<string, { id: string; sku: string }>()
  for (const p of PRODUCTS) {
    const catId = catBySlug.get(p.category)!
    const product = await db.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        details: p.details,
        priceCents: p.price,
        discountPct: p.discount ?? 0,
        effectivePriceCents: eff(p.price, p.discount ?? 0),
        gender: p.gender,
        isNewArrival: !!p.isNew,
        isFeatured: !!p.isFeatured,
        isBestSeller: !!p.isBest,
        categoryId: catId,
        images: {
          create: p.images.map((url, i) => ({ url, alt: `${p.name} - image ${i + 1}`, sortOrder: i })),
        },
        variants: {
          create: p.colors.map((c) => ({
            colorName: c.name,
            colorHex: C[c.name as keyof typeof C],
            inventory: {
              create: Object.entries(c.sizes).map(([size, stock]) => ({
                size,
                stock,
                sku: `VEL-${p.code}-${c.name.slice(0, 3).toUpperCase()}-${size.replace(' ', '')}`,
              })),
            },
          })),
        },
      },
    })
    const firstInv = await db.inventoryItem.findFirst({
      where: { variant: { productId: product.id } },
      orderBy: { sku: 'asc' },
    })
    if (firstInv) slugToFirstInv.set(p.slug, { id: firstInv.id, sku: firstInv.sku })
  }

  // reviews
  for (const r of REVIEWS) {
    const product = await db.product.findUnique({ where: { slug: r.slug } })
    if (!product) continue
    await db.review.create({
      data: {
        productId: product.id,
        authorName: r.author,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
      },
    })
  }

  // historical demo orders (status/stock already reflect these sales)
  const addr = {
    shippingName: 'Demo Customer',
    shippingPhone: '+92 300 1234567',
    shippingLine1: 'House 14, Street 7, Gulberg III',
    shippingCity: 'Lahore',
    shippingState: 'Punjab',
    shippingPostalCode: '54660',
    shippingCountry: 'Pakistan',
  }
  const mkOrder = async (
    number: string,
    status: string,
    daysAgo: number,
    lines: { slug: string; qty: number }[]
  ) => {
    const items: {
    inventoryItemId: string
    productName: string
    productSlug: string
    imageUrl: string | null
    colorName: string
    size: string
    sku: string
    unitPriceCents: number
    quantity: number
    lineTotalCents: number
  }[] = []
    let subtotal = 0
    let discount = 0
    for (const line of lines) {
      const product = await db.product.findUnique({
        where: { slug: line.slug },
        include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      })
      const inv = slugToFirstInv.get(line.slug)
      if (!product || !inv) continue
      const unit = product.effectivePriceCents
      const base = product.priceCents
      subtotal += base * line.qty
      discount += (base - unit) * line.qty
      items.push({
        inventoryItemId: inv.id,
        productName: product.name,
        productSlug: product.slug,
        imageUrl: product.images[0]?.url ?? null,
        colorName: 'Black',
        size: 'M',
        sku: inv.sku,
        unitPriceCents: unit,
        quantity: line.qty,
        lineTotalCents: unit * line.qty,
      })
    }
    const shipping = subtotal - discount >= 15000 ? 0 : 999
    await db.order.create({
      data: {
        orderNumber: number,
        userId: demo.id,
        email: demo.email,
        status,
        subtotalCents: subtotal,
        discountCents: discount,
        shippingCents: shipping,
        totalCents: subtotal - discount + shipping,
        placedAt: new Date(Date.now() - daysAgo * 86400000),
        ...addr,
        items: { create: items },
      },
    })
  }
  await mkOrder('VLR-2025-0001', 'DELIVERED', 12, [
    { slug: 'apex-oversized-hoodie', qty: 1 },
    { slug: 'core-oversized-tee', qty: 2 },
  ])
  await mkOrder('VLR-2025-0002', 'SHIPPED', 5, [
    { slug: 'essential-crewneck', qty: 1 },
    { slug: 'heavy-canvas-tote', qty: 1 },
  ])
  await mkOrder('VLR-2025-0003', 'PROCESSING', 2, [{ slug: 'utility-bomber-jacket', qty: 1 }])

  const counts = {
    products: await db.product.count(),
    variants: await db.productVariant.count(),
    inventory: await db.inventoryItem.count(),
    reviews: await db.review.count(),
    orders: await db.order.count(),
    users: await db.user.count(),
  }
  console.log('Seed complete:', counts)
  console.log('Admin:    admin@velora.store / Admin123!')
  console.log('Customer: demo@velora.store / Demo123!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
