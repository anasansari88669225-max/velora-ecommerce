import { handleError, ok } from '@/lib/api'
import { getHomeData } from '@/lib/services/catalog'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getHomeData()
    return ok(data)
  } catch (err) {
    return handleError(err)
  }
}
