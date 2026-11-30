const assert = require('node:assert/strict')
const Module = require('node:module')
const path = require('node:path')
const test = require('node:test')

const projectRoot = path.resolve(__dirname, '..')
const originalResolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  const resolvedRequest = request.startsWith('@/') ? path.join(projectRoot, 'src', request.slice(2)) : request
  return originalResolveFilename.call(this, resolvedRequest, parent, isMain, options)
}

require.extensions['.ts'] = (module, filename) => {
  const source = require('node:fs').readFileSync(filename, 'utf8')
  const compiled = require('typescript').transpileModule(source, {
    compilerOptions: {
      module: require('typescript').ModuleKind.CommonJS,
      target: require('typescript').ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText
  module._compile(compiled, filename)
}

let state
let addressSaveFails = false
let addressSaveAttempts = 0
let outsideAddressWrites = 0
let checkoutUser = { id: 'user-1', email: 'customer@example.com' }
let checkoutCart = { id: 'cart-1', items: [{ inventoryItemId: 'inventory-1', quantity: 2 }] }

function copyOrder(order) {
  return order ? { ...order, items: order.items.map((item) => ({ ...item })) } : null
}

function createTransaction(activeState) {
  if (activeState.mode === 'admin') {
    return {
      order: {
        findUnique: async ({ where }) => activeState.order?.id === where.id ? copyOrder(activeState.order) : null,
        updateMany: async ({ where, data }) => {
          if (activeState.order?.id !== where.id || activeState.order.status !== where.status) return { count: 0 }
          activeState.order.status = data.status
          return { count: 1 }
        },
      },
      inventoryItem: {
        update: async ({ where, data }) => {
          if (where.id !== 'inventory-1') throw new Error('Unexpected inventory item')
          activeState.stock += data.stock.increment
          return { id: where.id }
        },
        updateMany: async ({ where, data }) => {
          if (where.id !== 'inventory-1' || activeState.stock < where.stock.gte) return { count: 0 }
          activeState.stock -= data.stock.decrement
          return { count: 1 }
        },
      },
    }
  }

  return {
    inventoryItem: {
      findUnique: async ({ where }) => where.id === 'inventory-1'
        ? {
            id: 'inventory-1',
            stock: activeState.stock,
            size: 'M',
            sku: 'DEMO-001',
            priceCents: null,
            variant: {
              colorName: 'Black',
              product: {
                status: 'ACTIVE',
                name: '[DEMO] Hoodie',
                slug: 'demo-hoodie',
                priceCents: 5000,
                effectivePriceCents: 5000,
                images: [],
              },
            },
          }
        : null,
      updateMany: async ({ where, data }) => {
        if (where.id !== 'inventory-1' || activeState.stock < where.stock.gte) return { count: 0 }
        activeState.stock -= data.stock.decrement
        return { count: 1 }
      },
    },
    order: {
      count: async () => activeState.orders.length,
      findUnique: async ({ where }) => activeState.orders.find((order) => order.orderNumber === where.orderNumber) ?? null,
      create: async ({ data }) => {
        const order = {
          id: `order-${activeState.orders.length + 1}`,
          ...data,
          items: data.items.create,
        }
        activeState.orders.push(order)
        return order
      },
    },
    address: {
      findFirst: async ({ where }) => activeState.addresses.find((address) => address.userId === where.userId) ?? null,
      create: async ({ data }) => {
        addressSaveAttempts += 1
        if (addressSaveFails) throw new Error('Address write failed')
        activeState.addresses.push(data)
        return data
      },
    },
    cart: {
      delete: async ({ where }) => {
        if (where.id !== 'cart-1') throw new Error('Unexpected cart')
        activeState.cartExists = false
        return { id: where.id }
      },
    },
  }
}

const db = {
  $transaction: async (callback) => {
    if (state.mode === 'admin') {
      const previousStatus = state.order.status
      const previousStock = state.stock
      try {
        return await callback(createTransaction(state))
      } catch (error) {
        state.order.status = previousStatus
        state.stock = previousStock
        throw error
      }
    }

    const staged = {
      ...state,
      orders: state.orders.map((order) => ({ ...order })),
      addresses: state.addresses.map((address) => ({ ...address })),
    }
    const result = await callback(createTransaction(staged))
    state = staged
    return result
  },
  address: {
    findFirst: async () => null,
    create: async () => {
      outsideAddressWrites += 1
      throw new Error('Address write must be inside the order transaction')
    },
  },
}

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const mocks = {
  '@/lib/db': { db },
  '@/lib/auth': {
    requireAdmin: async () => ({}),
    getSessionUser: async () => checkoutUser,
    requireUser: async () => checkoutUser,
  },
  '@/lib/api': {
    ApiError,
    ok: (data, status = 200) => Response.json(data, { status }),
    handleError: (error) => Response.json(
      { error: error instanceof ApiError ? error.message : 'Unexpected error' },
      { status: error instanceof ApiError ? error.status : 500 }
    ),
    readJson: async (request, schema) => {
      const parsed = schema.safeParse(await request.json())
      if (!parsed.success) throw new ApiError(422, 'Invalid request body.')
      return parsed.data
    },
  },
  '@/lib/serialize': {
    orderInclude: { items: true },
    toOrderView: (order) => order,
  },
  '@/lib/constants': {
    ORDER_STATUSES: ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
    FREE_SHIPPING_THRESHOLD_CENTS: 15000,
    MAX_QTY_PER_ITEM: 10,
    SHIPPING_CENTS: 999,
  },
  '@/lib/services/cart': {
    resolveCart: async () => checkoutCart,
  },
}

const originalLoad = Module._load
Module._load = function (request, parent, isMain) {
  if (Object.prototype.hasOwnProperty.call(mocks, request)) return mocks[request]
  return originalLoad.call(this, request, parent, isMain)
}

const { PATCH } = require('../src/app/api/admin/orders/[id]/route.ts')
const { POST } = require('../src/app/api/orders/route.ts')

Module._load = originalLoad
Module._resolveFilename = originalResolveFilename

function adminRequest(status) {
  return new Request('http://localhost/api/admin/orders/order-1', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}

function checkoutRequest() {
  return new Request('http://localhost/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: checkoutUser.email,
      name: 'Test Customer',
      phone: '1234567890',
      line1: '123 Demo Street',
      line2: '',
      city: 'Lahore',
      state: 'Punjab',
      postalCode: '54000',
      country: 'Pakistan',
      saveAddress: true,
    }),
  })
}

test('parallel cancellation requests restock the order only once', async () => {
  state = {
    mode: 'admin',
    order: {
      id: 'order-1',
      orderNumber: 'VLR-2026-0001',
      status: 'CONFIRMED',
      items: [{ id: 'item-1', inventoryItemId: 'inventory-1', quantity: 2, productName: '[DEMO] Hoodie', size: 'M' }],
    },
    stock: 5,
  }

  const context = { params: Promise.resolve({ id: 'order-1' }) }
  const responses = await Promise.all([
    PATCH(adminRequest('CANCELLED'), context),
    PATCH(adminRequest('CANCELLED'), context),
  ])
  const bodies = await Promise.all(responses.map((response) => response.json()))

  assert.deepEqual(responses.map((response) => response.status), [200, 200])
  assert.ok(bodies.every((body) => body.status === 'CANCELLED'))
  assert.equal(state.stock, 7)
})

test('uncanceling with insufficient stock leaves the order cancelled', async () => {
  state = {
    mode: 'admin',
    order: {
      id: 'order-1',
      orderNumber: 'VLR-2026-0001',
      status: 'CANCELLED',
      items: [{ id: 'item-1', inventoryItemId: 'inventory-1', quantity: 2, productName: '[DEMO] Hoodie', size: 'M' }],
    },
    stock: 1,
  }

  const response = await PATCH(adminRequest('CONFIRMED'), {
    params: Promise.resolve({ id: 'order-1' }),
  })
  assert.equal(response.status, 409)
  assert.equal(state.order.status, 'CANCELLED')
  assert.equal(state.stock, 1)
})

test('address-save failure rolls checkout back instead of leaving an unreported order', async () => {
  state = { mode: 'checkout', stock: 5, orders: [], addresses: [], cartExists: true }
  addressSaveFails = true
  addressSaveAttempts = 0
  outsideAddressWrites = 0
  try {
    const response = await POST(checkoutRequest())
    assert.equal(response.status, 500)
    assert.equal(state.orders.length, 0)
    assert.equal(state.stock, 5)
    assert.equal(state.cartExists, true)
    assert.equal(state.addresses.length, 0)
    assert.equal(outsideAddressWrites, 0)
    assert.equal(addressSaveAttempts, 2)
  } finally {
    addressSaveFails = false
  }
})

test('successful checkout saves the address and order atomically', async () => {
  state = { mode: 'checkout', stock: 5, orders: [], addresses: [], cartExists: true }
  addressSaveAttempts = 0
  outsideAddressWrites = 0

  const response = await POST(checkoutRequest())
  assert.equal(response.status, 201)
  assert.equal(state.orders.length, 1)
  assert.equal(state.addresses.length, 1)
  assert.equal(state.stock, 3)
  assert.equal(state.cartExists, false)
  assert.equal(outsideAddressWrites, 0)
})
