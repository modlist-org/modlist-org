<template>
  <div class="home">
    <header class="index-head">
      <div class="index-head-copy">
        <h1 class="page-title">{{ t('subtitle') }}</h1>
        <p class="page-subtitle">{{ t('home.hero_subtitle') }}</p>
      </div>

      <div class="index-head-controls">
        <div class="index-search">
          <svg aria-hidden="true" class="index-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            v-model="searchQuery"
            type="search"
            name="q"
            :placeholder="t('search.placeholder')"
            :aria-label="t('search.placeholder')"
            @input="debouncedFetch"
          >
        </div>
        <a href="https://neoumm.modlist.org" target="_blank" rel="noopener" class="index-app-link">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
          <span>{{ t('home.get_app') }}</span>
        </a>
      </div>
    </header>

    <div class="browse">
      <aside id="catalogue-filters" class="filters" :class="{ open: filtersOpen }">
        <div class="filter-section">
          <h2 class="filter-title">{{ t('filter.game') }}</h2>
          <UIToggle
            :model-value="isAllGamesActive"
            :default-value="true"
            :label="t('games.all')"
            disable-reset
            @update:model-value="selectAllGames"
          />
          <div v-if="GAMES.length > GAME_SEARCH_THRESHOLD" class="filter-search">
            <input
              v-model="gameFilterQuery"
              type="search"
              :placeholder="t('submit.game_search_placeholder')"
              :aria-label="t('submit.game_search_placeholder')"
            >
          </div>
          <div class="filter-scroll">
            <UIToggle
              v-for="game in visibleGameOptions"
              :key="game"
              :model-value="isGameActive(game)"
              :default-value="false"
              :label="getGameLabelOnly(game)"
              disable-reset
              @update:model-value="toggleGame(game)"
            />
          </div>
        </div>

        <div class="filter-section filter-section-ruled">
          <h2 class="filter-title">{{ t('filter.category') }}</h2>
          <UIToggle
            v-for="cat in CATEGORY_FILTERS"
            :key="cat"
            :model-value="isCategoryActive(cat)"
            :default-value="cat === 'all'"
            :label="getCategoryLabelOnly(cat)"
            disable-reset
            @update:model-value="selectCategory(cat)"
          />
        </div>

        <button v-if="hasActiveFilters" type="button" class="btn btn-ghost btn-sm filter-clear-btn" @click="clearFilters">
          {{ t('home.clear_filters') }}
        </button>
      </aside>

      <section class="results">
        <div class="results-toolbar">
          <button
            type="button"
            class="btn btn-secondary btn-sm filters-toggle"
            :class="{ 'has-filters': hasActiveFilters }"
            :aria-expanded="filtersOpen"
            aria-controls="catalogue-filters"
            @click="filtersOpen = !filtersOpen"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            <span>{{ t('home.filters') }}</span>
            <span v-if="activeFilterCount > 0" class="filters-toggle-count">{{ activeFilterCount }}</span>
          </button>
          <span class="results-count">{{ loadingMods ? '' : t('home.results', { count: totalMods }) }}</span>
          <div class="sort-box">
            <UIDropdown
              v-model="sortBy"
              default-value="downloads_desc"
              :values="['updated', 'created', 'downloads_desc', 'downloads_asc', 'name_asc', 'name_desc']"
              :display="getSortLabel"
              disable-reset
            />
          </div>
        </div>

        <Transition name="mods-fade" mode="out-in">
          <div v-if="loadingMods" key="mods-loading" class="rule-list mods-list" aria-busy="true">
            <div v-for="n in 6" :key="n" class="rule-row mod-row mod-row-skeleton">
              <div class="skeleton mod-logo" />
              <div class="mod-info">
                <div class="skeleton skeleton-title" />
                <div class="skeleton skeleton-line" />
                <div class="skeleton skeleton-meta" />
              </div>
              <div class="mod-stats">
                <div class="skeleton skeleton-stat" />
              </div>
            </div>
          </div>

          <div v-else-if="mods.length > 0" key="mods-results" class="mods-results">
            <div class="rule-list mods-list" :class="{ 'is-entering': animateRows }">
              <NuxtLink
                v-for="(mod, idx) in mods"
                :key="mod._id"
                :to="`/mods/${mod.slug}`"
                :data-vt-mod="mod.slug"
                :style="[modTransitionStyle(mod.slug, 'card'), { '--row-idx': Math.min(idx, 7) }]"
                class="rule-row rule-row-interactive mod-row"
                :class="{ featured: mod.isFeatured }"
                @pointerenter="prefetchRoute(`/mods/${mod.slug}`)"
                @focusin="prefetchRoute(`/mods/${mod.slug}`)"
                @pointerdown="prefetchRoute(`/mods/${mod.slug}`)"
              >
                <div class="mod-logo" data-vt-role="logo" :style="modTransitionStyle(mod.slug, 'logo')">
                  <img v-if="mod.logo" :src="mod.logo" :alt="mod.name" loading="lazy">
                  <span v-else :style="getFallbackGradientStyle(mod.name)">{{ mod.name ? mod.name.charAt(0).toUpperCase() : 'M' }}</span>
                </div>

                <div class="mod-info">
                  <div class="mod-heading">
                    <h3 class="mod-name" data-vt-role="title" :style="modTransitionStyle(mod.slug, 'title')">{{ mod.name }}</h3>
                    <span v-if="mod.isFeatured" class="status-pill badge-featured">{{ t('sort.featured', 'Featured') }}</span>
                    <span v-if="!mod.isApproved" class="status-pill badge-pending">{{ t('mod.details.pending_approval') }}</span>
                  </div>

                  <p class="mod-summary">{{ localizedText(mod, locale).summary }}</p>

                  <div class="mod-foot">
                    <div class="mod-authors">
                      <div class="avatar-stack">
                        <OrgAvatar v-if="mod.organization" :name="mod.organization.name" :logo="mod.organization.logo" :size="18" />
                        <img
                          v-for="person in creditedPeople(mod).slice(0, mod.organization ? 2 : 3)"
                          :key="person._id"
                          :src="person.avatar || '/images/default_avatar.png'"
                          alt=""
                          @error="onAvatarError"
                        >
                      </div>
                      <span class="mod-author-names" :title="getFullAuthorsText(mod)">{{ getAuthorsText(mod) }}</span>
                      <svg v-if="!mod.organization && mod.authorId?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" class="verified-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" role="img" :aria-label="t('mod.details.verified_source')"><path d="m5 12 5 5 9-10" /></svg>
                    </div>

                    <span class="meta-sep" aria-hidden="true">/</span>

                    <div class="meta-row mod-meta">
                      <span class="mod-meta-games">{{ modGames(mod).map(getGameLabelOnly).join(', ') }}</span>
                      <template v-if="mod.categories.length > 0">
                        <span class="meta-sep" aria-hidden="true">&middot;</span>
                        <span class="mod-meta-cats">{{ formatCategories(mod.categories) }}</span>
                      </template>
                    </div>
                  </div>
                </div>

                <div class="mod-stats">
                  <span class="mod-downloads">
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
                    {{ formatNumber(mod.downloads) }}
                  </span>
                  <span v-if="mod.latestVersion" class="mod-version">v{{ mod.latestVersion.version }}</span>
                </div>
              </NuxtLink>
            </div>

            <div v-if="totalPages > 1" class="pagination-container">
              <button type="button" class="pagination-btn" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">
                {{ t('pagination.prev') }}
              </button>
              <div class="pagination-pages">
                <button
                  v-for="p in visiblePages"
                  :key="p"
                  type="button"
                  class="pagination-page-btn"
                  :class="{ active: p === currentPage }"
                  @click="changePage(p)"
                >
                  {{ p }}
                </button>
              </div>
              <button type="button" class="pagination-btn" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">
                {{ t('pagination.next') }}
              </button>
            </div>
          </div>

          <div v-else key="mods-empty" class="empty-state">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" /></svg>
            <p>{{ t('home.no_mods') }}</p>
          </div>
        </Transition>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { localizedText } from '../utils/locales'
import { ref, onMounted, watch, computed } from 'vue'
import { useI18n, useSeoMeta } from '#imports'
import { creditedPeople } from '../utils/credits'
import { GAME_IDS, gameLabelKey } from '../utils/games'
import { useHomeModsCache, useModTransitionStyle } from '../composables/useViewTransitionMod'
import { prefetchRoute, useCachedApiFetch } from '../composables/useRoutePrefetch'

interface ModVersion {
  version: string
  downloadUrl: string
  changelog: string
  isApproved: boolean
  createdAt: string
  submittedBy?: {
    username: string
    globalName?: string
  }
}

interface ModItem {
  _id: string
  name: string
  slug: string
  summary: string
  description?: string
  game: 'adofai' | 'rhythm-doctor' | 'dancing-line'
  games?: string[]
  categories: Array<'ui' | 'gameplay' | 'utility' | 'visuals' | 'library'>
  authorId?: {
    _id: string
    username: string
    globalName?: string
    avatar?: string
    isVerifiedDeveloper: boolean
  }
  collaboratorIds?: Array<{
    _id: string
    username: string
    globalName?: string
    avatar?: string
  }>
  organization?: { _id: string; name: string; slug: string; logo?: string; memberIds: string[] } | null
  isApproved: boolean
  downloads: number
  versions: ModVersion[]
  latestVersion?: ModVersion | null
  isFeatured?: boolean
  logo?: string
}

const { t, locale } = useI18n()

// SEO Metadata
useSeoMeta({
  title: () => `modlist.org - ${t('subtitle')}`,
  ogTitle: () => `modlist.org - ${t('subtitle')}`,
  description: () => t('seo.description'),
  ogDescription: () => t('seo.description'),
  ogImage: '/favicon.svg',
  twitterCard: 'summary'
})

const creditNames = (mod: ModItem) => [
  ...(mod.organization ? [mod.organization.name] : []),
  ...creditedPeople(mod).map((p) => p.globalName || p.username)
]

const getAuthorsText = (mod: ModItem) => {
  const names = creditNames(mod)
  if (names.length === 0) return 'Unknown'
  return names.length > 3 ? `${names.slice(0, 3).join(', ')} +${names.length - 3}` : names.join(', ')
}

const getFullAuthorsText = (mod: ModItem) => creditNames(mod).join(', ') || 'Unknown'

const getFallbackGradientStyle = (name: string) => {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }

  const h1 = Math.abs(hash) % 360
  return {
    backgroundColor: `oklch(42% 0.1 ${h1})`
  }
}

const GAMES = GAME_IDS
const GAME_SEARCH_THRESHOLD = 6
const gameFilterQuery = ref('')
// Selected games stay visible while searching
const visibleGameOptions = computed(() => {
  const q = gameFilterQuery.value.trim().toLowerCase()
  if (!q) return GAMES
  return GAMES.filter((g) => activeGames.value.includes(g) || getGameLabelOnly(g).toLowerCase().includes(q))
})
const CATEGORY_FILTERS = ['all', 'ui', 'gameplay', 'utility', 'visuals', 'library'] as const

const filtersOpen = ref(false)

const onAvatarError = (e: Event) => {
  (e.target as HTMLImageElement).src = '/images/default_avatar.png'
}

const numberFormatter = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const formatNumber = (n: number) => numberFormatter.format(n || 0)

const homeModsCache = useHomeModsCache()
const modTransitionStyle = useModTransitionStyle()
const cachedHome = import.meta.client ? homeModsCache.value : null

interface ModsListResponse {
  mods: ModItem[]
  pagination?: { total: number; page: number; limit: number; totalPages: number }
}

const DEFAULT_MODS_URL = '/api/mods?page=1&limit=12&sortBy=downloads_desc'
const initialModsResponse = cachedHome
  ? null
  : (await useCachedApiFetch<ModsListResponse>(DEFAULT_MODS_URL)).data.value

const activeGames = ref<string[]>(cachedHome ? [...cachedHome.activeGames] : [])

const isAllGamesActive = computed(() => {
  return activeGames.value.length === 0
})

const selectAllGames = () => {
  activeGames.value = []
}

const isGameActive = (game: string) => {
  return activeGames.value.includes(game)
}

const toggleGame = (game: string) => {
  const isAllActive = activeGames.value.length === 0
  if (isAllActive) {
    activeGames.value = [game]
  } else {
    const index = activeGames.value.indexOf(game)
    if (index > -1) {
      activeGames.value.splice(index, 1)
    } else {
      activeGames.value.push(game)
    }
  }
}

const activeCategories = ref<string[]>(cachedHome ? [...cachedHome.activeCategories] : [])
const searchQuery = ref(cachedHome ? cachedHome.searchQuery : '')
const sortBy = ref(cachedHome ? cachedHome.sortBy : 'downloads_desc')
const mods = ref<ModItem[]>(
  cachedHome
    ? (cachedHome.mods as ModItem[])
    : (initialModsResponse?.mods ?? [])
)
const loadingMods = ref(!cachedHome && !initialModsResponse)
const animateRows = ref(false)

// Pagination states
const currentPage = ref(cachedHome ? cachedHome.currentPage : (initialModsResponse?.pagination?.page ?? 1))
const totalPages = ref(cachedHome ? cachedHome.totalPages : (initialModsResponse?.pagination?.totalPages ?? 1))
const totalMods = ref(cachedHome ? cachedHome.totalMods : (initialModsResponse?.pagination?.total ?? mods.value.length))

const saveHomeCache = () => {
  if (!import.meta.client) return
  homeModsCache.value = {
    mods: mods.value,
    currentPage: currentPage.value,
    totalPages: totalPages.value,
    totalMods: totalMods.value,
    activeGames: [...activeGames.value],
    activeCategories: [...activeCategories.value],
    searchQuery: searchQuery.value,
    sortBy: sortBy.value
  }
}

const fetchMods = async (silent = false) => {
  if (!silent) {
    animateRows.value = false
    loadingMods.value = true
  }
  try {
    const params: Record<string, string> = {
      page: String(currentPage.value),
      limit: '12',
      sortBy: sortBy.value
    }
    if (activeGames.value.length > 0) {
      params.game = activeGames.value.join(',')
    }
    if (activeCategories.value.length > 0) {
      params.categories = activeCategories.value.join(',')
    }
    if (searchQuery.value.trim().length > 0) {
      params.search = searchQuery.value
    }

    const response = await $fetch<{ mods: ModItem[]; pagination?: { total: number; page: number; limit: number; totalPages: number } }>('/api/mods', { params })
    mods.value = response.mods || []
    if (response.pagination) {
      totalMods.value = response.pagination.total
      totalPages.value = response.pagination.totalPages
      currentPage.value = response.pagination.page
    } else {
      totalMods.value = mods.value.length
      totalPages.value = 1
    }
    if (!silent) animateRows.value = true
    saveHomeCache()
  } catch (error) {
    console.error('Failed to load mods:', error)
  } finally {
    loadingMods.value = false
  }
}

const changePage = (page: number) => {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  fetchMods()
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const visiblePages = computed(() => {
  const range = []
  const maxVisible = 5
  let start = Math.max(1, currentPage.value - Math.floor(maxVisible / 2))
  const end = Math.min(totalPages.value, start + maxVisible - 1)

  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1)
  }

  for (let i = start; i <= end; i++) {
    range.push(i)
  }
  return range
})

// Simple debounce for search input
let debounceTimeout: ReturnType<typeof setTimeout> | undefined = undefined
const debouncedFetch = () => {
  clearTimeout(debounceTimeout)
  debounceTimeout = setTimeout(() => {
    currentPage.value = 1
    fetchMods()
  }, 300)
}

const isCategoryActive = (cat: string) => {
  if (cat === 'all') return activeCategories.value.length === 0
  return activeCategories.value.includes(cat)
}

const hasActiveFilters = computed(() => activeGames.value.length > 0 || activeCategories.value.length > 0)
const activeFilterCount = computed(() => activeGames.value.length + activeCategories.value.length)

const clearFilters = () => {
  activeGames.value = []
  activeCategories.value = []
}

const selectCategory = (cat: string) => {
  if (cat === 'all') {
    activeCategories.value = []
  } else {
    const index = activeCategories.value.indexOf(cat)
    if (index > -1) {
      activeCategories.value.splice(index, 1)
    } else {
      activeCategories.value.push(cat)
    }
  }
}

watch([activeGames, activeCategories], () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('selected_games', JSON.stringify(activeGames.value))
  }
  currentPage.value = 1
  fetchMods()
}, { deep: true })

watch(sortBy, () => {
  currentPage.value = 1
  fetchMods()
})

const getSortLabel = (val: string) => {
  if (val === 'updated') return t('sort.updated')
  if (val === 'created') return t('sort.created')
  if (val === 'downloads_desc') return t('sort.downloads_desc')
  if (val === 'downloads_asc') return t('sort.downloads_asc')
  if (val === 'name_asc') return t('sort.name_asc')
  if (val === 'name_desc') return t('sort.name_desc')
  return val
}

const modGames = (mod: { game: string; games?: string[] }) => mod.games?.length ? mod.games : [mod.game]

const getGameLabelOnly = (game: string) => t(gameLabelKey(game))

const getCategoryLabelOnly = (val: string) => {
  if (val === 'all') return t('categories.all')
  if (val === 'ui') return t('categories.ui')
  if (val === 'gameplay') return t('categories.gameplay')
  if (val === 'utility') return t('categories.utility')
  if (val === 'visuals') return t('categories.visuals')
  if (val === 'library') return t('categories.library')
  return val
}

const formatCategories = (categories: string[]) => {
  const shown = categories.slice(0, 3).map(getCategoryLabelOnly)
  const extra = categories.length - shown.length
  return extra > 0 ? `${shown.join(', ')} +${extra}` : shown.join(', ')
}

onMounted(() => {
  let hasChanges = false
  if (typeof window !== 'undefined') {
    const savedGames = localStorage.getItem('selected_games')
    if (savedGames) {
      try {
        const parsed = JSON.parse(savedGames)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const filtered = parsed.filter((g: string) => GAMES.includes(g))
          if (JSON.stringify(filtered) !== JSON.stringify(activeGames.value)) {
            activeGames.value = filtered
            hasChanges = true
          }
        }
      } catch (e) {
        console.error('Failed to parse selected games:', e)
      }
    }
  }

  if (initialModsResponse && !cachedHome) {
    saveHomeCache()
  }

  if (!hasChanges) {
    if (cachedHome) {
      fetchMods(true)
    } else if (!initialModsResponse) {
      fetchMods()
    }
  }
})
</script>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

/* Directory masthead: opens straight into search and live catalogue */
.index-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 420px);
  align-items: end;
  gap: var(--space-md) var(--space-xl);
  padding-bottom: var(--space-lg);
  border-bottom: var(--rule-hair) solid var(--border);
}

.index-head-copy {
  min-width: 0;
}

.index-head-controls {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-xs);
  min-width: 0;
}

.index-search {
  position: relative;
  width: 100%;
}

.index-search input {
  width: 100%;
  height: 44px;
  padding: 0 var(--space-md) 0 42px;
  font-size: var(--text-body);
}

.index-search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  width: 18px;
  height: 18px;
  transform: translateY(-50%);
  color: var(--text-tertiary);
  pointer-events: none;
}

.index-app-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--accent);
  text-decoration: none;
  border-radius: var(--radius-xs);
  transition: color var(--dur-fast) var(--ease-out);
}

.index-app-link svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.index-app-link:hover {
  color: var(--accent-hover);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

/* Two-column directory layout */
.browse {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  gap: var(--gap-columns);
  align-items: start;
}

/* Filter rail */
.filters {
  position: sticky;
  top: calc(var(--header-height) + var(--space-lg));
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  min-width: 0;
}

.filter-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3xs);
}

.filter-section-ruled {
  padding-top: var(--space-lg);
  border-top: var(--rule-hair) solid var(--border);
}

.filter-title {
  margin: 0 0 var(--space-xs);
  padding: 0 var(--space-xs);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-tertiary);
}

.filter-search {
  margin: var(--space-2xs) 0;
}

.filter-search input {
  width: 100%;
  height: 36px;
  padding: 0 var(--space-sm);
  font-size: var(--text-sm);
}

.filter-scroll {
  display: flex;
  flex-direction: column;
  gap: var(--space-3xs);
  max-height: 320px;
  overflow-y: auto;
}

/* Flush radio-toggle rows inside sidebar rail */
.filters :deep(.ui-toggle) {
  width: 100%;
  min-height: 36px;
  padding: 0 var(--space-xs);
  background-color: transparent;
  border-color: transparent;
}

.filters :deep(.ui-toggle:hover:not(.is-disabled)) {
  background-color: var(--surface-hover);
  border-color: transparent;
}

.filters :deep(.ui-toggle.is-active) {
  background-color: var(--surface);
  border-color: transparent;
}

.filter-clear-btn {
  align-self: flex-start;
}

/* Results stream */
.results {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
}

.results-toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
}

.results-count {
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.sort-box {
  margin-left: auto;
  width: 210px;
  flex-shrink: 0;
}

.filters-toggle {
  display: none;
}

.filters-toggle.has-filters {
  border-color: var(--accent-border);
}

.filters-toggle-count {
  font-variant-numeric: tabular-nums;
  color: var(--accent);
}

/* Index rows: flat hairline rhythm, zero card cages */
.mod-row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-md) var(--space-lg);
  padding: var(--space-md) var(--space-sm);
  text-decoration: none;
  color: inherit;
}

.mod-row.featured {
  background-image: linear-gradient(90deg, color-mix(in oklab, var(--warning) 10%, transparent) 0%, transparent 28%);
}

.mod-row:focus-visible {
  outline-offset: -2px;
}

.mod-row-skeleton {
  pointer-events: none;
}

.skeleton-title {
  width: 36%;
  height: 20px;
}

.skeleton-line {
  width: 78%;
  height: 16px;
}

.skeleton-meta {
  width: 52%;
  height: 14px;
}

.skeleton-stat {
  width: 72px;
  height: 22px;
}

.mod-logo {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--surface-2);
  border: var(--rule-hair) solid var(--border);
}

.mod-logo img,
.mod-logo span {
  width: 100%;
  height: 100%;
}

.mod-logo img {
  object-fit: cover;
  display: block;
}

.mod-logo span {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--text-heading);
  font-weight: 800;
  color: var(--text);
}

.mod-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mod-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs);
  min-width: 0;
}

.mod-name {
  margin: 0;
  width: fit-content;
  max-width: 100%;
  font-size: var(--text-body);
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mod-summary {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-body);
  line-height: 1.5;
  max-width: 65ch;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.mod-foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px var(--space-xs);
  min-width: 0;
  font-size: var(--text-sm);
}

.mod-authors {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  color: var(--text-secondary);
}

.avatar-stack {
  display: flex;
  flex-shrink: 0;
}

.avatar-stack img {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--bg);
  margin-left: -7px;
}

.avatar-stack img:first-child {
  margin-left: 0;
}

.avatar-stack .org-avatar {
  margin-left: 0;
  border-radius: var(--radius-xs);
}

.mod-author-names {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.verified-mark {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: var(--success);
}

.mod-meta {
  gap: 6px;
  min-width: 0;
}

.mod-meta-games {
  font-weight: 600;
  color: var(--text-secondary);
}

.mod-meta-cats {
  color: var(--text-tertiary);
}

.mod-stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  min-width: 92px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.mod-downloads {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text);
  font-size: var(--text-heading);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.mod-downloads svg {
  width: 16px;
  height: 16px;
  color: var(--text-tertiary);
  flex-shrink: 0;
}

.mod-version {
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  font-weight: 500;
}

@media (max-width: 960px) {
  .index-head {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-md);
  }

  .index-head-controls {
    align-items: flex-start;
  }

  .browse {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-md);
  }

  .filters {
    display: none;
    position: static;
    padding: var(--space-md);
    background: var(--surface);
    border: var(--rule-hair) solid var(--border);
    border-radius: var(--radius-lg);
  }

  .filters.open {
    display: flex;
  }

  .filters-toggle {
    display: inline-flex;
  }

  .sort-box {
    width: 184px;
  }
}

@media (max-width: 600px) {
  .mod-row {
    grid-template-columns: 52px minmax(0, 1fr);
    gap: var(--space-sm) var(--space-md);
    padding: var(--space-md) var(--space-xs);
    align-items: start;
  }

  .mod-logo {
    width: 52px;
    height: 52px;
  }

  .mod-stats {
    grid-column: 2;
    flex-direction: row;
    align-items: baseline;
    gap: var(--space-sm);
    min-width: 0;
    text-align: left;
  }

  .mod-downloads {
    font-size: var(--text-body);
  }

  .results-count {
    display: none;
  }

  .sort-box {
    width: auto;
    min-width: 156px;
    max-width: 60%;
  }
}

/* M3 Expressive Skeleton -> Content Fade-Through + staggered row settle */
.mods-fade-leave-active {
  transition: opacity var(--dur-fast) var(--ease-effects-fast);
}

.mods-fade-leave-to {
  opacity: 0;
}

.mods-fade-enter-active {
  transition: opacity var(--dur-base) var(--ease-effects);
}

.mods-fade-enter-from {
  opacity: 0;
}

.mods-list.is-entering .mod-row {
  animation:
    mod-row-fade var(--dur-base) var(--ease-effects) calc(var(--row-idx, 0) * 22ms) both,
    mod-row-rise var(--dur-spatial) var(--ease-spatial) calc(var(--row-idx, 0) * 22ms) both;
}

@keyframes mod-row-fade {
  from { opacity: 0; }
}

@keyframes mod-row-rise {
  from { transform: translateY(10px); }
}

@media (prefers-reduced-motion: reduce) {
  .mods-list.is-entering .mod-row {
    animation: none;
  }
}
</style>
