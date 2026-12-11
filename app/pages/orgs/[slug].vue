<template>
  <div class="org-page">
    <div v-if="pending" class="org-loading"><div class="spinner" /></div>

    <div v-else-if="!data" class="empty-state">
      <h2>{{ t('org.not_found') }}</h2>
    </div>

    <template v-else>
      <header class="org-masthead">
        <div class="org-masthead-identity">
          <OrgAvatar :name="org.name" :logo="org.logo" :size="76" />
          <div class="org-masthead-text">
            <h1 class="org-name">{{ org.name }}</h1>
            <p class="org-handle">@{{ org.slug }}</p>
            <p v-if="org.description" class="org-description prose">{{ org.description }}</p>
          </div>
        </div>
        <div v-if="data.isInvited || data.myRole" class="org-masthead-actions">
          <template v-if="data.isInvited">
            <button type="button" class="btn btn-primary btn-sm" @click="respond('accept')">{{ t('pending.accept') }}</button>
            <button type="button" class="btn btn-ghost btn-sm" @click="respond('reject')">{{ t('pending.reject') }}</button>
          </template>
          <button v-else-if="data.myRole" type="button" class="btn btn-ghost btn-sm" @click="respond('leave')">{{ t('org.leave') }}</button>
        </div>
      </header>

      <section class="org-section" aria-labelledby="org-mods-heading">
        <div class="org-section-head">
          <h2 id="org-mods-heading">{{ t('org.mods') }}</h2>
          <span class="org-section-count num">{{ data.mods.length }}</span>
        </div>

        <p v-if="data.mods.length === 0" class="org-empty-note">{{ t('org.no_mods') }}</p>

        <ul v-else class="org-list rule-list">
          <li v-for="m in data.mods" :key="m._id" class="rule-row rule-row-interactive">
            <NuxtLink
              :to="`/mods/${m.slug}`"
              :data-vt-mod="m.slug"
              :style="modTransitionStyle(m.slug, 'card')"
              class="org-mod"
              @pointerenter="prefetchRoute(`/mods/${m.slug}`)"
              @focusin="prefetchRoute(`/mods/${m.slug}`)"
              @pointerdown="prefetchRoute(`/mods/${m.slug}`)"
            >
              <img v-if="m.logo" :src="m.logo" alt="" class="org-mod-logo" data-vt-role="logo" :style="modTransitionStyle(m.slug, 'logo')">
              <span v-else class="org-mod-logo" data-vt-role="logo" :style="[gradient(m.name), modTransitionStyle(m.slug, 'logo')]">{{ m.name.charAt(0).toUpperCase() }}</span>
              <span class="org-mod-text">
                <strong class="org-mod-name" data-vt-role="title" :style="modTransitionStyle(m.slug, 'title')">{{ m.name }}</strong>
                <span class="org-mod-summary">{{ m.summary }}</span>
              </span>
              <span v-if="!m.isApproved" class="status-pill badge-pending">{{ t('mod.details.pending_approval') }}</span>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <section class="org-section" aria-labelledby="org-members-heading">
        <div class="org-section-head">
          <h2 id="org-members-heading">{{ t('org.members') }}</h2>
          <span class="org-section-count num">{{ acceptedCount }}</span>
        </div>

        <ul class="org-list rule-list">
          <li v-for="m in members" :key="m.user._id" class="org-member rule-row">
            <div class="org-member-identity">
              <img :src="m.user.avatar || '/images/default_avatar.png'" alt="" class="org-member-avatar">
              <span class="org-member-name">{{ m.user.globalName || m.user.username }}</span>
              <span v-if="m.status === 'pending'" class="status-pill badge-pending">{{ t('org.invited') }}</span>
            </div>
            <div class="org-member-controls">
              <div v-if="isOwner" class="org-role">
                <UIDropdown
                  v-model="m.role"
                  default-value="member"
                  :values="ROLE_OPTIONS"
                  :display="(r) => t(`org.role_${r}`)"
                  :aria-label="m.user.globalName || m.user.username"
                  disable-reset
                />
              </div>
              <span
                v-else
                class="status-pill"
                :class="m.role === 'owner' ? 'status-accent' : 'status-neutral'"
              >
                {{ t(`org.role_${m.role}`) }}
              </span>
              <button v-if="isOwner" type="button" class="btn btn-ghost btn-sm" @click="removeMember(m.user._id)">
                {{ t('org.remove') }}
              </button>
            </div>
          </li>
        </ul>

        <div v-if="isOwner" class="org-invite-field">
          <UserPicker :exclude="members.map((m) => m.user._id)" :placeholder="t('org.invite')" @pick="addMember" />
        </div>
      </section>

      <section v-if="isOwner" class="surface-panel org-settings" aria-labelledby="org-settings-heading">
        <h2 id="org-settings-heading" class="org-settings-title">{{ t('org.settings') }}</h2>

        <div class="form-group">
          <label>{{ t('org.logo') }}</label>
          <div class="org-logo-field">
            <OrgAvatar :name="settings.name || org.name" :logo="settings.logo" :size="56" />
            <input ref="logoInput" type="file" accept="image/*" class="org-logo-input" @change="pickLogo">
            <div class="org-logo-buttons">
              <button type="button" class="btn btn-secondary btn-sm" @click="logoInput?.click()">{{ t('submit.logo_select') }}</button>
              <button v-if="settings.logo" type="button" class="btn btn-ghost btn-sm" @click="settings.logo = ''">{{ t('submit.logo_remove') }}</button>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label for="org-name">{{ t('org.name') }}</label>
          <input id="org-name" v-model="settings.name" type="text" maxlength="60">
        </div>

        <div class="form-group">
          <label for="org-desc">{{ t('org.description') }}</label>
          <textarea id="org-desc" v-model="settings.description" rows="3" maxlength="2000" />
        </div>

        <p v-if="message" class="org-feedback" role="status">{{ message }}</p>

        <div class="org-settings-actions">
          <button type="button" class="btn btn-danger-outline btn-sm" @click="deleteOrg">{{ t('org.delete') }}</button>
          <button type="button" class="btn btn-primary" :disabled="saving" @click="save">{{ t('submit.save_changes') }}</button>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useI18n, useSeoMeta, navigateTo } from '#imports'
import { useAuth } from '../../composables/useAuth'
import { useModTransitionStyle } from '../../composables/useViewTransitionMod'
import { invalidateRouteCache, prefetchRoute, useCachedApiFetch } from '../../composables/useRoutePrefetch'
import { MAX_LOGO_BYTES, MAX_SOURCE_BYTES, dataUrlBytes, prepareLogo } from '../../utils/logo-image'
import type { PickedUser } from '../../components/UserPicker.vue'

interface Member {
  user: PickedUser
  role: 'owner' | 'member'
  status: 'accepted' | 'pending'
}

interface OrgResponse {
  organization: { _id: string; name: string; slug: string; description: string; logo: string; members: Member[] }
  mods: { _id: string; name: string; slug: string; summary: string; logo?: string; isApproved: boolean }[]
  myRole: 'owner' | 'member' | null
  isInvited: boolean
}

const ROLE_OPTIONS = ['owner', 'member'] as const

const route = useRoute()
const slug = route.params.slug as string
const { t } = useI18n()

// Plain string: the typed route for /api/orgs/${slug} collides with /api/orgs/mine (GET only)
const orgUrl: string = `/api/orgs/${slug}`
const { data, pending, refresh } = await useCachedApiFetch<OrgResponse>(orgUrl)
const org = computed(() => data.value!.organization)
// Admins manage every organization
const { user } = useAuth()
const modTransitionStyle = useModTransitionStyle()
const isOwner = computed(() => data.value?.myRole === 'owner' || !!user.value?.isAdmin)

// Editable copies; saved together with the settings
const members = ref<Member[]>([])
const settings = ref({ name: '', description: '', logo: '' })
watch(data, (d) => {
  if (!d) return
  members.value = d.organization.members.map((m) => ({ ...m }))
  settings.value = { name: d.organization.name, description: d.organization.description, logo: d.organization.logo }
}, { immediate: true })
const acceptedCount = computed(() => members.value.filter((m) => m.status === 'accepted').length)

useSeoMeta({ title: () => data.value?.organization.name || 'Organization' })

const saving = ref(false)
const message = ref('')

const errorText = (err: unknown) => (err as { data?: { statusMessage?: string } }).data?.statusMessage || t('org.failed')

const save = async () => {
  saving.value = true
  message.value = ''
  try {
    await $fetch(orgUrl, {
      method: 'PUT',
      body: { ...settings.value, members: members.value.map((m) => ({ userId: m.user._id, role: m.role })) }
    })
    message.value = t('org.saved')
    invalidateRouteCache('/api/orgs')
    await refresh()
  } catch (err) {
    message.value = errorText(err)
  } finally {
    saving.value = false
  }
}

const logoInput = ref<HTMLInputElement | null>(null)
const pickLogo = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const logo = file.size <= MAX_SOURCE_BYTES ? await prepareLogo(file) : ''
    if (!logo || dataUrlBytes(logo) > MAX_LOGO_BYTES) {
      message.value = t('submit.logo_too_large')
      return
    }
    settings.value.logo = logo
    message.value = t('org.unsaved')
  } catch (e) {
    console.error('Failed to read logo:', e)
    message.value = t('submit.logo_too_large')
  }
}

const addMember = (u: PickedUser) => {
  members.value.push({ user: u, role: 'member', status: 'pending' })
  message.value = t('org.unsaved')
}

const removeMember = (id: string) => {
  members.value = members.value.filter((m) => m.user._id !== id)
  message.value = t('org.unsaved')
}

const respond = async (action: 'accept' | 'reject' | 'leave') => {
  if (action === 'leave' && !confirm(t('org.leave_confirm'))) return
  try {
    await $fetch(`/api/orgs/${slug}/respond`, { method: 'POST', body: { action } })
    invalidateRouteCache('/api/orgs')
    await refresh()
  } catch (err) {
    alert(errorText(err))
  }
}

const deleteOrg = async () => {
  if (!confirm(t('org.delete_confirm', { name: org.value.name }))) return
  try {
    await $fetch(orgUrl, { method: 'DELETE' })
    invalidateRouteCache('/api/orgs')
    await navigateTo('/orgs')
  } catch (err) {
    alert(errorText(err))
  }
}

const gradient = (name: string) => {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  const h1 = Math.abs(hash) % 360
  return { backgroundColor: `oklch(45% 0.1 ${h1})` }
}
</script>

<style scoped>
.org-page {
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.org-loading {
  display: flex;
  justify-content: center;
  padding: var(--space-2xl) 0;
}

.org-masthead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-lg);
  padding-bottom: var(--space-lg);
  border-bottom: var(--rule-hair) solid var(--border);
}

.org-masthead-identity {
  display: flex;
  align-items: flex-start;
  gap: var(--space-lg);
  flex: 1;
  min-width: 0;
}

.org-masthead-text {
  flex: 1;
  min-width: 0;
}

.org-name {
  margin: 0;
  font-size: var(--text-page-head);
  font-weight: 800;
  letter-spacing: var(--tracking-display);
  line-height: 1.08;
  overflow-wrap: anywhere;
}

.org-handle {
  margin: var(--space-2xs) 0 0;
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  font-weight: 500;
}

.org-description {
  margin: var(--space-sm) 0 0;
  color: var(--text-secondary);
  white-space: pre-wrap;
}

.org-masthead-actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.org-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.org-section-head {
  display: flex;
  align-items: baseline;
  gap: var(--space-sm);
}

.org-section-count {
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  font-weight: 600;
}

.org-empty-note {
  margin: 0;
  padding: var(--space-md) 0;
  border-top: var(--rule-hair) solid var(--border);
  color: var(--text-tertiary);
  font-size: var(--text-sm);
}

.org-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.org-mod {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-sm) var(--space-xs);
  color: inherit;
  text-decoration: none;
  border-radius: var(--radius-xs);
}

.org-mod-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  object-fit: cover;
  color: var(--text);
  font-size: var(--text-body);
  font-weight: 700;
}

.org-mod-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-3xs);
  flex: 1;
  min-width: 0;
}

.org-mod-name {
  width: fit-content;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text);
  overflow-wrap: anywhere;
}

.org-mod-summary {
  overflow: hidden;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.org-member {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-sm) var(--space-xs);
}

.org-member-identity {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex: 1;
  min-width: 0;
}

.org-member-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.org-member-name {
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--text);
  overflow-wrap: anywhere;
}

.org-member-controls {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.org-role {
  width: 144px;
}

.org-invite-field {
  max-width: 420px;
}

.org-settings {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.org-settings-title {
  margin: 0 0 var(--space-2xs);
}

.org-settings .form-group {
  margin-bottom: 0;
}

.org-logo-field {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.org-logo-input {
  display: none;
}

.org-logo-buttons {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

.org-feedback {
  margin: 0;
  color: var(--accent);
  font-size: var(--text-sm);
  font-weight: 500;
}

.org-settings-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding-top: var(--space-md);
  border-top: var(--rule-hair) solid var(--border);
}

@media (max-width: 640px) {
  .org-masthead {
    flex-direction: column;
    gap: var(--space-md);
  }

  .org-masthead-identity {
    flex-direction: column;
    gap: var(--space-md);
  }

  .org-member {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-sm);
  }

  .org-member-controls {
    width: 100%;
    justify-content: space-between;
  }

  .org-role {
    flex: 1;
    max-width: 180px;
  }

  .org-invite-field {
    max-width: 100%;
  }

  .org-settings-actions {
    flex-direction: column-reverse;
    align-items: stretch;
  }
}
</style>
