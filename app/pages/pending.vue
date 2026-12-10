<template>
  <div class="pending">
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ t('pending.title') }}</h1>
        <p class="page-subtitle">{{ t('pending.subtitle') }}</p>
      </div>
    </header>

    <!-- Collaborator Invitations Section -->
    <section v-if="invitations.length > 0" class="section">
      <div class="section-head">
        <h2 class="section-title">
          {{ t('pending.invitations_title') }}
          <span class="section-count">{{ invitations.length }}</span>
        </h2>
        <p class="section-desc">{{ t('pending.invitations_subtitle') }}</p>
      </div>

      <div class="rule-list invite-list">
        <div v-for="inv in invitations" :key="inv._id" class="rule-row invite">
          <div class="invite-logo">
            <img v-if="inv.logo" :src="inv.logo" :alt="inv.name">
            <span v-else :style="getFallbackGradientStyle(inv.name)">{{ inv.name ? inv.name.charAt(0).toUpperCase() : 'M' }}</span>
          </div>
          <div class="invite-body">
            <div class="invite-head">
              <span class="invite-name">{{ inv.name }}</span>
              <span class="meta-sep" aria-hidden="true">/</span>
              <span class="invite-kind">{{ t(`pending.invite_kind_${inv.kind}`) }}</span>
            </div>
            <div v-if="inv.kind !== 'org'" class="invite-meta">
              <span>{{ t('mod.details.creator_label') }}</span>
              <img v-if="inv.authorId" :src="inv.authorId.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
              <span class="invite-author">{{ inv.authorId?.globalName || inv.authorId?.username || inv.organization?.name }}</span>
              <VerifiedMark v-if="inv.authorId?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
            </div>
          </div>
          <div class="invite-actions">
            <button type="button" class="btn btn-sm btn-ghost" @click="respondInvitation(inv, 'reject')">
              {{ t('pending.reject') }}
            </button>
            <button type="button" class="btn btn-sm btn-primary" @click="respondInvitation(inv, 'accept')">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10" /></svg>
              {{ t('pending.accept') }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2 class="section-title">
          {{ t('pending.your_submissions') }}
          <span v-if="!loading" class="section-count">{{ mods.length }}</span>
        </h2>
      </div>

      <!-- Loading Indicator -->
      <div v-if="loading" class="rule-list" :aria-label="t('loading')">
        <div v-for="n in 2" :key="n" class="rule-row mod-row mod-row-skeleton">
          <div class="skeleton skeleton-logo" />
          <div class="skeleton-lines">
            <div class="skeleton skeleton-line w-50" />
            <div class="skeleton skeleton-line w-90" />
            <div class="skeleton skeleton-line w-70" />
          </div>
        </div>
      </div>

      <!-- Mods list -->
      <div v-else-if="mods.length > 0" class="rule-list">
        <NuxtLink
          v-for="mod in mods"
          :key="mod._id"
          :to="`/mods/${mod.slug}`"
          class="rule-row rule-row-interactive mod-row"
          :class="{ rejected: !!mod.rejectionReason }"
        >
          <div class="mod-logo">
            <img v-if="mod.logo" :src="mod.logo" :alt="mod.name" loading="lazy">
            <span v-else :style="getFallbackGradientStyle(mod.name)">{{ mod.name ? mod.name.charAt(0).toUpperCase() : 'M' }}</span>
          </div>

          <div class="mod-info">
            <div class="mod-heading">
              <h3 class="mod-name">{{ mod.name }}</h3>
              <span v-if="mod.rejectionReason" class="status-pill status-danger">{{ t('pending.status_rejected') }}</span>
              <span v-else class="status-pill status-warning">{{ t('mod.details.pending_approval') }}</span>
            </div>

            <div class="mod-authors">
              <div class="avatar-stack">
                <img v-if="mod.authorId" :src="mod.authorId.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
                <template v-if="mod.collaboratorIds && mod.collaboratorIds.length > 0">
                  <img
                    v-for="collab in mod.collaboratorIds.slice(0, 2)"
                    :key="collab._id"
                    v-tooltip="collab.globalName || collab.username"
                    :src="collab.avatar || '/images/default_avatar.png'"
                    alt=""
                    @error="onAvatarError"
                  >
                  <span
                    v-if="mod.collaboratorIds.length > 2"
                    v-tooltip="mod.collaboratorIds.slice(2).map(c => c.globalName || c.username).join(', ')"
                    class="avatar-more"
                  >
                    +{{ mod.collaboratorIds.length - 2 }}
                  </span>
                </template>
              </div>
              <span class="mod-author-names" :title="getFullAuthorsText(mod)">{{ getAuthorsText(mod) }}</span>
              <VerifiedMark v-if="mod.authorId?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
            </div>

            <p class="mod-summary">{{ localizedText(mod, locale).summary }}</p>

            <!-- Rejection feedback on pending/rejected list -->
            <div v-if="mod.rejectionReason" class="rejection">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></svg>
              <div>
                <strong>{{ t('admin.rejection_reason') || 'Rejection Reason:' }}</strong>
                <p>{{ mod.rejectionReason }}</p>
              </div>
            </div>

            <div class="meta-row mod-meta">
              <span class="meta-group">{{ (mod.games?.length ? mod.games : [mod.game]).map(getGameLabel).join(', ') }}</span>
              <template v-if="mod.categories.length > 0">
                <span class="meta-sep" aria-hidden="true">/</span>
                <span class="meta-group">{{ mod.categories.map(getCategoryLabelOnly).join(', ') }}</span>
              </template>
              <span class="mod-stats">
                <span v-if="mod.latestVersion" class="mod-version">v{{ mod.latestVersion.version }}</span>
                <span class="mod-downloads">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
                  {{ mod.downloads }}
                </span>
              </span>
            </div>
          </div>
        </NuxtLink>
      </div>

      <!-- Empty State -->
      <div v-else class="empty-state">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" /></svg>
        <p>{{ t('pending.empty') }}</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { localizedText } from '../utils/locales'
import { ref, onMounted } from 'vue'
import { useI18n, navigateTo, useSeoMeta } from '#imports'
import { useAuth } from '../composables/useAuth'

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
  } | null
  organization?: { name: string } | null
  collaboratorIds?: Array<{
    _id: string
    username: string
    globalName?: string
    avatar?: string
    isVerifiedDeveloper?: boolean
  }>
  isApproved: boolean
  downloads: number
  versions: ModVersion[]
  latestVersion?: ModVersion | null
  rejectionReason?: string
  logo?: string
}

const { t, locale } = useI18n()

// SEO Metadata
useSeoMeta({
  title: () => t('pending.title'),
  ogTitle: () => t('pending.title'),
  description: () => t('seo.description'),
  ogDescription: () => t('seo.description'),
  ogImage: '/favicon.svg',
  twitterCard: 'summary'
})

const getAuthorsText = (mod: ModItem) => {
  const names = mod.organization ? [mod.organization.name] : []
  if (mod.authorId) {
    names.push(mod.authorId.globalName || mod.authorId.username)
  }
  if (mod.collaboratorIds && mod.collaboratorIds.length > 0) {
    const displayed = mod.collaboratorIds.slice(0, 2)
    displayed.forEach(collab => {
      names.push(collab.globalName || collab.username)
    })
    if (mod.collaboratorIds.length > 2) {
      return names.join(', ') + ' and more'
    }
  }
  return names.length > 0 ? names.join(', ') : 'Unknown'
}

const getFullAuthorsText = (mod: ModItem) => {
  const names = mod.organization ? [mod.organization.name] : []
  if (mod.authorId) {
    names.push(mod.authorId.globalName || mod.authorId.username)
  }
  if (mod.collaboratorIds && mod.collaboratorIds.length > 0) {
    mod.collaboratorIds.forEach(collab => {
      names.push(collab.globalName || collab.username)
    })
  }
  return names.length > 0 ? names.join(', ') : 'Unknown'
}

const getFallbackGradientStyle = (name: string) => {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }

  const h1 = Math.abs(hash) % 360
  return {
    backgroundColor: `oklch(45% 0.1 ${h1})`
  }
}

const onAvatarError = (e: Event) => {
  (e.target as HTMLImageElement).src = '/images/default_avatar.png'
}

const { user, loading: authLoading, invitationsCount } = useAuth()

const mods = ref<ModItem[]>([])
type Invitation = Pick<ModItem, '_id' | 'name' | 'slug'> & Partial<ModItem> & { kind: 'collab' | 'transfer' | 'org' }
const invitations = ref<Invitation[]>([])
const loading = ref(true)

const fetchPendingModsAndInvitations = async () => {
  loading.value = true
  try {
    const [modsRes, invsRes] = await Promise.all([
      $fetch<{ mods: ModItem[] }>('/api/mods', { params: { pending: 'true' } }),
      $fetch<{ mods: ModItem[]; transfers?: ModItem[]; organizations?: { _id: string; name: string; slug: string }[] }>('/api/mods/invitations')
    ])
    mods.value = modsRes.mods || []
    invitations.value = [
      ...(invsRes.transfers || []).map((m) => ({ ...m, kind: 'transfer' as const })),
      ...(invsRes.mods || []).map((m) => ({ ...m, kind: 'collab' as const })),
      ...(invsRes.organizations || []).map((o) => ({ ...o, kind: 'org' as const }))
    ]
    invitationsCount.value = invitations.value.length
  } catch (error) {
    console.error('Failed to load pending mods/invitations:', error)
  } finally {
    loading.value = false
  }
}

const respondInvitation = async (inv: Invitation, action: 'accept' | 'reject') => {
  const path = inv.kind === 'org'
    ? `/api/orgs/${inv.slug}/respond`
    : `/api/mods/${inv.slug}/${inv.kind === 'transfer' ? 'respond-transfer' : 'respond-invitation'}`
  try {
    await $fetch(path, {
      method: 'POST',
      body: { action }
    })
    await fetchPendingModsAndInvitations()
  } catch (error) {
    console.error('Failed to respond to invitation:', error)
    alert('Failed to process invitation.')
  }
}

const getGameLabel = (game: string) => {
  if (game === 'adofai') return t('games.adofai')
  if (game === 'rhythm-doctor') return t('games.rhythm_doctor')
  if (game === 'dancing-line') return t('games.dancing_line')
  return game
}

const getCategoryLabelOnly = (val: string) => {
  if (val === 'ui') return t('categories.ui')
  if (val === 'gameplay') return t('categories.gameplay')
  if (val === 'utility') return t('categories.utility')
  if (val === 'visuals') return t('categories.visuals')
  if (val === 'library') return t('categories.library')
  return val
}

onMounted(() => {
  if (!authLoading.value && !user.value) {
    navigateTo('/')
  } else {
    fetchPendingModsAndInvitations()
  }
})
</script>

<style scoped>
h1, h2, h3, .page-title, .section-title {
  overflow-wrap: break-word;
  min-width: 0;
}

.pending {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.section-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.section-title {
  display: flex;
  align-items: baseline;
  gap: var(--space-xs);
  margin: 0;
  font-size: var(--text-heading);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.section-count {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
}

.section-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-body);
  max-width: 65ch;
}

/* Invitations */
.invite {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-md) var(--space-md) var(--space-md);
  border-left: 3px solid var(--accent);
  background: var(--accent-soft);
}

.invite-logo {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--surface);
  border: var(--rule-hair) solid var(--border);
}

.invite-logo img,
.invite-logo span {
  width: 100%;
  height: 100%;
}

.invite-logo img {
  display: block;
  object-fit: cover;
}

.invite-logo span {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--text-heading);
  font-weight: 800;
  color: var(--text);
}

.invite-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.invite-head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-xs);
  min-width: 0;
}

.invite-name {
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text);
  overflow-wrap: anywhere;
}

.invite-kind {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  font-weight: 500;
}

.invite-meta {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-width: 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
}

.invite-meta img {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  border-radius: 50%;
  object-fit: cover;
}

.invite-author {
  color: var(--text);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.invite-actions {
  display: flex;
  gap: var(--space-xs);
  flex-shrink: 0;
}

/* Submission rows */
.mod-row {
  display: flex;
  gap: var(--space-md);
  padding: var(--space-lg) var(--space-sm);
  text-decoration: none;
  color: inherit;
}

.mod-row.rejected {
  border-left: 3px solid var(--danger);
  padding-left: var(--space-md);
}

.mod-row-skeleton {
  pointer-events: none;
}

.skeleton-logo {
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  border-radius: var(--radius-card);
}

.skeleton-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.skeleton-line {
  height: 14px;
}

.skeleton-line.w-50 {
  width: 50%;
  height: 18px;
}

.skeleton-line.w-90 {
  width: 90%;
}

.skeleton-line.w-70 {
  width: 70%;
}

.mod-logo {
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--surface);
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
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.mod-heading {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
}

.mod-name {
  margin: 0;
  font-size: var(--text-body);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mod-heading .status-pill {
  flex-shrink: 0;
  margin-left: auto;
}

.mod-authors {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-width: 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.avatar-stack {
  display: flex;
  flex-shrink: 0;
}

.avatar-stack img,
.avatar-more {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--bg);
  margin-left: -6px;
}

.avatar-stack img {
  object-fit: cover;
}

.avatar-stack img:first-child {
  margin-left: 0;
}

.avatar-more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: auto;
  min-width: 22px;
  padding: 0 4px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  color: var(--text-secondary);
  font-size: var(--text-compact);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.mod-author-names {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mod-summary {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-body);
  line-height: 1.55;
  max-width: 65ch;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.rejection {
  display: flex;
  gap: var(--space-sm);
  margin: var(--space-2xs) 0;
  padding: var(--space-sm) var(--space-md);
  background: var(--danger-soft);
  border-left: 3px solid var(--danger);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  font-size: var(--text-sm);
  color: var(--danger);
}

.rejection svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  margin-top: 2px;
}

.rejection strong {
  font-weight: 700;
}

.rejection p {
  margin: var(--space-2xs) 0 0;
  color: var(--text);
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.mod-meta {
  margin-top: var(--space-2xs);
}

.meta-group {
  color: var(--text-secondary);
  font-weight: 500;
}

.mod-stats {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.mod-downloads {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2xs);
  color: var(--text-secondary);
}

.mod-downloads svg {
  width: 14px;
  height: 14px;
}

@media (max-width: 600px) {
  .invite {
    flex-wrap: wrap;
    padding: var(--space-md);
  }
  .invite-body {
    flex-basis: calc(100% - 60px);
  }
  .invite-actions {
    width: 100%;
  }
  .invite-actions .btn {
    flex: 1;
  }
}

@media (max-width: 520px) {
  .mod-row {
    padding: var(--space-md) var(--space-2xs);
    gap: var(--space-sm);
  }
  .mod-row.rejected {
    padding-left: var(--space-sm);
  }
  .mod-logo {
    width: 48px;
    height: 48px;
  }
  .mod-heading {
    flex-wrap: wrap;
  }
  .mod-heading .status-pill {
    margin-left: 0;
  }
  .mod-stats {
    margin-left: 0;
    width: 100%;
  }
}
</style>
