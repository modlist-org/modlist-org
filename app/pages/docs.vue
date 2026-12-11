<template>
  <div class="docs-page">
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ t('docs.title') }}</h1>
        <p class="page-subtitle">{{ t('docs.subtitle') }}</p>
      </div>
      <div class="docs-header-links">
        <NuxtLink to="/cli" class="btn btn-secondary btn-sm">CLI</NuxtLink>
        <NuxtLink to="/bots" class="btn btn-secondary btn-sm">{{ t('nav.bots') }}</NuxtLink>
      </div>
    </header>

    <div class="docs-layout">
      <aside class="docs-sidebar" :aria-label="t('docs.toc_label')">
        <nav ref="tocRef" class="docs-toc" :aria-label="t('docs.toc_label')">
          <p class="docs-toc-group">{{ t('docs.toc_guide') }}</p>
          <a href="#overview" class="docs-toc-link">{{ t('docs.overview_title') }}</a>
          <a href="#authentication" class="docs-toc-link">{{ t('docs.auth_title') }}</a>
          <a href="#enums" class="docs-toc-link">{{ t('docs.enums_title') }}</a>
          <a href="#schemas" class="docs-toc-link">{{ t('docs.schemas_title') }}</a>

          <p class="docs-toc-group">{{ t('docs.toc_endpoints') }}</p>
          <a
            v-for="section in API_SECTIONS"
            :key="section.id"
            :href="`#${section.id}`"
            class="docs-toc-link"
          >
            <span>{{ t(section.titleKey) }}</span>
            <span class="docs-toc-count num">{{ section.endpoints.length }}</span>
          </a>
        </nav>
      </aside>

      <div ref="contentRef" class="docs-content">
        <!-- Base URL & Conventions -->
        <section id="overview" tabindex="-1" class="docs-section">
          <h2>{{ t('docs.overview_title') }}</h2>
          <p class="docs-lead">{{ t('docs.overview_desc') }}</p>

          <div class="surface-panel base-url-panel">
            <div class="base-url-head">
              <span class="base-url-label">{{ t('docs.base_url') }}</span>
              <span class="meta-row">
                <span>JSON</span>
                <span class="meta-sep" aria-hidden="true">·</span>
                <span class="num">{{ totalEndpoints }} {{ t('docs.endpoints_unit') }}</span>
              </span>
            </div>
            <div class="copy-line">
              <pre class="code-inline" tabindex="0"><code>{{ siteOrigin }}/api</code></pre>
              <button type="button" class="btn btn-primary btn-sm copy-btn" @click="copyText('base-url', `${siteOrigin}/api`)">
                {{ copiedKey === 'base-url' ? t('cli.copied') : t('cli.copy') }}
              </button>
            </div>
          </div>

          <dl class="conventions rule-list">
            <div class="convention rule-row">
              <dt>{{ t('docs.conv_format_label') }}</dt>
              <dd>{{ t('docs.conv_format_desc') }}</dd>
            </div>
            <div class="convention rule-row">
              <dt>{{ t('docs.conv_ids_label') }}</dt>
              <dd><code>/^[0-9a-f]{24}$/</code> — {{ t('docs.conv_ids_desc') }}</dd>
            </div>
            <div class="convention rule-row">
              <dt>{{ t('docs.conv_errors_label') }}</dt>
              <dd>{{ t('docs.conv_errors_desc') }}</dd>
            </div>
          </dl>

          <pre class="code-block" tabindex="0"><code>{{ API_ERROR_EXAMPLE }}</code></pre>
        </section>

        <!-- Authentication & Bot Scopes -->
        <section id="authentication" tabindex="-1" class="docs-section">
          <h2>{{ t('docs.auth_title') }}</h2>
          <p class="docs-lead">{{ t('docs.auth_desc') }}</p>

          <dl class="conventions rule-list">
            <div class="convention rule-row">
              <dt>{{ t('docs.auth_cookie_label') }}</dt>
              <dd>{{ t('docs.auth_cookie_desc') }}</dd>
            </div>
            <div class="convention rule-row">
              <dt>{{ t('docs.auth_cli_label') }}</dt>
              <dd>{{ t('docs.auth_cli_desc') }}</dd>
            </div>
            <div class="convention rule-row">
              <dt>{{ t('docs.auth_bot_label') }}</dt>
              <dd>{{ t('docs.auth_bot_desc') }}</dd>
            </div>
          </dl>

          <div class="code-wrap">
            <div class="code-head">
              <span>{{ t('docs.auth_example_title') }}</span>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                @click="copyText('auth-example', authExample)"
              >
                {{ copiedKey === 'auth-example' ? t('cli.copied') : t('cli.copy') }}
              </button>
            </div>
            <pre class="code-block" tabindex="0"><code>{{ authExample }}</code></pre>
          </div>

          <h3>{{ t('docs.bot_scopes_title') }}</h3>
          <div
            tabindex="0"
            role="region"
            :aria-label="t('docs.bot_scopes_title')"
            class="docs-table-wrap"
          >
            <table
              class="docs-table"
              :style="{
                '--col-1': `'${t('docs.col_scope')}'`,
                '--col-2': `'${t('docs.col_description')}'`
              }"
            >
              <thead>
                <tr>
                  <th scope="col">{{ t('docs.col_scope') }}</th>
                  <th scope="col">{{ t('docs.col_description') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in API_BOT_SCOPES" :key="item.scope">
                  <th scope="row"><code>{{ item.scope }}</code></th>
                  <td>{{ item.description }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Enums & Validation Limits -->
        <section id="enums" tabindex="-1" class="docs-section">
          <h2>{{ t('docs.enums_title') }}</h2>
          <p class="docs-lead">{{ t('docs.enums_desc') }}</p>

          <div
            tabindex="0"
            role="region"
            :aria-label="t('docs.enums_title')"
            class="docs-table-wrap"
          >
            <table
              class="docs-table docs-table-3"
              :style="{
                '--col-1': `'${t('docs.col_name')}'`,
                '--col-2': `'${t('docs.col_values')}'`,
                '--col-3': `'${t('docs.col_notes')}'`
              }"
            >
              <thead>
                <tr>
                  <th scope="col">{{ t('docs.col_name') }}</th>
                  <th scope="col">{{ t('docs.col_values') }}</th>
                  <th scope="col">{{ t('docs.col_notes') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in API_ENUMS" :key="item.name">
                  <th scope="row">{{ item.name }}</th>
                  <td><code>{{ item.values }}</code></td>
                  <td>{{ item.notes }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Shared Models -->
        <section id="schemas" tabindex="-1" class="docs-section">
          <h2>{{ t('docs.schemas_title') }}</h2>
          <p class="docs-lead">{{ t('docs.schemas_desc') }}</p>

          <div class="rule-list">
            <details v-for="schema in API_SCHEMAS" :key="schema.id" class="endpoint-item rule-row">
              <summary class="endpoint-summary">
                <span class="schema-name">{{ schema.name }}</span>
                <span class="endpoint-desc">{{ schema.description }}</span>
              </summary>
              <div class="endpoint-body">
                <pre class="code-block" tabindex="0"><code>{{ schema.body }}</code></pre>
              </div>
            </details>
          </div>
        </section>

        <!-- Endpoint Reference Controls -->
        <div class="filter-bar">
          <input
            v-model="searchQuery"
            type="search"
            class="filter-search"
            :placeholder="t('docs.search_placeholder')"
            :aria-label="t('docs.search_placeholder')"
          >
          <div class="filter-actions">
            <div class="segmented" role="tablist" :aria-label="t('docs.filter_access')">
              <button
                v-for="tab in FILTER_TABS"
                :key="tab.id"
                type="button"
                role="tab"
                class="segmented-item"
                :class="{ active: accessFilter === tab.id }"
                :aria-selected="accessFilter === tab.id"
                @click="accessFilter = tab.id"
              >
                {{ t(tab.labelKey) }}
              </button>
            </div>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              :aria-expanded="allExpanded"
              @click="toggleAllEndpoints"
            >
              {{ allExpanded ? t('docs.collapse_all') : t('docs.expand_all') }}
            </button>
          </div>
        </div>

        <p v-if="filteredSections.length === 0" class="docs-empty">
          {{ t('docs.no_matches') }}
        </p>

        <!-- Endpoint Sections -->
        <section
          v-for="section in filteredSections"
          :id="section.id"
          :key="section.id"
          tabindex="-1"
          class="docs-section endpoint-section"
        >
          <div class="section-head">
            <div>
              <h2>{{ t(section.titleKey) }}</h2>
              <p class="docs-lead">{{ t(section.descriptionKey) }}</p>
            </div>
            <span class="section-count num">{{ section.endpoints.length }}</span>
          </div>

          <div class="rule-list">
            <details
              v-for="ep in section.endpoints"
              :id="ep.id"
              :key="ep.id"
              class="endpoint-item rule-row"
            >
              <summary class="endpoint-summary">
                <span class="method-pill" :class="`method-${ep.method.toLowerCase()}`">{{ ep.method }}</span>
                <code class="endpoint-path">{{ ep.path }}</code>
                <span class="endpoint-desc">{{ pickText(ep.summary) }}</span>
                <span class="endpoint-badges">
                  <span class="status-pill" :class="authPillClass(ep.auth)">{{ t(`docs.auth_level.${ep.auth}`) }}</span>
                  <span v-if="ep.botScope" class="status-pill status-neutral"><code>{{ ep.botScope }}</code></span>
                  <span v-else-if="ep.botBlocked" class="status-pill status-danger">{{ t('docs.no_bots') }}</span>
                </span>
              </summary>

              <div class="endpoint-body">
                <p v-if="ep.details" class="endpoint-note">{{ ep.details }}</p>

                <template v-if="ep.params && ep.params.length > 0">
                  <h3 class="sub-label">{{ t('docs.parameters') }}</h3>
                  <div
                    tabindex="0"
                    role="region"
                    :aria-label="`${ep.method} ${ep.path} ${t('docs.parameters')}`"
                    class="docs-table-wrap"
                  >
                    <table
                      class="docs-table docs-table-4"
                      :style="{
                        '--col-1': `'${t('docs.col_param')}'`,
                        '--col-2': `'${t('docs.col_in')}'`,
                        '--col-3': `'${t('docs.col_type')}'`,
                        '--col-4': `'${t('docs.col_description')}'`
                      }"
                    >
                      <thead>
                        <tr>
                          <th scope="col">{{ t('docs.col_param') }}</th>
                          <th scope="col">{{ t('docs.col_in') }}</th>
                          <th scope="col">{{ t('docs.col_type') }}</th>
                          <th scope="col">{{ t('docs.col_description') }}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="param in ep.params" :key="`${param.in}-${param.name}`">
                          <th scope="row">
                            <code>{{ param.name }}</code>
                            <span v-if="param.required" class="req-mark">{{ t('docs.required') }}</span>
                          </th>
                          <td><span class="in-badge">{{ param.in }}</span></td>
                          <td><code>{{ param.type }}</code></td>
                          <td>
                            {{ param.description }}
                            <span v-if="param.default" class="param-default">
                              ({{ t('docs.default_val') }}: <code>{{ param.default }}</code>)
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </template>

                <div class="endpoint-io">
                  <div class="io-block">
                    <div class="code-head">
                      <span>{{ t('docs.response') }} <code class="num">{{ ep.responseStatus }}</code></span>
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        @click="copyText(`res-${ep.id}`, ep.responseBody)"
                      >
                        {{ copiedKey === `res-${ep.id}` ? t('cli.copied') : t('cli.copy') }}
                      </button>
                    </div>
                    <pre class="code-block" tabindex="0"><code>{{ ep.responseBody }}</code></pre>
                  </div>

                  <div v-if="ep.example" class="io-block">
                    <div class="code-head">
                      <span>curl</span>
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        @click="copyText(`ex-${ep.id}`, formatExample(ep.example))"
                      >
                        {{ copiedKey === `ex-${ep.id}` ? t('cli.copied') : t('cli.copy') }}
                      </button>
                    </div>
                    <pre class="code-block" tabindex="0"><code>{{ formatExample(ep.example) }}</code></pre>
                  </div>
                </div>

                <div v-if="ep.errors && ep.errors.length > 0" class="error-list">
                  <span class="sub-label-inline">{{ t('docs.errors') }}:</span>
                  <span v-for="err in ep.errors" :key="err" class="error-item num">{{ err }}</span>
                </div>
              </div>
            </details>
          </div>
        </section>
      </div>
    </div>

    <p class="sr-only" aria-live="polite">{{ copyStatusMessage }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n, useRequestURL, useSeoMeta } from '#imports'
import {
  API_BOT_SCOPES,
  API_DEFAULT_ORIGIN,
  API_ENUMS,
  API_ERROR_EXAMPLE,
  API_SCHEMAS,
  API_SECTIONS,
  type ApiEndpoint,
  type AuthLevel,
  type LocalizedText
} from '../utils/api-docs'

type AccessFilter = 'all' | 'public' | 'auth' | 'bot' | 'admin'

const FILTER_TABS: Array<{ id: AccessFilter; labelKey: string }> = [
  { id: 'all', labelKey: 'docs.filter_all' },
  { id: 'public', labelKey: 'docs.filter_public' },
  { id: 'auth', labelKey: 'docs.filter_auth' },
  { id: 'bot', labelKey: 'docs.filter_bot' },
  { id: 'admin', labelKey: 'docs.filter_admin' }
]

const { t, locale } = useI18n()
const reqUrl = useRequestURL()

const siteOrigin = computed(() => {
  const origin = reqUrl?.origin
  return origin && origin !== 'null' ? origin : API_DEFAULT_ORIGIN
})

const authExample = computed(() => `# Check identity (CLI Bearer JWT or Bot token)
curl -H "Authorization: Bearer <token>" ${siteOrigin.value}/api/auth/me

# Publish a version with a bot token
curl -X POST ${siteOrigin.value}/api/mods/<slug>/versions \\
  -H "Authorization: Bearer mlbot_..." \\
  -H "Content-Type: application/json" \\
  -d '{"version":"1.2.0","files":[{"url":"https://example.com/mod.zip"}]}'`)

const totalEndpoints = computed(() =>
  API_SECTIONS.reduce((sum, s) => sum + s.endpoints.length, 0)
)

const searchQuery = ref('')
const accessFilter = ref<AccessFilter>('all')

const pickText = (text: LocalizedText) => {
  if (locale.value === 'ko-KR') return text.ko
  if (locale.value === 'zh-CN') return text.zh
  return text.en
}

const matchesFilter = (ep: ApiEndpoint): boolean => {
  switch (accessFilter.value) {
    case 'public':
      return ep.auth === 'public' || ep.auth === 'optional'
    case 'auth':
      return ep.auth === 'user' || ep.auth === 'manager' || ep.auth === 'owner'
    case 'bot':
      return Boolean(ep.botScope)
    case 'admin':
      return ep.auth === 'moderator' || ep.auth === 'admin'
    default:
      return true
  }
}

const matchesQuery = (ep: ApiEndpoint, q: string): boolean => {
  if (!q) return true
  const haystack = [
    ep.method,
    ep.path,
    ep.summary.en,
    ep.summary.ko,
    ep.summary.zh,
    ep.botScope ?? '',
    ...(ep.params ?? []).map((p) => `${p.name} ${p.description}`)
  ].join(' ').toLowerCase()
  return haystack.includes(q)
}

const filteredSections = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return API_SECTIONS
    .map((section) => ({
      ...section,
      endpoints: section.endpoints.filter((ep) => matchesFilter(ep) && matchesQuery(ep, q))
    }))
    .filter((section) => section.endpoints.length > 0)
})

const authPillClass = (auth: AuthLevel) => {
  switch (auth) {
    case 'public':
    case 'optional':
      return 'status-success'
    case 'user':
    case 'manager':
    case 'owner':
      return 'status-accent'
    case 'moderator':
      return 'status-warning'
    case 'admin':
      return 'status-danger'
  }
}

const formatExample = (template: string) => template.replaceAll('{{origin}}', siteOrigin.value)

const copiedKey = ref<string | null>(null)
const copyStatusMessage = ref('')
let copyTimer: ReturnType<typeof setTimeout> | undefined

const copyText = async (key: string, text: string) => {
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    copyStatusMessage.value = t('cli.copied')
    copyTimer = setTimeout(() => {
      copiedKey.value = null
      copyStatusMessage.value = ''
    }, 2000)
  } catch {
    copyStatusMessage.value = t('cli.copy_failed')
  }
}

const contentRef = ref<HTMLElement | null>(null)
const tocRef = ref<HTMLElement | null>(null)
const allExpanded = ref(false)

const getEndpointDetails = (): HTMLDetailsElement[] => {
  if (!contentRef.value) return []
  return Array.from(contentRef.value.querySelectorAll<HTMLDetailsElement>('.endpoint-section details.endpoint-item'))
}

const syncAllExpanded = () => {
  const items = getEndpointDetails()
  allExpanded.value = items.length > 0 && items.every((el) => el.open)
}

const toggleAllEndpoints = () => {
  const expand = !allExpanded.value
  for (const el of getEndpointDetails()) {
    el.open = expand
  }
  allExpanded.value = expand
}

const onToggleCapture = (event: Event) => {
  if ((event.target as Element | null)?.matches('.endpoint-section details.endpoint-item')) {
    syncAllExpanded()
  }
}

// Scrollspy: native scroll-target-group + :target-current when supported, IntersectionObserver fallback otherwise
let sectionObserver: IntersectionObserver | null = null
let removeScrollEnd: (() => void) | null = null

const setupScrollspy = () => {
  sectionObserver?.disconnect()
  sectionObserver = null
  removeScrollEnd?.()
  removeScrollEnd = null

  const toc = tocRef.value
  const content = contentRef.value
  if (!toc || !content || typeof window === 'undefined') return

  const links = Array.from(toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
  const sections = Array.from(content.querySelectorAll<HTMLElement>('section[id]'))
  if (links.length === 0 || sections.length === 0) return

  const supportsNative = typeof CSS !== 'undefined' && CSS.supports('scroll-target-group: auto')

  if (supportsNative) {
    const syncAriaCurrent = () => {
      const current = toc.querySelector<HTMLAnchorElement>('a:target-current')
      for (const link of links) {
        link.setAttribute('aria-current', link === current ? 'true' : 'false')
      }
    }
    syncAriaCurrent()
    document.addEventListener('scrollend', syncAriaCurrent, { passive: true })
    removeScrollEnd = () => document.removeEventListener('scrollend', syncAriaCurrent)
    return
  }

  const setActive = (id: string) => {
    for (const link of links) {
      const active = link.getAttribute('href') === `#${id}`
      link.classList.toggle('target-current', active)
      link.setAttribute('aria-current', active ? 'true' : 'false')
    }
  }

  const first = sections[0]
  if (first) setActive(first.id)
  sectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        setActive(entry.target.id)
      }
    }
  }, { rootMargin: '-20% 0px -70% 0px', threshold: 0 })

  for (const section of sections) {
    sectionObserver.observe(section)
  }
}

watch(filteredSections, () => {
  nextTick(() => {
    syncAllExpanded()
    setupScrollspy()
  })
})

onMounted(() => {
  document.addEventListener('toggle', onToggleCapture, { capture: true })
  setupScrollspy()

  // Open deep-linked endpoint if URL hash targets a <details id="...">
  const hash = window.location.hash.slice(1)
  if (hash) {
    const target = document.getElementById(hash)
    if (target instanceof HTMLDetailsElement) {
      target.open = true
      syncAllExpanded()
    }
  }
})

onBeforeUnmount(() => {
  clearTimeout(copyTimer)
  document.removeEventListener('toggle', onToggleCapture, { capture: true })
  sectionObserver?.disconnect()
  removeScrollEnd?.()
})

useSeoMeta({
  title: () => `${t('docs.title')} - modlist.org`,
  ogTitle: () => `${t('docs.title')} - modlist.org`,
  description: () => t('docs.subtitle'),
  ogDescription: () => t('docs.subtitle')
})
</script>

<style scoped>
.docs-page {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.docs-header-links {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

.docs-layout {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  gap: var(--space-xl);
  align-items: start;
}

.docs-sidebar {
  position: sticky;
  top: calc(var(--header-height) + var(--space-lg));
  max-height: calc(100dvh - var(--header-height) - var(--space-xl));
  overflow-y: auto;
  padding-right: var(--space-xs);
}

.docs-toc {
  display: flex;
  flex-direction: column;
  gap: 2px;
  scroll-target-group: auto;
}

.docs-toc-group {
  margin: var(--space-md) 0 var(--space-2xs);
  padding: 0 var(--space-xs);
  color: var(--text-tertiary);
  font-size: var(--text-compact);
  font-weight: 600;
}

.docs-toc-group:first-child {
  margin-top: 0;
}

.docs-toc-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
  padding: 6px var(--space-xs);
  border-left: 2px solid transparent;
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  color: var(--text-secondary);
  text-decoration: none;
  font-size: var(--text-sm);
  line-height: 1.35;
  transition: color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}

.docs-toc-link:hover {
  color: var(--text);
  background: var(--surface-hover);
}

.docs-toc-link:is(:target-current, .target-current) {
  color: var(--text);
  font-weight: 600;
  border-left-color: var(--accent);
  background: var(--accent-soft);
}

.docs-toc-count {
  color: var(--text-tertiary);
  font-size: var(--text-compact);
}

.docs-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xl);
}

.docs-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  scroll-margin-top: calc(var(--header-height) + var(--space-lg));
}

.docs-section h2 {
  margin: 0;
  font-size: var(--text-heading);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.docs-section h3 {
  margin: var(--space-xs) 0 0;
  font-size: var(--text-body);
  font-weight: 700;
}

.docs-lead {
  margin: 0;
  max-width: 65ch;
  color: var(--text-secondary);
  font-size: var(--text-body);
  line-height: 1.6;
}

.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
}

.section-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 24px;
  padding: 0 8px;
  border-radius: var(--radius-xs);
  background: var(--surface-2);
  border: var(--rule-hair) solid var(--border);
  color: var(--text-secondary);
  font-size: var(--text-compact);
  font-weight: 600;
}

code,
pre {
  font-family: var(--font-mono);
}

.base-url-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.base-url-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.base-url-label {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text);
}

.copy-line {
  display: flex;
  align-items: stretch;
  gap: var(--space-xs);
}

.code-inline {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0 var(--space-md);
  min-height: 40px;
  display: flex;
  align-items: center;
  overflow-x: auto;
  border-radius: var(--radius-sm);
  border: var(--rule-hair) solid var(--border-strong);
  background: var(--bg);
  color: var(--text);
  font-size: var(--text-sm);
}

.copy-btn {
  min-width: 88px;
  height: auto;
  flex-shrink: 0;
}

.conventions {
  margin: 0;
}

.convention {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: var(--space-xs) var(--space-lg);
  padding: var(--space-sm) 0;
  align-items: baseline;
}

.convention dt {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text);
}

.convention dd {
  margin: 0;
  max-width: 65ch;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.55;
}

.convention dd code,
.endpoint-note code,
.docs-table code {
  font-size: var(--text-compact);
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  background: var(--surface-2);
  border: var(--rule-hair) solid var(--border);
  color: var(--text);
}

.code-wrap,
.io-block {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: var(--radius-sm);
  border: var(--rule-hair) solid var(--border);
  background: var(--bg-elev);
  overflow: hidden;
}

.code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
  padding: var(--space-2xs) var(--space-sm) var(--space-2xs) var(--space-md);
  border-bottom: var(--rule-hair) solid var(--border);
  font-size: var(--text-compact);
  font-weight: 600;
  color: var(--text-secondary);
}

.code-head code {
  color: var(--text);
  margin-left: 4px;
}

.code-block {
  margin: 0;
  padding: var(--space-md);
  overflow-x: auto;
  background: var(--bg-elev);
  color: var(--text);
  font-size: var(--text-sm);
  line-height: 1.6;
}

.docs-section > .code-block {
  border-radius: var(--radius-sm);
  border: var(--rule-hair) solid var(--border);
}

/* Filter bar */
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
  padding: var(--space-md) 0;
  border-top: var(--rule-hair) solid var(--border);
  border-bottom: var(--rule-hair) solid var(--border);
}

.filter-search {
  flex: 1 1 240px;
  min-width: 0;
  height: 40px;
  padding: 0 var(--space-md);
  font-size: var(--text-sm);
}

.filter-actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

.docs-empty {
  margin: 0;
  padding: var(--space-xl) 0;
  color: var(--text-secondary);
  font-size: var(--text-body);
}

/* Native <details> accordion following Modern Web Guidance */
.endpoint-item {
  scroll-margin-top: calc(var(--header-height) + var(--space-lg));
}

.endpoint-summary {
  list-style: none;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-sm);
  padding: var(--space-sm) var(--space-xs);
  cursor: pointer;
  user-select: none;
  transition: background-color var(--dur-fast) var(--ease-out);
}

.endpoint-summary::-webkit-details-marker {
  display: none;
}

.endpoint-summary:hover {
  background: var(--surface-hover);
}

.endpoint-summary::before {
  content: '';
  inline-size: 14px;
  block-size: 14px;
  flex-shrink: 0;
  background-color: var(--text-tertiary);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 7.5 5 5 5-5'/%3E%3C/svg%3E") no-repeat center / contain;
  rotate: -90deg;
}

.endpoint-item[open] > .endpoint-summary::before {
  rotate: 0deg;
  background-color: var(--accent);
}

@media (prefers-reduced-motion: no-preference) {
  .endpoint-summary::before {
    transition: rotate var(--dur-spatial-fast) var(--ease-spatial-fast), background-color var(--dur-fast) var(--ease-effects-fast);
  }

  .endpoint-item::details-content {
    transition: block-size var(--dur-spatial) var(--ease-spatial), content-visibility var(--dur-spatial) allow-discrete, display var(--dur-spatial) allow-discrete;
  }
}

.endpoint-item::details-content {
  interpolate-size: allow-keywords;
  overflow: clip;
  contain: layout;
}

.endpoint-item:not([open])::details-content {
  block-size: 0;
}

.method-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 60px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: var(--rule-hair) solid transparent;
  font-family: var(--font-mono);
  font-size: var(--text-compact);
  font-weight: 700;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}

.method-get {
  background: var(--success-soft);
  border-color: var(--success-border);
  color: var(--success);
}

.method-post {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent);
}

.method-put {
  background: var(--warning-soft);
  border-color: var(--warning-border);
  color: var(--warning);
}

.method-delete {
  background: var(--danger-soft);
  border-color: var(--danger-border);
  color: var(--danger);
}

.endpoint-path,
.schema-name {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text);
  overflow-wrap: anywhere;
}

.endpoint-desc {
  flex: 1 1 220px;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.45;
}

.endpoint-badges {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-left: auto;
}

.endpoint-badges code {
  font-size: var(--text-compact);
}

.endpoint-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-sm) var(--space-xs) var(--space-lg) 26px;
}

.endpoint-note {
  margin: 0;
  max-width: 65ch;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.6;
}

.sub-label {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--text);
}

.endpoint-io {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: var(--space-md);
}

.error-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs);
  font-size: var(--text-compact);
}

.sub-label-inline {
  color: var(--text-tertiary);
  font-weight: 600;
}

.error-item {
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  background: var(--surface-2);
  border: var(--rule-hair) solid var(--border);
  color: var(--text-secondary);
}

/* Responsive Data Tables (container-query stacked layout on narrow containers) */
.docs-table-wrap {
  width: 100%;
  overflow: auto;
  border-top: var(--rule-hair) solid var(--border);
  container-type: inline-size;
}

.docs-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--text-sm);
  line-height: 1.5;
}

.docs-table thead {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
}

.docs-table th,
.docs-table td {
  padding: 10px var(--space-sm);
  text-align: left;
  vertical-align: top;
  border-bottom: var(--rule-hair) solid var(--border);
}

.docs-table thead th {
  background: var(--bg-elev);
  color: var(--text-tertiary);
  font-size: var(--text-compact);
  font-weight: 600;
  white-space: nowrap;
}

.docs-table tbody th {
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
}

.docs-table tbody td {
  color: var(--text-secondary);
}

.req-mark {
  display: inline-block;
  margin-left: 6px;
  color: var(--danger);
  font-size: var(--text-compact);
  font-weight: 600;
}

.in-badge {
  color: var(--text-tertiary);
  font-size: var(--text-compact);
  font-weight: 600;
}

.param-default {
  color: var(--text-tertiary);
  font-size: var(--text-compact);
}

@container (width < 560px) {
  .docs-table,
  .docs-table thead,
  .docs-table tbody,
  .docs-table tr,
  .docs-table th,
  .docs-table td {
    display: block;
  }

  .docs-table thead {
    display: none;
  }

  .docs-table tbody tr {
    padding: var(--space-xs) 0;
    border-bottom: var(--rule-hair) solid var(--border-strong);
  }

  .docs-table tbody th,
  .docs-table tbody td {
    padding: 4px 0;
    border-bottom: none;
    white-space: normal;
  }

  .docs-table tbody td:nth-child(2)::before {
    content: var(--col-2) ": ";
    color: var(--text-tertiary);
    font-size: var(--text-compact);
    font-weight: 600;
  }

  .docs-table-3 tbody td:nth-child(3)::before,
  .docs-table-4 tbody td:nth-child(3)::before {
    content: var(--col-3) ": ";
    color: var(--text-tertiary);
    font-size: var(--text-compact);
    font-weight: 600;
  }

  .docs-table-4 tbody td:nth-child(4)::before {
    content: var(--col-4) ": ";
    color: var(--text-tertiary);
    font-size: var(--text-compact);
    font-weight: 600;
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 960px) {
  .docs-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-lg);
  }

  .docs-sidebar {
    position: static;
    max-height: none;
    overflow-x: auto;
    padding-right: 0;
    padding-bottom: var(--space-xs);
    border-bottom: var(--rule-hair) solid var(--border);
  }

  .docs-toc {
    flex-direction: row;
    align-items: center;
    gap: 4px;
    width: max-content;
  }

  .docs-toc-group {
    display: none;
  }

  .docs-toc-link {
    border-left: none;
    border-bottom: 2px solid transparent;
    border-radius: var(--radius-xs) var(--radius-xs) 0 0;
    white-space: nowrap;
  }

  .docs-toc-link:is(:target-current, .target-current) {
    border-bottom-color: var(--accent);
  }
}

@media (max-width: 640px) {
  .copy-line {
    flex-direction: column;
  }

  .copy-btn {
    width: 100%;
    min-height: 40px;
  }

  .convention {
    grid-template-columns: minmax(0, 1fr);
  }

  .endpoint-body {
    padding-left: var(--space-xs);
  }

  .endpoint-badges {
    margin-left: 0;
  }
}

@media (forced-colors: active) {
  .method-pill,
  .section-count,
  .error-item,
  .code-wrap,
  .io-block {
    border: 1px solid CanvasText;
  }

  .docs-toc-link:is(:target-current, .target-current) {
    border-color: Highlight;
  }
}
</style>
