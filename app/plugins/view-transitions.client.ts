import { defineNuxtPlugin, useRouter } from '#app'
import { useHomeModsCache, useViewTransitionModSlug } from '../composables/useViewTransitionMod'

function routeDepth(path: string): number {
  if (path.startsWith('/edit/')) return 2
  if (path.startsWith('/mods/') || (path.startsWith('/orgs/') && path.length > '/orgs/'.length)) return 1
  return 0
}

function extractModSlug(path: string): string | null {
  if (!path.startsWith('/mods/')) return null
  const slug = path.slice('/mods/'.length).replace(/\/$/, '')
  return slug && !slug.includes('/') ? decodeURIComponent(slug) : null
}

function isModListRoute(path: string): boolean {
  return path === '/' || (path.startsWith('/orgs/') && path.length > '/orgs/'.length)
}

function isInViewport(el: Element): boolean {
  const rect = el.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight
}

export default defineNuxtPlugin((nuxtApp) => {
  if (typeof document === 'undefined' || !('startViewTransition' in document)) return

  const supportsTypes = typeof CSS !== 'undefined'
    && typeof CSS.supports === 'function'
    && CSS.supports('selector(:active-view-transition-type(forward))')

  const vtModSlug = useViewTransitionModSlug()
  const homeModsCache = useHomeModsCache()
  const router = useRouter()

  let taggedEls: HTMLElement[] = []
  let transitionStarted = false
  let focusHeadingAfter = false

  const cleanup = () => {
    for (const el of taggedEls) {
      el.style.viewTransitionName = ''
    }
    taggedEls = []
    vtModSlug.value = null
    transitionStarted = false
  }

  const tagContainerElements = (slug: string): boolean => {
    const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(slug)
      : slug.replace(/["\\]/g, '\\$&')
    const card = document.querySelector<HTMLElement>(`[data-vt-mod="${escaped}"]`)
    if (!card || !isInViewport(card)) return false

    const logo = card.querySelector<HTMLElement>('[data-vt-role="logo"]')
    const title = card.querySelector<HTMLElement>('[data-vt-role="title"]')

    card.style.viewTransitionName = 'mod-card'
    taggedEls.push(card)
    if (logo) {
      logo.style.viewTransitionName = 'mod-logo'
      taggedEls.push(logo)
    }
    if (title) {
      title.style.viewTransitionName = 'mod-title'
      taggedEls.push(title)
    }
    vtModSlug.value = slug
    return true
  }

  const routeFocusToHeading = () => {
    if (!focusHeadingAfter) return
    focusHeadingAfter = false
    const heading = document.querySelector<HTMLElement>('.mod-title, main h1')
    heading?.focus({ preventScroll: true })
  }

  nuxtApp.hook('page:view-transition:start', (transition) => {
    transitionStarted = true
    transition.finished.catch(() => {}).finally(() => {
      cleanup()
      routeFocusToHeading()
    })
  })

  nuxtApp.hook('page:finish', () => {
    if (!transitionStarted) {
      cleanup()
      routeFocusToHeading()
    }
  })

  router.onError(() => {
    focusHeadingAfter = false
    cleanup()
  })

  router.beforeEach((to, from) => {
    cleanup()
    focusHeadingAfter = false
    if (!from.matched.length || !supportsTypes) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) return

    const activeEl = document.activeElement
    focusHeadingAfter = Boolean(activeEl instanceof HTMLElement && activeEl.matches(':focus-visible'))

    const toMod = extractModSlug(to.path)
    const fromMod = extractModSlug(from.path)

    // Forward Container Transform: mod list (/ or /orgs/:slug) -> /mods/:slug
    if (toMod && isModListRoute(from.path) && tagContainerElements(toMod)) {
      to.meta.viewTransition = { enabled: true, types: ['container'] }
      return
    }

    // Reverse Container Transform: /mods/:slug -> mod list (/ or /orgs/:slug)
    if (fromMod && isModListRoute(to.path)) {
      const targetListHasMod = to.path !== '/' || Boolean(homeModsCache.value?.mods.some((m) => m.slug === fromMod))
      if (targetListHasMod && tagContainerElements(fromMod)) {
        to.meta.viewTransition = { enabled: true, types: ['container'] }
        return
      }
    }

    const delta = routeDepth(to.path) - routeDepth(from.path)
    const types = delta > 0 ? ['forward'] : delta < 0 ? ['backward'] : []
    to.meta.viewTransition = types.length > 0 ? { enabled: true, types } : { enabled: true }
  })
})
