'use client'

import { useEffect, useState } from 'react'

export type Route = {
  path: string
  segments: string[]
  query: URLSearchParams
}

const DEFAULT_ROUTE: Route = { path: '/', segments: [], query: new URLSearchParams() }

function parseHash(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [pathPart, queryPart] = raw.split('?')
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
  return {
    path,
    segments: path.split('/').filter(Boolean),
    query: new URLSearchParams(queryPart ?? ''),
  }
}

/** Programmatic navigation using the hash router (#/shop?category=hoodies). */
export function navigate(path: string) {
  if (`#${path}` === window.location.hash) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  window.location.hash = path
}

/** Navigate and force a full re-read of the hash (useful after same-path updates). */
export function navigateRefresh(path: string) {
  window.location.hash = ''
  window.location.hash = path
}

export function buildQuery(base: URLSearchParams, updates: Record<string, string | number | boolean | null | undefined>): string {
  const q = new URLSearchParams(base.toString())
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === undefined || value === '' || value === false) q.delete(key)
    else q.set(key, String(value))
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(DEFAULT_ROUTE)

  useEffect(() => {
    const apply = () => {
      setRoute(parseHash())
      window.scrollTo({ top: 0 })
    }
    apply() // sync in case the initial URL already had a hash
    window.addEventListener('hashchange', apply)
    return () => window.removeEventListener('hashchange', apply)
  }, [])

  return route
}
