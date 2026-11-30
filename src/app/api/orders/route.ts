import { z } from 'zod'
import { db } from '@/lib/db'
import { getSessionUser, requireUser } from '@/lib/auth'
import { ApiError, handleError, ok, readJson } from '@/lib/api'
import { resolveCart } from '@/lib/services/cart'
import { toOrderView } from '@/lib/serialize'
import { orderInclude } from '@/lib/serialize'
import { FREE_SHIPPING_THRESHOLD_CENTS, MAX_QTY_PER_ITEM, SHIPPING_CENTS } from '@/lib/constants'

export const dynamic = 'force-dynamic'

// GET /api/orders - order history for the signed-in customer
export async function GET() {
  try {
    const user = await requireUser()
    const orders = await db.order.findMany({
      where: { userId: user.id },
      include: orderInclude,
      orderBy: { placedAt: 'desc' },
    })
    return ok({ items: orders.map(toOrderView) })
  } catch (err) {
    return handleError(err)
  }
}

const checkoutSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  name: z.string().trim().min(2, 'Enter the full name for delivery').max(80),
  phone: z.string().trim().min(6, 'Enter a valid phone number').max(24),
  line1: z.string().trim().min(4, 'Enter the street address').max(120),
  line2: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'Enter the city').max(60),
  state: z.string().trim().min(2, 'Enter the state/province').max(60),
  postalCode: z.string().trim().min(3, 'Enter the postal code').max(12),
  country: z.string().trim().min(2, 'Enter the country').max(60),
  notes: z.string().trim().max(400).optional().or(z.literal('')),
  saveAddress: z.boolean().optional(),
})

/**
 * POST /api/orders - checkout.
 *
 * Runs in a single database transaction. Stock is validated and decremented
 * with a conditional UPDATE (`stock >= qty`), which prevents overselling even
 * under concurrent checkouts. Prices are computed server-side from the
 * database - never trusted from the client.
 */
export async function POST(req: Request) {
  try {
    const body = await readJson(req, checkoutSchema)
    const user = await getSessionUser()
    const cart = await resolveCart()

    if (cart.items.length === 0) throw new ApiError(400, 'Your cart is empty.')
    if (user && body.email !== user.email) {
      // keep orders discoverable in the account that checks out
      throw new ApiError(422, 'Use the email of the account you are signed in with.')
    }

    for (const item of cart.items) {
      if (item.quantity > MAX_QTY_PER_ITEM) {
        throw new ApiError(409, `Maximum ${MAX_QTY_PER_ITEM} per item.`)
      }
    }

    const createOrder = async () =>
      db.$transaction(async (tx) => {
        let subtotalCents = 0
        let effectiveSubtotal = 0
        const orderItems: {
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

        for (const item of cart.items) {
          const inv = await tx.inventoryItem.findUnique({
            where: { id: item.inventoryItemId },
            include: { variant: { include: { product: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } } } } },
          })
          if (!inv) {
            throw new ApiError(409, 'An item in your cart is no longer available.')
          }
          const product = inv.variant.product
          if (product.status !== 'ACTIVE') {
            throw new ApiError(409, `${product.name} is no longer available.`)
          }

          // conditional decrement - fails if another order took the stock first
          const res = await tx.inventoryItem.updateMany({
            where: { id: inv.id, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          })
          if (res.count === 0) {
            throw new ApiError(
              409,
              `${product.name} (${inv.variant.colorName}, ${inv.size}) just sold out or has insufficient stock. Please adjust your cart.`
            )
          }

          const unit = inv.priceCents ?? product.effectivePriceCents
          subtotalCents += product.priceCents * item.quantity
          effectiveSubtotal += unit * item.quantity
          orderItems.push({
            inventoryItemId: inv.id,
            productName: product.name,
            productSlug: product.slug,
            imageUrl: product.images[0]?.url ?? null,
            colorName: inv.variant.colorName,
            size: inv.size,
            sku: inv.sku,
            unitPriceCents: unit,
            quantity: item.quantity,
            lineTotalCents: unit * item.quantity,
          })
        }

        const discountCents = subtotalCents - effectiveSubtotal
        const shippingCents = effectiveSubtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_CENTS
        const totalCents = effectiveSubtotal + shippingCents

        // sequential order numbers, retry-safe on collision
        const year = new Date().getFullYear()
        const count = await tx.order.count()
        let orderNumber = `VLR-${year}-${String(count + 1).padStart(4, '0')}`
        const clash = await tx.order.findUnique({ where: { orderNumber } })
        if (clash) orderNumber = `VLR-${year}-${Date.now().toString().slice(-6)}`

        const order = await tx.order.create({
          data: {
            orderNumber,
            userId: user?.id ?? null,
            email: body.email,
            status: 'CONFIRMED',
            paymentMethod: 'COD',
            subtotalCents,
            discountCents,
            shippingCents,
            totalCents,
            shippingName: body.name,
            shippingPhone: body.phone,
            shippingLine1: body.line1,
            shippingLine2: body.line2 || null,
            shippingCity: body.city,
            shippingState: body.state,
            shippingPostalCode: body.postalCode,
            shippingCountry: body.country,
            notes: body.notes || null,
            items: { create: orderItems },
          },
          include: orderInclude,
        })

        if (user && body.saveAddress) {
          const hasAddress = await tx.address.findFirst({ where: { userId: user.id } })
          await tx.address.create({
            data: {
              userId: user.id,
              label: 'Delivery',
              fullName: body.name,
              phone: body.phone,
              line1: body.line1,
              line2: body.line2 || null,
              city: body.city,
              state: body.state,
              postalCode: body.postalCode,
              country: body.country,
              isDefault: !hasAddress,
            },
          })
        }

        // clear the cart (items first via cascade on cart delete)
        await tx.cart.delete({ where: { id: cart.id } })

        return order
      })

    let order
    try {
      order = await createOrder()
    } catch (err) {
      // one retry (e.g. order-number collision); stock tx rolled back safely
      if (err instanceof ApiError) throw err
      order = await createOrder()
    }

    return ok(toOrderView(order), 201)
  } catch (err) {
    return handleError(err)
  }
}
