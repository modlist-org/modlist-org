<template>
  <div class="app-shell">
    <header
      ref="headerRef"
      class="site-header"
      :class="{ 'is-nav-collapsed': navCollapsed, 'is-scrolled': isScrolled }"
    >
      <div ref="headerInnerRef" class="container site-header-inner">
        <NuxtLink to="/" class="brand" @click="mobileOpen = false">
          <BrandMark />
          <span class="brand-name">modlist.org</span>
        </NuxtLink>

        <nav ref="siteNavRef" class="site-nav" aria-label="Primary">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.to"
            :to="link.to"
            class="site-nav-link"
            active-class="active"
            :exact-active-class="link.to === '/' ? 'active' : undefined"
            @focusin="prefetchRoute(link.to)"
            @pointerdown="prefetchRoute(link.to)"
          >
            {{ link.label }}
            <span v-if="link.count" class="nav-count">{{ link.count }}</span>
          </NuxtLink>
          <a href="https://neoumm.modlist.org" target="_blank" rel="noopener" class="site-nav-link">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
            {{ t('nav.download') }}
          </a>
          <a href="https://discord.modlist.org" target="_blank" rel="noopener" class="site-nav-link">
            <svg aria-hidden="true" viewBox="0 0 127.14 96.36" fill="currentColor"><path :d="discordPath" /></svg>
            Discord
          </a>
        </nav>

        <div class="header-actions">
          <div class="lang-dropdown">
            <UIDropdown
              :model-value="locale"
              default-value="en-US"
              :values="languages.map((l) => l.value)"
              :display="getLanguageName"
              disable-reset
              aria-label="Language"
              @update:model-value="onLanguageChange"
            />
          </div>

          <div v-if="loading" class="skeleton" style="width: 112px; height: 38px;" />
          <div v-else-if="user" ref="userMenuRef" class="user-menu">
            <button
              type="button"
              class="user-menu-trigger"
              aria-haspopup="menu"
              :aria-expanded="userMenuOpen"
              @click="toggleUserMenu"
            >
              <img :src="user.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
              <span class="user-menu-name">{{ user.globalName || user.username }}</span>
              <svg
                aria-hidden="true"
                class="user-menu-chevron"
                :class="{ 'is-expanded': userMenuOpen }"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m5.5 7.75 4.5 4.5 4.5-4.5" />
              </svg>
            </button>
            <Transition name="user-menu-pop">
              <div v-if="userMenuOpen" role="menu" class="user-menu-panel" @click="userMenuOpen = false">
                <div class="user-menu-header">
                  <strong>{{ user.globalName || user.username }}</strong>
                  <div v-if="user.isAdmin || user.isVerifiedDeveloper" class="user-menu-badges">
                    <span v-if="user.isAdmin" class="badge badge-admin">{{ t('nav.badge_admin') }}</span>
                    <span v-if="user.isVerifiedDeveloper" class="badge badge-verified">{{ t('mod.details.verified_source') }}</span>
                  </div>
                </div>
                <NuxtLink to="/submit" role="menuitem" class="user-menu-item">{{ t('nav.submit') }}</NuxtLink>
                <NuxtLink to="/pending" role="menuitem" class="user-menu-item">
                  {{ t('nav.pending_mods') }}
                  <span v-if="invitationsCount > 0" class="nav-count" style="margin-left: auto;">{{ invitationsCount }}</span>
                </NuxtLink>
                <NuxtLink to="/profile" role="menuitem" class="user-menu-item">{{ t('nav.profile') }}</NuxtLink>
                <NuxtLink v-if="user.isAdmin" to="/admin" role="menuitem" class="user-menu-item">{{ t('nav.admin') }}</NuxtLink>
                <NuxtLink v-if="user.isAdmin" to="/bots" role="menuitem" class="user-menu-item">{{ t('nav.bots') }}</NuxtLink>
                <button type="button" role="menuitem" class="user-menu-item danger" @click="logout">{{ t('nav.logout') }}</button>
              </div>
            </Transition>
          </div>
          <a v-else href="/api/auth/login" class="btn btn-discord btn-sm">
            <svg aria-hidden="true" viewBox="0 0 127.14 96.36" fill="currentColor"><path :d="discordPath" /></svg>
            {{ t('nav.login') }}
          </a>

          <button
            type="button"
            class="btn btn-ghost btn-icon menu-toggle"
            :aria-label="t('nav.menu')"
            :aria-expanded="mobileOpen"
            aria-controls="mobile-nav"
            @click="toggleMobileMenu"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path v-if="!mobileOpen" d="M4 7h16M4 12h16M4 17h16" /><path v-else d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      </div>

      <Transition name="mobile-nav-pop">
        <nav v-if="mobileOpen" id="mobile-nav" class="mobile-nav" aria-label="Primary" @click="mobileOpen = false">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.to"
            :to="link.to"
            class="site-nav-link"
            active-class="active"
            :exact-active-class="link.to === '/' ? 'active' : undefined"
            @pointerdown="prefetchRoute(link.to)"
          >
            {{ link.label }}
            <span v-if="link.count" class="nav-count">{{ link.count }}</span>
          </NuxtLink>
          <a href="https://neoumm.modlist.org" target="_blank" rel="noopener" class="site-nav-link">{{ t('nav.download') }}</a>
          <a href="https://discord.modlist.org" target="_blank" rel="noopener" class="site-nav-link">Discord</a>
          <div class="mobile-nav-lang" @click.stop>
            <UIDropdown
              :model-value="locale"
              default-value="en-US"
              :values="languages.map((l) => l.value)"
              :display="getLanguageName"
              disable-reset
              aria-label="Language"
              @update:model-value="onLanguageChange"
            />
          </div>
        </nav>
      </Transition>
    </header>

    <main class="app-main">
      <slot />
    </main>

    <footer class="site-footer">
      <div class="container site-footer-inner">
        <NuxtLink to="/" class="site-footer-mast" aria-label="modlist.org">
          <BrandMark />
          <span>modlist.org</span>
        </NuxtLink>
        <div class="site-footer-links">
          <NuxtLink to="/develop">Dev</NuxtLink>
          <NuxtLink to="/privacy">{{ t('nav.privacy') }}</NuxtLink>
          <NuxtLink to="/terms">{{ t('nav.terms') }}</NuxtLink>
          <NuxtLink to="/contact">{{ t('nav.contact') }}</NuxtLink>
          <a href="https://github.com/modlist-org" target="_blank" rel="noopener">GitHub</a>
        </div>
        <p class="site-footer-legal">&copy; {{ new Date().getFullYear() }} modlist.org</p>
      </div>
    </footer>

    <Transition name="tooltip-fade">
      <div
        v-if="tooltipVisible"
        ref="tooltipRef"
        role="tooltip"
        class="global-tooltip"
        :style="{
          left: `${adjustedX}px`,
          top: `${adjustedY}px`
        }"
      >
        {{ tooltipText }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '#imports'
import { useOverlayerState } from '../composables/useOverlayerState'
import type { SupportedLocale } from '../composables/useOverlayerState'
import { useAuth } from '../composables/useAuth'
import { prefetchRoute } from '../composables/useRoutePrefetch'

const { t, locale, setLocale } = useI18n()

const {
  saveLanguage,
  tooltipText,
  tooltipVisible,
  tooltipX,
  tooltipY,
  hideTooltip
} = useOverlayerState()

const onLanguageChange = (newLang: string) => {
  if (newLang && locale.value !== newLang) {
    setLocale(newLang as SupportedLocale)
  }
  saveLanguage(newLang)
}

const { user, loading, fetchUser, logout, invitationsCount } = useAuth()

const languages = [
  { value: 'en-US', label: 'English' },
  { value: 'ko-KR', label: '한국어' },
  { value: 'zh-CN', label: '简体中文' }
]

const getLanguageName = (value: string) => languages.find((l) => l.value === value)?.label ?? value

const discordPath = 'M107.7,8.07A105.15,105.15,0,0,0,77.26,0a77.19,77.19,0,0,0-3.3,6.83A96.67,96.67,0,0,0,53.22,6.83,77.19,77.19,0,0,0,49.88,0,105.15,105.15,0,0,0,19.44,8.07C3.66,31.58-1.86,54.65,1,77.53A105.73,105.73,0,0,0,32,96.36a77.7,77.7,0,0,0,6.63-10.85,68.43,68.43,0,0,1-10.5-5c.88-.65,1.72-1.34,2.53-2a75.58,75.58,0,0,0,73,0c.81.71,1.65,1.4,2.53,2a68.32,68.32,0,0,1-10.5,5,77.63,77.63,0,0,0,6.63,10.85,105.73,105.73,0,0,0,31-18.83C129.87,48.24,123.6,25.41,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53S36.18,40.36,42.45,40.36,53.83,46,53.83,53,48.72,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.24,60,73.24,53S78.41,40.36,84.69,40.36,96.07,46,96.07,53,91,65.69,84.69,65.69Z'

const navLinks = computed(() => {
  const links: Array<{ to: string; label: string; count?: number }> = [
    { to: '/', label: t('nav.home') },
    { to: '/orgs', label: t('nav.organizations') }
  ]
  if (user.value) {
    links.push({ to: '/submit', label: t('nav.submit') })
    links.push({ to: '/pending', label: t('nav.pending_mods'), count: invitationsCount.value || undefined })
    if (user.value.isAdmin) links.push({ to: '/admin', label: t('nav.admin') })
  }
  return links
})

const headerRef = ref<HTMLElement | null>(null)
const headerInnerRef = ref<HTMLElement | null>(null)
const siteNavRef = ref<HTMLElement | null>(null)
const navCollapsed = ref(false)
const isScrolled = ref(false)
const mobileOpen = ref(false)
const userMenuOpen = ref(false)
const userMenuRef = ref<HTMLElement | null>(null)

let headerResizeObserver: ResizeObserver | null = null
let measureRaf: number | null = null

const updateScrollState = () => {
  isScrolled.value = window.scrollY > 8
}

const updateNavCollapse = () => {
  const header = headerRef.value
  const inner = headerInnerRef.value
  const nav = siteNavRef.value
  if (!header || !inner || !nav) return

  const wasCollapsed = header.classList.contains('is-nav-collapsed')
  header.classList.add('is-measuring')
  if (wasCollapsed) {
    header.classList.remove('is-nav-collapsed')
  }

  const navHiddenByMedia = getComputedStyle(nav).display === 'none'
  const overflows = navHiddenByMedia
    || nav.scrollWidth > nav.clientWidth
    || inner.scrollWidth > inner.clientWidth

  header.classList.toggle('is-nav-collapsed', overflows)
  navCollapsed.value = overflows
  if (!overflows) {
    mobileOpen.value = false
  }

  if (measureRaf !== null) cancelAnimationFrame(measureRaf)
  measureRaf = requestAnimationFrame(() => {
    header.classList.remove('is-measuring')
    measureRaf = null
  })
}

const toggleUserMenu = () => {
  userMenuOpen.value = !userMenuOpen.value
  if (userMenuOpen.value) mobileOpen.value = false
}

const toggleMobileMenu = () => {
  mobileOpen.value = !mobileOpen.value
  if (mobileOpen.value) userMenuOpen.value = false
}

const onAvatarError = (e: Event) => {
  (e.target as HTMLImageElement).src = '/images/default_avatar.png'
}

const onDocumentClick = (e: MouseEvent) => {
  const target = e.target as Node
  if (userMenuRef.value && !userMenuRef.value.contains(target)) {
    userMenuOpen.value = false
  }
  if (mobileOpen.value && headerRef.value && !headerRef.value.contains(target)) {
    mobileOpen.value = false
  }
}

const onDocumentKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    userMenuOpen.value = false
    mobileOpen.value = false
    hideTooltip()
  }
}

watch([navLinks, locale, user, loading], () => {
  nextTick(updateNavCollapse)
})

const tooltipRef = ref<HTMLElement | null>(null)
const adjustedX = ref(-9999)
const adjustedY = ref(-9999)

watch([tooltipX, tooltipY, tooltipVisible, tooltipText], () => {
  if (!tooltipVisible.value) {
    adjustedX.value = -9999
    adjustedY.value = -9999
    return
  }

  nextTick(() => {
    if (!tooltipRef.value) return
    const rect = tooltipRef.value.getBoundingClientRect()
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight

    let x = tooltipX.value
    let y = tooltipY.value

    if (x + rect.width > viewportWidth - 16) {
      x = viewportWidth - rect.width - 16
    }
    if (x < 16) x = 16

    if (y + rect.height > viewportHeight - 16) {
      y = viewportHeight - rect.height - 16
    }
    if (y < 16) y = 16

    adjustedX.value = x
    adjustedY.value = y
  })
}, { immediate: true })

onMounted(async () => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onDocumentKeydown)
  window.addEventListener('scroll', updateScrollState, { passive: true })
  updateScrollState()

  if (headerInnerRef.value && typeof ResizeObserver !== 'undefined') {
    headerResizeObserver = new ResizeObserver(updateNavCollapse)
    headerResizeObserver.observe(headerInnerRef.value)
  }
  updateNavCollapse()
  document.fonts?.ready.then(updateNavCollapse)
  await fetchUser()
  nextTick(updateNavCollapse)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onDocumentKeydown)
  window.removeEventListener('scroll', updateScrollState)
  headerResizeObserver?.disconnect()
  if (measureRaf !== null) cancelAnimationFrame(measureRaf)
})
</script>
