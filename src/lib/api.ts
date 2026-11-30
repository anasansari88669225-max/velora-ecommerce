import { NextResponse } from 'next/server'
import type { ZodType } from 'zod'

/** Error with an HTTP status code; converted to a safe JSON response by handleError. */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data as object, { status })
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return 'local'
}

/** Parse + validate a JSON request body with zod. Throws ApiError(400/422) on failure. */
export async function readJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON.')
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const path = issue?.path?.join('.')
    throw new ApiError(422, issue ? `${path || 'body'}: ${issue.message}` : 'Invalid request body.')
  }
  return parsed.data
}

/** Central error handler: ApiError -> safe message; anything else -> generic 500. */
export function handleError(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status })
  }
  console.error('[velora-api]', err)
  return NextResponse.json(
    { error: 'Something went wrong on our side. Please try again.' },
    { status: 500 }
  )
}
