import { useAsyncData, useRequestFetch } from '#imports'

const CACHE_TTL_MS = 30_000

interface CacheEntry {
  data: unknown
  ts: number
}

const dataCache = new Map<string, CacheEntry>()
const inflight = new Map<string, Promise<unknown>>()

export function getCachedApiData<T>(url: string): T | undefined {
  if (!import.meta.client) return undefined
  const entry = dataCache.get(url)
  if (!entry) return undefined
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    dataCache.delete(url)
    return undefined
  }
  return entry.data as T
}

export function setCachedApiData(url: string, data: unknown) {
  if (!import.meta.client) return
  dataCache.set(url, { data, ts: Date.now() })
}

export function invalidateRouteCache(prefix?: string) {
  if (!import.meta.client) return
  if (!prefix) {
    dataCache.clear()
    inflight.clear()
    return
  }
  for (const key of dataCache.keys()) {
    if (key.startsWith(prefix)) dataCache.delete(key)
  }
  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) inflight.delete(key)
  }
}

export function fetchApiWithDedup<T>(url: string): Promise<T> {
  if (!import.meta.client) {
    const requestFetch = useRequestFetch()
    return requestFetch(url) as Promise<T>
  }
  const existing = inflight.get(url)
  if (existing) return existing as Promise<T>

  const promise = ($fetch(url) as Promise<T>)
    .then((res) => {
      setCachedApiData(url, res)
      return res
    })
    .finally(() => {
      if (inflight.get(url) === promise) inflight.delete(url)
    })

  inflight.set(url, promise)
  return promise
}

export function prefetchApi(url: string) {
  if (!import.meta.client) return
  if (getCachedApiData(url) !== undefined || inflight.has(url)) return
  fetchApiWithDedup(url).catch(() => {})
}

export function prefetchRoute(path: string) {
  if (!import.meta.client || !path) return
  const clean = path.split('?')[0]?.replace(/\/$/, '') || '/'
  if (clean === '/orgs') {
    prefetchApi('/api/orgs')
  } else if (clean.startsWith('/orgs/')) {
    const slug = clean.slice('/orgs/'.length)
    if (slug && !slug.includes('/')) prefetchApi(`/api/orgs/${slug}`)
  } else if (clean.startsWith('/mods/')) {
    const slug = clean.slice('/mods/'.length)
    if (slug && !slug.includes('/')) prefetchApi(`/api/mods/${slug}`)
  } else if (clean === '/cli') {
    prefetchApi('/api/mods?limit=3')
  }
}

export function useCachedApiFetch<T>(
  url: string,
  options?: {
    lazy?: boolean
    default?: () => T
    seedWhenMissing?: boolean
  }
) {
  const requestFetch = useRequestFetch()
  const key = `api:${url}`

  return useAsyncData<T>(
    key,
    async (): Promise<T> => {
      if (!import.meta.client) {
        return await (requestFetch(url) as Promise<T>)
      }
      return await fetchApiWithDedup<T>(url)
    },
    {
      lazy: options?.lazy,
      default: options?.default,
      getCachedData: (k, nuxtApp) => {
        if (import.meta.client) {
          const warm = getCachedApiData<T>(url)
          if (warm !== undefined) return warm
          if (nuxtApp.isHydrating) {
            const hydrated = (nuxtApp.payload.data[k] ?? nuxtApp.static.data[k]) as T | undefined
            if (hydrated !== undefined) {
              setCachedApiData(url, hydrated)
              return hydrated
            }
          }
          return undefined
        }
        return nuxtApp.payload.data[k] ?? nuxtApp.static.data[k]
      }
    }
  )
}
