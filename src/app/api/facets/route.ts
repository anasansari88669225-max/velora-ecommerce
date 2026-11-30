import { handleError, ok } from '@/lib/api'
import { getFacets } from '@/lib/services/catalog'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const facets = await getFacets()
    return ok(facets)
  } catch (err) {
    return handleError(err)
  }
}
