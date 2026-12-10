<template>
  <div class="bots-page">
    <div v-if="authLoading" class="loading-state">
      <div class="spinner" />
      <p>{{ t('loading') }}</p>
    </div>

    <template v-else-if="user && user.isAdmin && !user.isBot">
      <header class="page-header">
        <div>
          <h1 class="page-title">{{ t('bots.title') }}</h1>
          <p class="page-subtitle">{{ t('bots.subtitle') }}</p>
        </div>
      </header>

      <!-- One-time issued token banner -->
      <section v-if="issuedToken" class="card token-callout" role="status">
        <div class="token-callout-head">
          <div>
            <h2>{{ t('bots.token_issued_title', { name: issuedToken.botName }) }}</h2>
            <p class="token-callout-warn">{{ t('bots.token_once_warning') }}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" @click="issuedToken = null">{{ t('bots.dismiss') }}</button>
        </div>
        <div class="token-row">
          <pre class="code-line" tabindex="0"><code>{{ issuedToken.token }}</code></pre>
          <button type="button" class="btn btn-primary btn-sm" @click="copyText(issuedToken.token, 'token')">
            {{ copiedKey === 'token' ? t('cli.copied') : t('cli.copy') }}
          </button>
        </div>
        <div class="token-row">
          <pre class="code-line code-muted" tabindex="0"><code>curl -H "Authorization: Bearer {{ issuedToken.token }}" {{ siteOrigin }}/api/auth/me</code></pre>
          <button type="button" class="btn btn-secondary btn-sm" @click="copyCurl">
            {{ copiedKey === 'curl' ? t('cli.copied') : t('cli.copy') }}
          </button>
        </div>
      </section>

      <div class="bots-layout">
        <div class="bots-main">
          <!-- Owner -> Child bots tree -->
          <section class="section">
            <div class="section-head">
              <h2 class="section-title">{{ t('bots.my_bots') }} <span class="count">{{ myBots.length }}</span></h2>
            </div>

            <!-- Parent identity + inherited permissions strip -->
            <div class="owner-strip">
              <img :src="user.avatar || '/images/default_avatar.png'" alt="" class="owner-avatar" @error="onAvatarError">
              <div class="owner-meta">
                <div class="owner-line">
                  <strong>{{ user.globalName || user.username }}</strong>
                  <span class="handle">@{{ user.username }}</span>
                  <span class="badge badge-admin">{{ t('profile.role_admin') }}</span>
                </div>
                <p class="owner-inherits">{{ t('bots.inheritance_summary') }}</p>
              </div>
            </div>

            <div v-if="loadingBots" class="loading-inline">
              <div class="spinner" />
            </div>

            <div v-else-if="myBots.length > 0" class="bot-list">
              <article v-for="bot in myBots" :key="bot._id" class="bot-row">
                <div class="bot-row-top">
                  <div class="bot-identity">
                    <img :src="bot.avatar || '/images/default_avatar.png'" alt="" class="bot-avatar" @error="onAvatarError">
                    <div class="bot-names">
                      <div class="bot-name-line">
                        <span class="bot-display">{{ bot.globalName || bot.username }}</span>
                        <BotMark :owner="bot.owner" />
                        <VerifiedMark v-if="bot.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
                      </div>
                      <span class="bot-sub">@{{ bot.username }} · <span class="mono">{{ bot.discordId }}</span></span>
                      <span class="bot-parent-line">
                        {{ t('bot.automated_by', { owner: bot.owner?.globalName || `@${bot.owner?.username}` }) }}
                        ·
                        <span :class="bot.hasToken ? 'status-active' : 'status-revoked'">
                          {{ bot.hasToken ? t('bots.token_active') : t('bots.token_revoked') }}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div class="bot-actions">
                    <button type="button" class="btn btn-secondary btn-sm" :disabled="busyId === bot._id" @click="toggleAccess(bot)">
                      {{ editingAccessId === bot._id ? t('bots.close_access') : t('bots.manage_access') }}
                    </button>
                    <button type="button" class="btn btn-secondary btn-sm" :disabled="busyId === bot._id" @click="updateToken(bot, 'rotate')">
                      {{ bot.hasToken ? t('bots.rotate_token') : t('bots.issue_token') }}
                    </button>
                    <button v-if="bot.hasToken" type="button" class="btn btn-ghost btn-sm" :disabled="busyId === bot._id" @click="updateToken(bot, 'revoke')">
                      {{ t('bots.revoke_token') }}
                    </button>
                    <button type="button" class="btn btn-secondary btn-sm" :disabled="busyId === bot._id" @click="toggleSync(bot._id)">
                      {{ t('bots.sync_discord') }}
                    </button>
                    <button type="button" class="btn btn-danger btn-sm" :disabled="busyId === bot._id" @click="deleteBot(bot)">
                      {{ t('bots.delete') }}
                    </button>
                  </div>
                </div>

                <!-- Active permission badges summary -->
                <div class="bot-scopes">
                  <template v-if="bot.permissions.length > 0">
                    <span v-for="perm in bot.permissions" :key="perm" class="scope-pill">{{ t(`bots.perm.${perm}.label`) }}</span>
                  </template>
                  <span v-else class="scope-empty">{{ t('bots.perm_none') }}</span>
                </div>

                <!-- Inline Access Management checkboxes -->
                <form v-if="editingAccessId === bot._id" class="access-panel" @submit.prevent="saveAccess(bot)">
                  <div class="access-grid">
                    <label v-for="perm in BOT_PERMISSIONS" :key="perm" class="perm-check">
                      <input
                        v-model="accessDraft"
                        type="checkbox"
                        :value="perm"
                      >
                      <span class="perm-check-text">
                        <strong>{{ t(`bots.perm.${perm}.label`) }} <code class="perm-code">{{ perm }}</code></strong>
                        <span>{{ t(`bots.perm.${perm}.desc`) }}</span>
                      </span>
                    </label>
                  </div>
                  <div class="access-actions">
                    <button type="submit" class="btn btn-primary btn-sm" :disabled="busyId === bot._id">{{ t('bots.save_access') }}</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="editingAccessId = null">{{ t('bots.cancel') }}</button>
                  </div>
                </form>

                <!-- Inline Discord re-sync form -->
                <form v-if="syncingBotId === bot._id" class="sync-form" @submit.prevent="syncBot(bot)">
                  <input
                    v-model="syncDiscordToken"
                    type="password"
                    autocomplete="off"
                    spellcheck="false"
                    :placeholder="t('bots.discord_token_placeholder')"
                    required
                  >
                  <button type="submit" class="btn btn-primary btn-sm" :disabled="busyId === bot._id">{{ t('bots.sync_submit') }}</button>
                  <button type="button" class="btn btn-ghost btn-sm" @click="syncingBotId = null">{{ t('bots.cancel') }}</button>
                </form>
              </article>
            </div>

            <div v-else class="empty-block">
              <p>{{ t('bots.empty_mine') }}</p>
            </div>
          </section>

          <!-- Other admins' bots (transparency for platform admins) -->
          <section v-if="otherBots.length > 0" class="section">
            <div class="section-head">
              <h2 class="section-title">{{ t('bots.other_bots') }} <span class="count">{{ otherBots.length }}</span></h2>
            </div>
            <div class="bot-list">
              <article v-for="bot in otherBots" :key="bot._id" class="bot-row">
                <div class="bot-row-top">
                  <div class="bot-identity">
                    <img :src="bot.avatar || '/images/default_avatar.png'" alt="" class="bot-avatar" @error="onAvatarError">
                    <div class="bot-names">
                      <div class="bot-name-line">
                        <span class="bot-display">{{ bot.globalName || bot.username }}</span>
                        <BotMark :owner="bot.owner" />
                      </div>
                      <span class="bot-sub">@{{ bot.username }} · <span class="mono">{{ bot.discordId }}</span></span>
                      <span class="bot-parent-line">
                        {{ t('bot.automated_by', { owner: bot.owner?.globalName || `@${bot.owner?.username || 'unknown'}` }) }}
                        ·
                        <span :class="bot.ownerActive && bot.hasToken ? 'status-active' : 'status-revoked'">
                          {{ !bot.ownerActive ? t('bots.owner_inactive') : (bot.hasToken ? t('bots.token_active') : t('bots.token_revoked')) }}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div v-if="!bot.ownerActive" class="bot-actions">
                    <button type="button" class="btn btn-danger btn-sm" :disabled="busyId === bot._id" @click="deleteBot(bot)">
                      {{ t('bots.delete') }}
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </section>

          <!-- Authentication & inheritance docs -->
          <section class="section auth-guide">
            <h2 class="section-title">{{ t('bots.auth_title') }}</h2>
            <p class="guide-lead">{{ t('bots.auth_desc') }}</p>
            <pre class="guide-code" tabindex="0"><code># Check bot identity &amp; inherited owner
curl -H "Authorization: Bearer mlbot_..." {{ siteOrigin }}/api/auth/me

# Publish a mod version as the bot (inherits owner's mods, orgs &amp; auto-approval)
curl -X POST {{ siteOrigin }}/api/mods/&lt;slug&gt;/versions \
  -H "Authorization: Bearer mlbot_..." \
  -H "Content-Type: application/json" \
  -d '{"version":"1.0.0","downloadUrl":"https://...","changelog":"..."}'</code></pre>
            <ul class="guide-rules">
              <li>{{ t('bots.rule_inherit') }}</li>
              <li>{{ t('bots.rule_admin_gate') }}</li>
              <li>{{ t('bots.rule_no_admin_panel') }}</li>
            </ul>
          </section>
        </div>

        <!-- Register a new Discord bot -->
        <aside class="bots-aside">
          <form class="card register-card" @submit.prevent="registerBot">
            <h2 class="card-title">{{ t('bots.register_title') }}</h2>
            <p class="card-desc">{{ t('bots.register_desc') }}</p>

            <div class="form-group">
              <label for="discord-bot-token">{{ t('bots.discord_token_label') }}</label>
              <input
                id="discord-bot-token"
                v-model="discordBotToken"
                type="password"
                autocomplete="off"
                spellcheck="false"
                :placeholder="t('bots.discord_token_placeholder')"
                required
              >
              <p class="form-help-text">{{ t('bots.discord_token_help') }}</p>
            </div>

            <div class="form-group">
              <span class="perm-group-label">{{ t('bots.initial_permissions') }}</span>
              <div class="register-perms">
                <label v-for="perm in BOT_PERMISSIONS" :key="perm" class="perm-check perm-check-compact">
                  <input
                    v-model="registerPermissions"
                    type="checkbox"
                    :value="perm"
                  >
                  <span class="perm-check-text">
                    <strong>{{ t(`bots.perm.${perm}.label`) }}</strong>
                    <span>{{ t(`bots.perm.${perm}.desc`) }}</span>
                  </span>
                </label>
              </div>
            </div>

            <p v-if="formError" class="text-danger" role="alert">{{ formError }}</p>

            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? t('bots.registering') : t('bots.register_submit') }}
            </button>
          </form>
        </aside>
      </div>
    </template>

    <div v-else class="card denied">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
      <h2>{{ t('admin.access_denied_title') }}</h2>
      <p>{{ t('bots.access_denied_desc') }}</p>
      <NuxtLink to="/" class="btn btn-secondary">{{ t('mod.details.back_home') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n, useSeoMeta } from '#imports'
import { useAuth } from '../composables/useAuth'

interface BotOwnerInfo {
  _id: string
  username: string
  globalName?: string
  avatar?: string
  isAdmin: boolean
}

const BOT_PERMISSIONS = [
  'owner:access',
  'mods:auto_approve',
  'mods:create',
  'mods:edit',
  'versions:manage',
  'orgs:manage',
  'admin:moderate'
] as const

type BotPermission = typeof BOT_PERMISSIONS[number]

interface BotItem {
  _id: string
  discordId: string
  username: string
  globalName?: string
  avatar?: string
  isBot: true
  permissions: BotPermission[]
  isVerifiedDeveloper: boolean
  hasToken: boolean
  isMine: boolean
  ownerActive: boolean
  owner: BotOwnerInfo | null
  lastSyncedAt: string | null
  createdAt: string
}

const { t } = useI18n()
const { user, loading: authLoading } = useAuth()

const bots = ref<BotItem[]>([])
const loadingBots = ref(false)
const discordBotToken = ref('')
const registerPermissions = ref<BotPermission[]>(['owner:access', 'mods:auto_approve', 'versions:manage'])
const submitting = ref(false)
const formError = ref('')
const busyId = ref<string | null>(null)
const editingAccessId = ref<string | null>(null)
const accessDraft = ref<BotPermission[]>([])
const syncingBotId = ref<string | null>(null)
const syncDiscordToken = ref('')
const issuedToken = ref<{ botName: string; token: string } | null>(null)
const copiedKey = ref<string | null>(null)

const siteOrigin = computed(() => import.meta.client ? window.location.origin : 'https://modlist.org')
const myBots = computed(() => bots.value.filter((b) => b.isMine))
const otherBots = computed(() => bots.value.filter((b) => !b.isMine))

const fetchBots = async () => {
  if (!user.value?.isAdmin || user.value.isBot) return
  loadingBots.value = true
  try {
    const res = await $fetch<{ bots: BotItem[] }>('/api/bots')
    bots.value = res.bots || []
  } catch (e) {
    console.error('Failed to load bots:', e)
  } finally {
    loadingBots.value = false
  }
}

watch(user, (val) => {
  if (val?.isAdmin && !val.isBot) fetchBots()
}, { immediate: true })

const errorMessage = (e: unknown, fallback: string) =>
  (e as { data?: { statusMessage?: string; message?: string } }).data?.statusMessage
  || (e as { data?: { message?: string } }).data?.message
  || fallback

const registerBot = async () => {
  if (!discordBotToken.value.trim()) return
  submitting.value = true
  formError.value = ''
  try {
    const res = await $fetch<{ bot: BotItem; token: string }>('/api/bots', {
      method: 'POST',
      body: { discordBotToken: discordBotToken.value, permissions: registerPermissions.value }
    })
    bots.value = [res.bot, ...bots.value]
    issuedToken.value = { botName: res.bot.globalName || res.bot.username, token: res.token }
    discordBotToken.value = ''
  } catch (e) {
    formError.value = errorMessage(e, t('bots.register_error'))
  } finally {
    submitting.value = false
  }
}

const updateToken = async (bot: BotItem, action: 'rotate' | 'revoke') => {
  const msg = action === 'rotate' ? t('bots.confirm_rotate', { name: bot.globalName || bot.username }) : t('bots.confirm_revoke', { name: bot.globalName || bot.username })
  if (bot.hasToken && !window.confirm(msg)) return
  busyId.value = bot._id
  try {
    const res = await $fetch<{ token: string | null; hasToken: boolean }>(`/api/bots/${bot._id}/token`, {
      method: 'POST',
      body: { action }
    })
    bot.hasToken = res.hasToken
    if (res.token) {
      issuedToken.value = { botName: bot.globalName || bot.username, token: res.token }
    } else if (issuedToken.value?.botName === (bot.globalName || bot.username)) {
      issuedToken.value = null
    }
  } catch (e) {
    window.alert(errorMessage(e, t('bots.action_error')))
  } finally {
    busyId.value = null
  }
}

const toggleAccess = (bot: BotItem) => {
  if (editingAccessId.value === bot._id) {
    editingAccessId.value = null
  } else {
    editingAccessId.value = bot._id
    accessDraft.value = [...bot.permissions]
    syncingBotId.value = null
  }
}

const saveAccess = async (bot: BotItem) => {
  busyId.value = bot._id
  try {
    const res = await $fetch<{ permissions: BotPermission[]; isVerifiedDeveloper: boolean }>(`/api/bots/${bot._id}/permissions`, {
      method: 'PUT',
      body: { permissions: accessDraft.value }
    })
    bot.permissions = res.permissions
    bot.isVerifiedDeveloper = res.isVerifiedDeveloper
    editingAccessId.value = null
  } catch (e) {
    window.alert(errorMessage(e, t('bots.action_error')))
  } finally {
    busyId.value = null
  }
}

const toggleSync = (id: string) => {
  if (syncingBotId.value === id) {
    syncingBotId.value = null
    syncDiscordToken.value = ''
  } else {
    syncingBotId.value = id
    syncDiscordToken.value = ''
    editingAccessId.value = null
  }
}

const syncBot = async (bot: BotItem) => {
  if (!syncDiscordToken.value.trim()) return
  busyId.value = bot._id
  try {
    const res = await $fetch<{ bot: Pick<BotItem, 'username' | 'globalName' | 'avatar' | 'lastSyncedAt'> }>(`/api/bots/${bot._id}/sync`, {
      method: 'POST',
      body: { discordBotToken: syncDiscordToken.value }
    })
    bot.username = res.bot.username
    bot.globalName = res.bot.globalName
    bot.avatar = res.bot.avatar
    bot.lastSyncedAt = res.bot.lastSyncedAt
    syncingBotId.value = null
    syncDiscordToken.value = ''
  } catch (e) {
    window.alert(errorMessage(e, t('bots.sync_error')))
  } finally {
    busyId.value = null
  }
}

const deleteBot = async (bot: BotItem) => {
  if (!window.confirm(t('bots.confirm_delete', { name: bot.globalName || bot.username }))) return
  busyId.value = bot._id
  try {
    await $fetch(`/api/bots/${bot._id}`, { method: 'DELETE' })
    bots.value = bots.value.filter((b) => b._id !== bot._id)
  } catch (e) {
    window.alert(errorMessage(e, t('bots.action_error')))
  } finally {
    busyId.value = null
  }
}

const copyText = async (value: string, key: string) => {
  try {
    await navigator.clipboard.writeText(value)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 1800)
  } catch {
    // Clipboard unavailable
  }
}

const copyCurl = () => {
  if (!issuedToken.value) return
  copyText(`curl -H "Authorization: Bearer ${issuedToken.value.token}" ${siteOrigin.value}/api/auth/me`, 'curl')
}

const onAvatarError = (e: Event) => {
  (e.target as HTMLImageElement).src = '/images/default_avatar.png'
}

useSeoMeta({ title: () => `${t('bots.title')} - modlist.org`, robots: 'noindex' })
</script>

<style scoped>
.bots-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.loading-state,
.loading-inline {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 48px 0;
  color: var(--text-secondary);
}

.bots-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 32px;
  align-items: start;
}

.bots-main {
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-width: 0;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: var(--text);
}

.count {
  margin-left: 6px;
  font-variant-numeric: tabular-nums;
}

.owner-strip {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.owner-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.owner-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.owner-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.handle {
  color: var(--text-secondary);
  font-size: 13px;
}

.owner-inherits {
  margin: 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.5;
}

.bot-list {
  display: flex;
  flex-direction: column;
}

.bot-row {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid var(--border);
}

.bot-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.bot-identity {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.bot-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  background: var(--surface-2);
}

.bot-names {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.bot-name-line {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.bot-display {
  font-size: 16px;
  font-weight: 800;
  color: var(--text);
}

.bot-sub,
.bot-parent-line {
  font-size: 13px;
  color: var(--text-secondary);
}

.mono {
  font-family: var(--font-outlier);
  font-size: 12px;
}

.status-active {
  color: var(--success);
  font-weight: 600;
}

.status-revoked {
  color: var(--danger);
  font-weight: 600;
}

.bot-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.bot-scopes {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding-left: 62px;
}

.scope-pill {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 4px;
  background: var(--surface-2);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.scope-empty {
  font-size: 12px;
  color: var(--text-tertiary);
}

.access-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-left: 62px;
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.access-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
}

.perm-group-label {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.register-perms {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.perm-check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.perm-check input[type="checkbox"] {
  width: 16px;
  height: 16px;
  margin-top: 2px;
  accent-color: var(--accent);
  flex-shrink: 0;
  cursor: pointer;
}

.perm-check-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.perm-check-text strong {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.perm-check-text span {
  font-size: 12px;
  line-height: 1.4;
  color: var(--text-secondary);
}

.perm-check-compact .perm-check-text span {
  font-size: 11.5px;
}

.perm-code {
  font-family: var(--font-outlier);
  font-size: 11px;
  font-weight: 500;
  color: var(--text-tertiary);
}

.access-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sync-form {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 62px;
  flex-wrap: wrap;
}

.sync-form input {
  flex: 1;
  min-width: 220px;
}

.empty-block {
  padding: 24px 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.empty-block p {
  margin: 0;
}

.token-callout {
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid var(--accent-border);
}

.token-callout-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.token-callout h2 {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 800;
}

.token-callout-warn {
  margin: 0;
  font-size: 13px;
  color: var(--warning);
}

.token-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.code-line {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--radius);
  background: var(--surface-2);
  color: var(--text);
  font-family: var(--font-outlier);
  font-size: 13px;
  overflow-x: auto;
}

.code-muted {
  color: var(--text-secondary);
  font-size: 12px;
}

.register-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
}

.card-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.5;
}

.register-card .form-group {
  margin: 0;
}

.auth-guide {
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.guide-lead {
  margin: 0;
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.6;
}

.guide-code {
  margin: 0;
  padding: 14px 16px;
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-family: var(--font-outlier);
  font-size: 12.5px;
  line-height: 1.6;
  overflow-x: auto;
}

.guide-rules {
  margin: 0;
  padding-left: 18px;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.6;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.denied {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 480px;
  margin: 40px auto;
  padding: 40px 24px;
  text-align: center;
}

.denied > svg {
  width: 36px;
  height: 36px;
  color: var(--text-tertiary);
}

.denied h2,
.denied p {
  margin: 0;
}

.denied p {
  color: var(--text-secondary);
  margin-bottom: 8px;
}

@media (max-width: 920px) {
  .bots-layout {
    grid-template-columns: 1fr;
  }

  .bot-scopes,
  .access-panel,
  .sync-form {
    margin-left: 0;
    padding-left: 0;
  }

  .access-panel {
    padding: 16px;
  }

  .access-grid {
    grid-template-columns: 1fr;
  }
}
</style>
