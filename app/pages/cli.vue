<template>
  <div class="cli">
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ t('cli.title') }}</h1>
        <p class="page-subtitle">{{ t('cli.subtitle') }}</p>
      </div>
      <div class="cli-links">
        <a href="https://crates.io/crates/modlist" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5M12 22V12" /></svg>
          crates.io
        </a>
        <a href="https://github.com/modlist-org/modlist-org-cli" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5m8-10 5 5-5 5" /></svg>
          {{ t('cli.source_code') }}
        </a>
      </div>
    </header>

    <section class="install surface-panel" aria-labelledby="install-title">
      <div class="install-head">
        <h2 id="install-title">{{ t('cli.install_title') }}</h2>
        <div class="segmented" role="tablist" :aria-label="t('cli.install_method')">
          <button
            v-for="system in SYSTEMS"
            :key="system.id"
            type="button"
            role="tab"
            class="segmented-item"
            :class="{ active: system.id === current.id }"
            :aria-selected="system.id === current.id"
            @click="selected = system.id"
          >
            {{ system.label }}
          </button>
        </div>
      </div>

      <div class="install-line">
        <pre class="install-command" tabindex="0"><code><span class="install-prompt" aria-hidden="true">$ </span>{{ current.command }}</code></pre>
        <button type="button" class="btn btn-primary install-copy" @click="copy">
          {{ copied ? t('cli.copied') : t('cli.copy') }}
        </button>
      </div>

      <p class="install-note" aria-live="polite">{{ copyFailed ? t('cli.copy_failed') : t(current.noteKey) }}</p>
    </section>

    <section v-if="mods.length > 0" class="cli-preview" :aria-label="t('cli.example_output')">
      <!-- The CLI itself speaks English only -->
      <div class="terminal" lang="en" tabindex="0">
        <div class="terminal-head">
          <p class="terminal-prompt"><span aria-hidden="true">$ </span>modlist mod list --limit {{ mods.length }}</p>
          <p class="terminal-muted num">
            {{ mods.length < total ? `1–${mods.length} of ${total.toLocaleString('en-US')} mods` : `${mods.length} mods` }}
          </p>
        </div>
        <ul class="terminal-rows">
          <li v-for="mod in mods" :key="mod.slug" class="terminal-row">
            <div class="terminal-edges">
              <span>
                <strong>{{ mod.name }}</strong>
                <span v-if="mod.name.toLowerCase() !== mod.slug" class="terminal-muted">&nbsp; {{ mod.slug }}</span>
                <span v-if="mod.isFeatured" class="terminal-featured">&nbsp; Featured</span>
              </span>
              <strong class="num">{{ mod.downloads.toLocaleString('en-US') }}</strong>
            </div>
            <div class="terminal-edges terminal-muted">
              <span>{{ authors(mod) }}</span>
              <span v-if="mod.latestVersion" class="num">{{ versionLabel(mod.latestVersion.version) }}</span>
            </div>
            <div class="terminal-summary">{{ mod.summary }}</div>
            <div>
              <span class="terminal-accent">{{ games(mod) }}</span>
              <span class="terminal-muted">{{ categories(mod) }}</span>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <section class="cli-section" aria-labelledby="commands-title">
      <h2 id="commands-title">{{ t('cli.commands_title') }}</h2>
      <dl class="commands rule-list">
        <div v-for="row in COMMANDS" :key="row.command" class="command rule-row">
          <dt><code>{{ row.command }}</code></dt>
          <dd>{{ t(row.aboutKey) }}</dd>
        </div>
      </dl>
    </section>

    <section class="project" aria-labelledby="project-title">
      <div class="project-copy">
        <h2 id="project-title">{{ t('cli.project_title') }}</h2>
        <p class="project-text prose">
          <template v-for="(part, i) in projectParts" :key="i">
            <code v-if="i % 2 === 1">{{ part }}</code>
            <template v-else>{{ part }}</template>
          </template>
        </p>
      </div>
      <pre class="project-file" tabindex="0"><code><span class="terminal-muted"># .modlist.toml</span>
mod = "overlayer"
branch = "main"</code></pre>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n, useSeoMeta } from '#imports'
import { creditedPeople } from '../utils/credits'
import { gameLabelKey } from '../utils/games'
import { useCachedApiFetch } from '../composables/useRoutePrefetch'

interface Person {
  _id: string
  username: string
  globalName?: string
}

interface CliMod {
  name: string
  slug: string
  summary: string
  games?: string[]
  game: string
  categories: string[]
  downloads: number
  isFeatured: boolean
  authorId?: Person | null
  collaboratorIds?: Person[]
  organization?: { name: string; memberIds?: string[] } | null
  latestVersion?: { version: string } | null
}

const SYSTEMS = [
  {
    id: 'unix',
    label: 'Linux / macOS',
    command: 'sh -c "$(curl -sS https://modlist.org/install.sh)"',
    noteKey: 'cli.note_unix'
  },
  {
    id: 'windows',
    label: 'Windows',
    command: 'irm https://modlist.org/install.ps1 | iex',
    noteKey: 'cli.note_windows'
  },
  {
    id: 'cargo',
    label: 'Cargo',
    command: 'cargo install modlist',
    noteKey: 'cli.note_cargo'
  }
] as const

const COMMANDS = [
  { command: 'modlist search key viewer', aboutKey: 'cli.cmd_search' },
  { command: 'modlist mod list --page 2', aboutKey: 'cli.cmd_list_page' },
  { command: 'modlist mod view quartz', aboutKey: 'cli.cmd_mod_view' },
  { command: 'modlist version list quartz', aboutKey: 'cli.cmd_version_list' },
  { command: 'modlist version view quartz@2.1.1', aboutKey: 'cli.cmd_version_view' },
  { command: 'modlist download quartz --loader melonloader', aboutKey: 'cli.cmd_download' },
  { command: 'modlist org view modlist-org', aboutKey: 'cli.cmd_org_view' },
  { command: 'modlist auth login', aboutKey: 'cli.cmd_auth_login' },
  { command: 'modlist version create @2.2.0 --file https://…', aboutKey: 'cli.cmd_version_create' },
  { command: 'modlist mod list --json slug,downloads', aboutKey: 'cli.cmd_json' },
  { command: 'modlist api mods/quartz', aboutKey: 'cli.cmd_api' },
  { command: 'modlist update', aboutKey: 'cli.cmd_update' }
] as const

const MAX_CATEGORIES = 3

const { t } = useI18n()

const { data } = await useCachedApiFetch<{ mods: CliMod[]; pagination: { total: number } }>('/api/mods?limit=3')
const mods = computed(() => data.value?.mods ?? [])
const total = computed(() => data.value?.pagination.total ?? 0)

const english = (key: string) => t(key, {}, { locale: 'en-US' })
const versionLabel = (version: string) => /^v/i.test(version) ? version : `v${version}`
const authors = (mod: CliMod) => [
  ...(mod.organization ? [mod.organization.name] : []),
  ...creditedPeople(mod).map((p) => p.globalName || p.username)
].join(', ')
const games = (mod: CliMod) => (mod.games?.length ? mod.games : [mod.game]).map((g) => english(gameLabelKey(g))).join(' · ')
const categories = (mod: CliMod) => {
  const shown = mod.categories.slice(0, MAX_CATEGORIES).map((c) => english(`categories.${c}`))
  if (mod.categories.length > MAX_CATEGORIES) shown.push(`+${mod.categories.length - MAX_CATEGORIES}`)
  return shown.map((c) => ` · ${c}`).join('')
}

const projectParts = computed(() =>
  t('cli.project_text', {
    file: '\0.modlist.toml\0',
    view: '\0modlist version view\0',
    create: '\0modlist version create @2.2.0\0'
  }).split('\0')
)

const selected = ref<typeof SYSTEMS[number]['id']>('unix')
const current = computed(() => SYSTEMS.find((s) => s.id === selected.value) ?? SYSTEMS[0])

const copied = ref(false)
const copyFailed = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

const copy = async () => {
  clearTimeout(copiedTimer)
  try {
    await navigator.clipboard.writeText(current.value.command)
    copied.value = true
    copyFailed.value = false
    copiedTimer = setTimeout(() => { copied.value = false }, 2000)
  } catch {
    copyFailed.value = true
  }
}

onMounted(() => {
  if (/windows/i.test(navigator.userAgent)) selected.value = 'windows'
})

onBeforeUnmount(() => clearTimeout(copiedTimer))

useSeoMeta({
  title: () => `${t('cli.title')} - modlist.org`,
  ogTitle: () => `${t('cli.title')} - modlist.org`,
  description: () => t('cli.subtitle'),
  ogDescription: () => t('cli.subtitle')
})
</script>

<style scoped>
.cli {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.cli-links {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

code,
pre,
.terminal {
  font-family: var(--font-mono);
}

.install {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.install-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm) var(--space-md);
  flex-wrap: wrap;
}

.install-line {
  display: flex;
  align-items: stretch;
  gap: var(--space-xs);
}

.install-command {
  flex: 1;
  min-width: 0;
  min-height: 48px;
  margin: 0;
  padding: 0 var(--space-md);
  display: flex;
  align-items: center;
  overflow-x: auto;
  border-radius: var(--radius-sm);
  border: var(--rule-hair) solid var(--border-strong);
  background: var(--bg);
  color: var(--text);
  font-size: var(--text-sm);
  white-space: pre;
}

.install-prompt {
  color: var(--accent);
  user-select: none;
}

.install-copy {
  height: auto;
  min-height: 48px;
  min-width: 108px;
  flex-shrink: 0;
}

.install-note {
  margin: 0;
  max-width: 65ch;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.55;
}

.terminal {
  padding: var(--space-lg);
  overflow-x: auto;
  border-radius: var(--radius-lg);
  background: var(--bg-elev);
  border: var(--rule-hair) solid var(--border-strong);
  font-size: var(--text-sm);
  line-height: 1.65;
}

.terminal p {
  margin: 0;
}

.terminal-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-3xs);
  padding-bottom: var(--space-sm);
}

.terminal-prompt span,
.terminal-accent {
  color: var(--accent);
}

.terminal-muted {
  color: var(--text-tertiary);
}

.terminal-featured {
  color: var(--warning);
}

.terminal-rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.terminal-row {
  padding: var(--space-sm) 0;
  border-top: var(--rule-hair) solid var(--border);
  overflow-wrap: anywhere;
}

.terminal-row:last-child {
  padding-bottom: 0;
}

.terminal-edges {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
}

.terminal-summary {
  color: var(--text-secondary);
}

.cli-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.commands {
  margin: 0;
}

.command {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: var(--space-2xs) var(--space-lg);
  padding: var(--space-sm) var(--space-2xs);
  align-items: baseline;
}

.command dt {
  color: var(--text);
  font-size: var(--text-sm);
  overflow-wrap: anywhere;
}

.command dd {
  margin: 0;
  max-width: 65ch;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.55;
}

.project {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  align-items: start;
  gap: var(--space-lg);
  padding-top: var(--space-xl);
  border-top: var(--rule-hair) solid var(--border);
}

.project-copy {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.project-text {
  margin: 0;
  color: var(--text-secondary);
}

.project-text code {
  color: var(--text);
  font-size: var(--text-sm);
  background: var(--surface-2);
  border: var(--rule-hair) solid var(--border);
  border-radius: var(--radius-xs);
  padding: 1px 6px;
}

.project-file {
  margin: 0;
  padding: var(--space-md) var(--space-lg);
  overflow-x: auto;
  border-radius: var(--radius-lg);
  border: var(--rule-hair) solid var(--border);
  background: var(--bg-elev);
  color: var(--text);
  font-size: var(--text-sm);
  line-height: 1.75;
}

@media (max-width: 640px) {
  .install-line {
    flex-direction: column;
  }

  .install-command {
    padding: var(--space-sm) var(--space-md);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .install-copy {
    width: 100%;
  }

  .terminal {
    padding: var(--space-md);
  }

  .command,
  .project {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
