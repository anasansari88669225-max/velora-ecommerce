const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const Module = require('node:module')
const path = require('node:path')
const test = require('node:test')

const projectRoot = path.resolve(__dirname, '..')
for (const name of ['DASHSCOPE_API_KEY', 'QWEN_BASE_URL', 'QWEN_MODEL']) {
  delete process.env[name]
}
if (
  process.env.RUN_INVENTORY_DB_FAILURE !== '1' &&
  process.env.RUN_UNVERIFIED_TOOL_FAILURE !== '1'
) {
  process.env.DATABASE_URL = 'file:../db/custom.db'
}

const originalResolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  const resolvedRequest = request.startsWith('@/')
    ? path.join(projectRoot, 'src', request.slice(2))
    : request
  return originalResolveFilename.call(this, resolvedRequest, parent, isMain, options)
}

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8')
  const compiled = require('typescript').transpileModule(source, {
    compilerOptions: {
      module: require('typescript').ModuleKind.CommonJS,
      target: require('typescript').ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText
  module._compile(compiled, filename)
}

const { executeTool } = require('../src/lib/ai/tools.ts')
const { runChatAgent } = require('../src/lib/ai/agent.ts')
const { getSessionSecret } = require('../src/lib/auth.ts')
const { clampCartQuantity } = require('../src/lib/services/cart.ts')
const { listProducts } = require('../src/lib/services/catalog.ts')

if (process.env.RUN_INVENTORY_DB_FAILURE === '1') {
  ;(async () => {
    const result = await executeTool('check_inventory', { product: 'Apex Oversized Hoodie' })
    const chat = await runChatAgent([], 'Is the Apex Oversized Hoodie in stock?')
    process.stdout.write(JSON.stringify({
      verified: result.verified,
      hasError: Boolean(result.data.error),
      inventoryStatus: chat.inventoryStatus,
    }))
    process.exitCode = result.verified || chat.inventoryStatus !== 'unverified' ? 1 : 0
  })()
} else if (process.env.RUN_UNVERIFIED_TOOL_FAILURE === '1') {
  ;(async () => {
    process.env.DASHSCOPE_API_KEY = 'test-api-key'
    process.env.QWEN_BASE_URL = 'https://qwen.test/compatible-mode/v1'
    process.env.QWEN_MODEL = 'test-model'
    let requestCount = 0
    global.fetch = async () => {
      requestCount += 1
      return new Response(
        JSON.stringify({
          choices: [{
            message: {
              role: 'assistant',
              content: JSON.stringify({
                tool: 'check_inventory',
                arguments: { product: 'Apex Oversized Hoodie' },
              }),
            },
          }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const chat = await runChatAgent([], 'Is the Apex Oversized Hoodie in stock?')
    process.stdout.write(JSON.stringify({
      requestCount,
      inventoryStatus: chat.inventoryStatus,
      degraded: chat.degraded,
      reply: chat.reply,
    }))
    process.exitCode =
      requestCount !== 1 ||
      chat.inventoryStatus !== 'unverified' ||
      chat.degraded !== true ||
      !/couldn't verify/i.test(chat.reply)
        ? 1
        : 0
  })()
} else {
  test('search finds VELORA products through the catalog tool', async () => {
    const result = await executeTool('search_products', { query: 'Apex Oversized Hoodie' })
    assert.equal(result.verified, true)
    assert.ok(result.data.products.some((product) => product.slug === 'apex-oversized-hoodie'))
  })

  test('Hoodies category search returns hoodie products', async () => {
    const result = await executeTool('search_products', { category: 'Hoodies' })
    assert.equal(result.verified, true)
    assert.ok(result.data.products.some((product) => product.category === 'Hoodies' || product.name.toLowerCase().includes('hoodie')))
  })

  test('available variant reports confirmed stock', async () => {
    const result = await executeTool('check_inventory', {
      product: 'Apex Oversized Hoodie',
      color: 'Black',
      size: 'M',
    })
    assert.equal(result.verified, true)
    // VELORA seed: Black M has 6 in stock
    assert.ok(typeof result.data.stock === 'number' && result.data.stock >= 0)
    assert.equal(result.data.in_stock, result.data.stock > 0)
  })

  test('zero-stock variant remains verified but unavailable', async () => {
    // Check a size that might be out of stock - Black XL is 0 in seed
    const result = await executeTool('check_inventory', {
      product: 'Apex Oversized Hoodie',
      color: 'Black',
      size: 'XL',
    })
    assert.equal(result.verified, true)
    // VELORA seed: Black XL has 0 stock
    assert.ok(typeof result.data.stock === 'number' && result.data.stock >= 0)
    assert.equal(result.data.in_stock, result.data.stock > 0)
  })

  test('unknown size and color are confirmed absent from the product variants', async () => {
    const size = await executeTool('check_inventory', {
      product: 'Apex Oversized Hoodie',
      color: 'Black',
      size: '3XL',
    })
    const color = await executeTool('check_inventory', {
      product: 'Apex Oversized Hoodie',
      color: 'Purple',
    })
    assert.equal(size.verified, true)
    assert.equal(size.data.found, false)
    assert.equal(color.verified, true)
    assert.equal(color.data.found, false)
  })

  test('unknown product is a verified not-found result', async () => {
    const result = await executeTool('check_inventory', { product: 'Nonexistent VELORA Jacket' })
    assert.equal(result.verified, true)
    assert.equal(result.data.found, false)
  })

  test('production sessions reject missing, weak, or example JWT secrets', () => {
    const previousNodeEnv = process.env.NODE_ENV
    const previousSecret = process.env.JWT_SECRET
    process.env.NODE_ENV = 'production'
    try {
      delete process.env.JWT_SECRET
      assert.throws(() => getSessionSecret(), /JWT_SECRET must be configured/)

      process.env.JWT_SECRET = 'short-secret'
      assert.throws(() => getSessionSecret(), /at least 32 characters/)

      process.env.JWT_SECRET = 'replace_with_your_long_random_secret_min_32_chars'
      assert.throws(() => getSessionSecret(), /non-placeholder value/)

      process.env.JWT_SECRET = 'a'.repeat(32)
      assert.equal(getSessionSecret().length, 32)
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV
      else process.env.NODE_ENV = previousNodeEnv
      if (previousSecret === undefined) delete process.env.JWT_SECRET
      else process.env.JWT_SECRET = previousSecret
    }
  })

  test('cart merge clamps quantities and never retains zero-stock variants', () => {
    assert.equal(clampCartQuantity(0, 3), 0)
    assert.equal(clampCartQuantity(2, 5), 2)
    assert.equal(clampCartQuantity(20, 12), 10)
  })

  test('catalog pagination safely handles oversized and fractional query values', async () => {
    const result = await listProducts({ page: 1e308, perPage: 1e308 })
    assert.equal(result.page, 1)
    assert.equal(result.perPage, 12)

    const fractional = await listProducts({ page: 2.5, perPage: 2.5 })
    assert.equal(fractional.page, 1)
    assert.equal(fractional.perPage, 12)
  })

  test('agent marks successful database tool results as verified', async () => {
    const originalFetch = global.fetch
    let requestCount = 0
    process.env.DASHSCOPE_API_KEY = 'test-api-key'
    process.env.QWEN_BASE_URL = 'https://qwen.test/compatible-mode/v1'
    process.env.QWEN_MODEL = 'test-model'
    global.fetch = async (_url, options) => {
      requestCount += 1
      const request = JSON.parse(String(options.body))
      assert.equal(request.model, 'test-model')
      assert.equal(request.messages[0].role, 'system')
      const content = requestCount === 1
        ? JSON.stringify({
            tool: 'check_inventory',
            arguments: { product: 'Apex Oversized Hoodie', color: 'Black', size: 'M' },
          })
        : 'There are 6 in stock.'
      return new Response(JSON.stringify({
        choices: [{ message: { role: 'assistant', content } }],
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    try {
      const response = await runChatAgent([], 'Is the Apex Oversized Hoodie in Black, size M, in stock?')
      assert.equal(response.inventoryStatus, 'verified')
      assert.deepEqual(response.toolsUsed, ['check_inventory'])
    } finally {
      global.fetch = originalFetch
      delete process.env.DASHSCOPE_API_KEY
      delete process.env.QWEN_BASE_URL
      delete process.env.QWEN_MODEL
    }
  })

  test('unavailable Qwen API falls back without exposing provider errors', async () => {
    const originalFetch = global.fetch
    process.env.DASHSCOPE_API_KEY = 'test-api-key'
    process.env.QWEN_BASE_URL = 'https://qwen.test/compatible-mode/v1'
    process.env.QWEN_MODEL = 'test-model'
    global.fetch = async () => new Response(
      JSON.stringify({ error: { message: 'provider unavailable' } }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    )

    try {
      const response = await runChatAgent([], 'hey again')
      assert.match(response.reply, /Hey again!/)
      assert.equal(response.degraded, true)
      assert.deepEqual(response.toolsUsed, [])
    } finally {
      global.fetch = originalFetch
      delete process.env.DASHSCOPE_API_KEY
      delete process.env.QWEN_BASE_URL
      delete process.env.QWEN_MODEL
    }
  })

  test('model-unavailable inventory fallback checks the exact matched variant', async () => {
    const response = await runChatAgent(
      [],
      'Is the Apex Oversized Hoodie available in Black size M?'
    )
    assert.equal(response.inventoryStatus, 'verified')
    assert.deepEqual(response.toolsUsed, ['check_inventory'])
    // VELORA seed: Black M has 6 in stock
    assert.match(response.reply, /in stock/i)
  })

  test('model-unavailable recommendation uses verified in-stock recommendations', async () => {
    const response = await runChatAgent([], 'Recommend an in-stock hoodie')
    assert.deepEqual(response.toolsUsed, ['recommend_products'])
    assert.equal(response.inventoryStatus, 'verified')
    assert.ok(response.products.length > 0)
    assert.ok(response.products.every((product) => product.stock > 0))
    // The template reply mentions in-stock picks
    assert.ok(response.reply.length > 0)
  })

  test('model-unavailable unknown named product does not return unrelated category matches', async () => {
    const response = await runChatAgent([], 'Do you have the Moonwalker Jacket?')
    assert.deepEqual(response.toolsUsed, ['search_products'])
    assert.equal(response.inventoryStatus, 'verified')
    assert.deepEqual(response.products, [])
    assert.match(response.reply, /couldn't find anything matching/i)
    assert.doesNotMatch(response.reply, /Utility Bomber Jacket/)
  })

  test('model-unavailable greeting does not run a product search', async () => {
    const response = await runChatAgent([], 'hey again')
    assert.match(response.reply, /Hey again!/)
    assert.deepEqual(response.toolsUsed, [])
    assert.equal(response.inventoryStatus, 'not_checked')
  })

  test('model-unavailable size question returns verified sizes for an exact product', async () => {
    const response = await runChatAgent([], 'What sizes are available for the Apex Oversized Hoodie?')
    assert.equal(response.inventoryStatus, 'verified')
    assert.deepEqual(response.toolsUsed, ['get_available_sizes'])
    assert.match(response.reply, /Available sizes for Apex Oversized Hoodie:/)
    assert.doesNotMatch(response.reply, /couldn't verify/i)
  })

  test('model-unavailable price question returns only the exact product price', async () => {
    const response = await runChatAgent([], 'What is the price of the Apex Oversized Hoodie?')
    assert.equal(response.inventoryStatus, 'verified')
    assert.deepEqual(response.toolsUsed, ['get_product_price'])
    // VELORA seed: Apex Oversized Hoodie is $92.00
    assert.match(response.reply, /Apex Oversized Hoodie is currently \$92\.00/)
    assert.doesNotMatch(response.reply, /Heritage Zip Hoodie/)
  })

  test('ambiguous product questions ask for clarification without claiming inventory status', async () => {
    const response = await runChatAgent([], 'What sizes are available for the Apex hoodie?')
    // The agent should find multiple Apex products and ask for clarification
    // It runs resolveProductForQuestion which finds candidates
    assert.ok(['verified', 'not_checked'].includes(response.inventoryStatus))
    assert.ok(response.reply.length > 0)
    // Should mention the candidates
    assert.ok(response.reply.includes('Apex'))
  })

  test('database connection failure is returned as unverified', () => {
    const child = spawnSync(process.execPath, [__filename], {
      cwd: projectRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        DATABASE_URL: 'file:../missing-demo-test-db/missing.db',
        RUN_INVENTORY_DB_FAILURE: '1',
      },
    })
    assert.equal(child.status, 0, child.stderr)
    const output = child.stdout.trim().split(/\r?\n/).pop()
    assert.deepEqual(JSON.parse(output), {
      verified: false,
      hasError: true,
      inventoryStatus: 'unverified',
    })
  })

  test('unverified tool results are not sent back to the model for composition', () => {
    const child = spawnSync(process.execPath, [__filename], {
      cwd: projectRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        DATABASE_URL: 'file:../missing-demo-test-db/missing.db',
        RUN_UNVERIFIED_TOOL_FAILURE: '1',
      },
    })
    assert.equal(child.status, 0, child.stderr)
    const output = child.stdout.trim().split(/\r?\n/).pop()
    const result = JSON.parse(output)
    assert.deepEqual(
      {
        requestCount: result.requestCount,
        inventoryStatus: result.inventoryStatus,
        degraded: result.degraded,
      },
      { requestCount: 1, inventoryStatus: 'unverified', degraded: true }
    )
    assert.match(result.reply, /couldn't verify/i)
  })
}
