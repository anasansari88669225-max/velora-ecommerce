const path = require('path')
const fs = require('fs')

for (const envFile of ['../.env.local', '../.env']) {
  if (process.env.DATABASE_URL) break
  const filePath = path.resolve(__dirname, envFile)
  if (!fs.existsSync(filePath)) continue
  const line = fs.readFileSync(filePath, 'utf8').match(/^\s*DATABASE_URL\s*=\s*(.*?)\s*$/m)
  if (line) process.env.DATABASE_URL = line[1].replace(/^(['"])(.*)\1$/, '$2')
}

const { PrismaClient } = require('@prisma/client')

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set before running the demo inventory seed.')
}

const db = new PrismaClient()

const apparelSizes = ['S', 'M', 'L', 'XL', 'XXL']

const demoProducts = [
  {
    code: 'APX',
    name: '[DEMO] Apex Street Hoodie',
    slug: 'demo-apex-street-hoodie',
    category: 'hoodies',
    description: 'DEMO inventory only. A 420 GSM cotton-blend pullover with a relaxed streetwear fit, double-layer hood and ribbed cuffs.',
    details: 'Demo product; not for sale. Relaxed fit, brushed fleece, kangaroo pocket.',
    priceCents: 8900,
    gender: 'UNISEX',
    colors: [
      { name: 'Black', hex: '#1A1A1D', stock: [4, 6, 2, 0, 1] },
      { name: 'Olive', hex: '#5C5F4A', stock: [2, 3, 2, 1, 0] },
    ],
  },
  {
    code: 'TEE',
    name: '[DEMO] Heavyweight Everyday Tee',
    slug: 'demo-heavyweight-everyday-tee',
    category: 'oversized-t-shirts',
    description: 'DEMO inventory only. A 240 GSM cotton tee with a boxy silhouette, dropped shoulders and a reinforced neckline.',
    details: 'Demo product; not for sale. 100% cotton, pre-shrunk, machine wash cold.',
    priceCents: 3600,
    gender: 'UNISEX',
    colors: [
      { name: 'Bone', hex: '#E8E3D9', stock: [8, 10, 5, 2, 0] },
      { name: 'Black', hex: '#1A1A1D', stock: [5, 0, 4, 2, 1] },
    ],
  },
  {
    code: 'DNM',
    name: '[DEMO] Straight Fit Denim Jeans',
    slug: 'demo-straight-fit-denim-jeans',
    category: 'jeans',
    description: 'DEMO inventory only. Mid-weight indigo denim with a straight leg, five-pocket construction and a mid rise.',
    details: 'Demo product; not for sale. Cotton denim, straight fit, zip fly. Waist sizes are inches.',
    priceCents: 7600,
    gender: 'UNISEX',
    colors: [
      { name: 'Indigo', hex: '#34445C', sizes: { '30': 3, '32': 0, '34': 5, '36': 2 } },
      { name: 'Washed Black', hex: '#343438', sizes: { '30': 2, '32': 4, '34': 1, '36': 0 } },
    ],
  },
  {
    code: 'CRG',
    name: '[DEMO] Utility Cargo Pants',
    slug: 'demo-utility-cargo-pants',
    category: 'cargo-pants',
    description: 'DEMO inventory only. Relaxed cotton ripstop cargos with articulated knees, six pockets and an adjustable hem.',
    details: 'Demo product; not for sale. Relaxed fit, cotton ripstop, machine wash cold.',
    priceCents: 8200,
    gender: 'UNISEX',
    colors: [
      { name: 'Olive', hex: '#5C5F4A', stock: [3, 5, 2, 1, 0] },
      { name: 'Black', hex: '#1A1A1D', stock: [1, 0, 3, 2, 1] },
    ],
  },
]

async function main() {
  const categories = new Map()
  for (const [index, category] of [
    ['hoodies', 'Hoodies'],
    ['oversized-t-shirts', 'Oversized T-Shirts'],
    ['jeans', 'Jeans'],
    ['cargo-pants', 'Cargo Pants'],
  ].entries()) {
    const row = await db.category.upsert({
      where: { slug: category[0] },
      create: {
        slug: category[0],
        name: category[1],
        description: `${category[1]} clothing. Includes clearly marked DEMO-only catalog entries.`,
        sortOrder: index + 1,
      },
      update: {},
    })
    categories.set(category[0], row.id)
  }

  for (const product of demoProducts) {
    const categoryId = categories.get(product.category)
    const savedProduct = await db.product.upsert({
      where: { slug: product.slug },
      create: {
        name: product.name,
        slug: product.slug,
        description: product.description,
        details: product.details,
        categoryId,
        priceCents: product.priceCents,
        effectivePriceCents: product.priceCents,
        gender: product.gender,
        status: 'ACTIVE',
      },
      update: {
        name: product.name,
        description: product.description,
        details: product.details,
        categoryId,
        priceCents: product.priceCents,
        effectivePriceCents: product.priceCents,
        gender: product.gender,
        status: 'ACTIVE',
      },
    })

    for (const color of product.colors) {
      const variant = await db.productVariant.upsert({
        where: {
          productId_colorName: {
            productId: savedProduct.id,
            colorName: color.name,
          },
        },
        create: {
          productId: savedProduct.id,
          colorName: color.name,
          colorHex: color.hex,
        },
        update: { colorHex: color.hex },
      })

      const sizes = color.sizes
        ? Object.entries(color.sizes)
        : apparelSizes.map((size, index) => [size, color.stock[index]])

      for (const [size, stock] of sizes) {
        const skuSize = size.replace(/\s+/g, '').toUpperCase()
        const skuColor = color.name.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase()
        const sku = `VEL-DEMO-${product.code}-${skuColor}-${skuSize}`
        await db.inventoryItem.upsert({
          where: {
            variantId_size: {
              variantId: variant.id,
              size,
            },
          },
          create: { variantId: variant.id, size, sku, stock },
          update: { sku, stock },
        })
      }
    }
  }

  const result = await db.product.findMany({
    where: { slug: { in: demoProducts.map((product) => product.slug) } },
    select: {
      name: true,
      slug: true,
      variants: {
        select: {
          colorName: true,
          inventory: { select: { size: true, sku: true, stock: true } },
        },
      },
    },
    orderBy: { slug: 'asc' },
  })
  console.log(JSON.stringify({ label: 'DEMO ONLY - not real customer inventory', products: result }, null, 2))
}

main()
  .catch((error) => {
    console.error('Demo inventory seed failed:', error.name, error.code || 'unknown')
    process.exitCode = 1
  })
  .finally(async () => {
    await db.$disconnect()
  })
