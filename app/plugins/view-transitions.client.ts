import { defineNuxtPlugin, useRouter } from '#app'

function routeDepth(path: string): number {
  if (path.startsWith('/edit/')) return 2
  if (path.startsWith('/mods/') || (path.startsWith('/orgs/') && path.length > '/orgs/'.length)) return 1
  return 0
}

export default defineNuxtPlugin(() => {
  if (typeof document === 'undefined' || !('startViewTransition' in document)) return

  const supportsTypes = typeof CSS !== 'undefined'
    && typeof CSS.supports === 'function'
    && CSS.supports('selector(:active-view-transition-type(forward))')

  const router = useRouter()
  router.beforeEach((to, from) => {
    if (!from.matched.length || !supportsTypes) return
    const delta = routeDepth(to.path) - routeDepth(from.path)
    const types = delta > 0 ? ['forward'] : delta < 0 ? ['backward'] : []
    to.meta.viewTransition = types.length > 0 ? { enabled: true, types } : { enabled: true }
  })
})
