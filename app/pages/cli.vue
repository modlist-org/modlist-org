<template>
  <!-- The CLI speaks English only, and so does its page -->
  <div class="cli" lang="en">
    <header class="page-header">
      <div>
        <h1 class="page-title">modlist CLI</h1>
        <p class="page-subtitle">Find, download and script mods from your terminal.</p>
      </div>
      <a href="https://github.com/modlist-org/modlist-org-cli" target="_blank" rel="noopener" class="btn btn-secondary">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5m8-10 5 5-5 5" /></svg>
        Source code
      </a>
    </header>

    <section class="install card" aria-labelledby="install-title">
      <div class="install-head">
        <h2 id="install-title">Install</h2>
        <div class="install-systems" role="group" aria-label="Operating system">
          <button
            v-for="system in SYSTEMS"
            :key="system.id"
            type="button"
            class="chip"
            :class="{ active: system.id === current.id }"
            :aria-pressed="system.id === current.id"
            @click="selected = system.id"
          >
            {{ system.label }}
          </button>
        </div>
      </div>
      <div class="install-line">
        <pre class="install-command" tabindex="0"><code>{{ current.command }}</code></pre>
        <button type="button" class="btn btn-primary btn-lg install-copy" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
      </div>
      <p class="install-note" aria-live="polite">{{ copyFailed ? 'Copying was blocked. Select the command instead.' : current.note }}</p>
    </section>

    <section v-if="mods.length > 0" aria-label="Example output">
      <div class="terminal" tabindex="0">
        <p class="terminal-prompt"><span aria-hidden="true">$ </span>modlist mod list --limit {{ mods.length }}</p>
        <p class="terminal-muted">{{ mods.length }} of {{ total }} mods</p>
        <ul class="terminal-rows">
          <li v-for="mod in mods" :key="mod.slug" class="terminal-row">
            <div class="terminal-edges">
              <span><strong>{{ mod.name }}</strong><span v-if="mod.name.toLowerCase() !== mod.slug" class="terminal-muted">&nbsp; {{ mod.slug }}</span><span v-if="mod.isFeatured" class="terminal-featured">&nbsp; Featured</span></span>
              <strong>{{ mod.downloads.toLocaleString('en-US') }}</strong>
            </div>
            <div class="terminal-edges terminal-muted">
              <span>{{ authors(mod) }}</span>
              <span v-if="mod.latestVersion">{{ versionLabel(mod.latestVersion.version) }}</span>
            </div>
            <div>{{ mod.summary }}</div>
            <div><span class="terminal-accent">{{ games(mod) }}</span><span class="terminal-muted">{{ categories(mod) }}</span></div>
          </li>
        </ul>
      </div>
    </section>

    <section aria-labelledby="commands-title">
      <h2 id="commands-title" class="cli-title">Commands</h2>
      <dl class="commands">
        <div v-for="row in COMMANDS" :key="row.command" class="command">
          <dt><code>{{ row.command }}</code></dt>
          <dd>{{ row.about }}</dd>
        </div>
      </dl>
    </section>

    <section class="project" aria-labelledby="project-title">
      <div>
        <h2 id="project-title" class="cli-title">For mod creators</h2>
        <p class="project-text">Put a <code>.modlist.toml</code> beside your mod's source and every command run below it knows which mod you mean. <code>modlist version view</code> is enough.</p>
      </div>
      <pre class="project-file" tabindex="0"><code><span class="terminal-muted"># .modlist.toml</span>
mod = "overlayer"
branch = "main"</code></pre>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useFetch, useI18n, useSeoMeta } from '#imports'
import { creditedPeople } from '../utils/credits'
import { gameLabelKey } from '../utils/games'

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
    note: 'Installs to ~/.local/bin without root. Run it again to update.'
  },
  {
    id: 'windows',
    label: 'Windows',
    command: 'irm https://modlist.org/install.ps1 | iex',
    note: 'Run it in PowerShell. Installs for your account only and adds modlist to PATH. Run it again to update.'
  }
] as const

const COMMANDS = [
  { command: 'modlist search key viewer', about: 'Search mods by name, summary or slug' },
  { command: 'modlist mod view quartz', about: 'Show a mod' },
  { command: 'modlist version list quartz', about: 'List versions in every branch' },
  { command: 'modlist version view quartz@2.1.1', about: 'Read a changelog and see its files' },
  { command: 'modlist download quartz --loader melonloader', about: 'Download the file for your OS and loader' },
  { command: 'modlist org view modlist-org', about: 'Show an organization and its mods' },
  { command: 'modlist mod list --json slug,downloads', about: 'Print JSON for scripts' },
  { command: 'modlist api mods/quartz', about: 'Call the modlist.org API directly' }
]

const MAX_CATEGORIES = 3

const { t } = useI18n()

const { data } = await useFetch<{ mods: CliMod[]; pagination: { total: number } }>('/api/mods', { query: { limit: 3 } })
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
  title: 'modlist CLI - modlist.org',
  ogTitle: 'modlist CLI - modlist.org',
  description: 'Find, download and script mods from your terminal.',
  ogDescription: 'Find, download and script mods from your terminal.'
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

.cli-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 800;
  letter-spacing: -0.02em;
}

code,
pre,
.terminal {
  font-family: var(--font-outlier);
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

.install-systems {
  display: flex;
  gap: var(--space-xs);
}

.install-systems .chip.active {
  background: var(--accent-strong);
  color: var(--color-accent-ink);
}

.install-line {
  display: flex;
  gap: var(--space-xs);
}

.install-command {
  flex: 1;
  min-width: 0;
  height: 52px;
  margin: 0;
  padding: 0 var(--space-md);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  overflow-x: auto;
  border-radius: var(--radius-sm);
  background: var(--bg);
  font-size: var(--text-md);
  white-space: pre;
}

.install-copy {
  min-width: 104px;
}

.install-note {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
}

.terminal {
  padding: var(--space-lg);
  overflow-x: auto;
  border-radius: var(--radius-lg);
  background: var(--bg-elev);
  box-shadow: inset 0 0 0 var(--rule-hair) var(--border);
  font-size: var(--text-sm);
  line-height: 1.6;
}

.terminal p {
  margin: 0;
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
  margin: var(--space-xs) 0 0;
  padding: 0;
  list-style: none;
}

.terminal-row {
  padding: var(--space-xs) 0;
  border-top: var(--rule-hair) solid var(--border-strong);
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

.commands {
  margin: var(--space-md) 0 0;
}

.command {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-2xs) var(--space-lg);
  padding: var(--space-sm) 0;
  border-top: var(--rule-hair) solid var(--border);
}

.command:last-child {
  border-bottom: var(--rule-hair) solid var(--border);
}

.command dt {
  font-size: var(--text-sm);
  overflow-wrap: anywhere;
}

.command dd {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
}

.project {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--space-lg);
}

.project-text {
  margin: var(--space-xs) 0 0;
  color: var(--text-secondary);
  line-height: 1.6;
}

.project-text code {
  color: var(--text);
  font-size: var(--text-sm);
}

.project-file {
  margin: 0;
  padding: var(--space-md) var(--space-lg);
  overflow-x: auto;
  border-radius: var(--radius-lg);
  background: var(--surface);
  font-size: var(--text-sm);
  line-height: 1.7;
}

@media (max-width: 640px) {
  .install-line {
    flex-direction: column;
  }
  .install-command {
    flex: none;
    height: auto;
    min-height: 52px;
    padding: var(--space-sm) var(--space-md);
    font-size: var(--text-sm);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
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
