import { z } from 'zod'
import { handleError, ok, readJson } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'
import { runChatAgent } from '@/lib/ai/agent'
import { MAX_CHAT_HISTORY } from '@/lib/constants'

export const dynamic = 'force-dynamic'

const schema = z.object({
  message: z.string().trim().min(1, 'Say something first').max(500, 'Message is too long'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(MAX_CHAT_HISTORY)
    .default([]),
})

/**
 * POST /api/chat
 * Inventory-aware AI shopping assistant.
 * The LLM never touches the database: it requests backend tools, the backend
 * runs them against verified inventory, and the model composes the reply from
 * those results only.
 */
export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!rateLimit(`chat:${ip}`, 30, 5 * 60 * 1000).allowed) {
      return ok(
        {
          reply: 'You are sending messages a bit fast - give me a moment and try again.',
          products: [],
          toolsUsed: [],
          degraded: true,
          inventoryStatus: 'not_checked',
        },
        200
      )
    }

    // Fail fast if LLM is not properly configured (placeholder credentials)
    const apiKey = process.env.DASHSCOPE_API_KEY?.trim()
    if (!apiKey || apiKey === 'your_api_key_here') {
      // Run the agent without LLM - it will use deterministic fallback
      const body = await readJson(req, schema)
      const result = await runChatAgent(body.history, body.message)
      return ok({ ...result, degraded: true })
    }

    const body = await readJson(req, schema)
    const result = await runChatAgent(body.history, body.message)
    return ok(result)
  } catch (err) {
    return handleError(err)
  }
}
