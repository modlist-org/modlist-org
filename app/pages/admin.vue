<template>
  <div class="admin">
    <div v-if="authLoading || loadingData" class="state-center">
      <div class="spinner" />
      <p>{{ t('loading') }}</p>
    </div>

    <template v-else-if="user && user.isAdmin">
      <header class="page-header">
        <div>
          <h1 class="page-title">{{ t('admin.title') }}</h1>
          <p class="page-subtitle">{{ t('admin.subtitle') }}</p>
        </div>
      </header>

      <nav class="tab-bar admin-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          class="tab-item"
          :class="{ active: activeTab === 'mods' }"
          :aria-selected="activeTab === 'mods'"
          @click="activeTab = 'mods'"
        >
          {{ t('admin.pending_mods') }}
          <span class="tab-count" :class="{ alert: pendingMods.length > 0 }">{{ pendingMods.length }}</span>
        </button>
        <button
          type="button"
          role="tab"
          class="tab-item"
          :class="{ active: activeTab === 'updates' }"
          :aria-selected="activeTab === 'updates'"
          @click="activeTab = 'updates'"
        >
          {{ t('admin.pending_updates') }}
          <span class="tab-count" :class="{ alert: pendingVersions.length > 0 }">{{ pendingVersions.length }}</span>
        </button>
        <button
          type="button"
          role="tab"
          class="tab-item"
          :class="{ active: activeTab === 'edits' }"
          :aria-selected="activeTab === 'edits'"
          @click="activeTab = 'edits'"
        >
          {{ t('admin.pending_edits') }}
          <span class="tab-count" :class="{ alert: pendingEdits.length > 0 }">{{ pendingEdits.length }}</span>
        </button>
        <button
          type="button"
          role="tab"
          class="tab-item"
          :class="{ active: activeTab === 'users' }"
          :aria-selected="activeTab === 'users'"
          @click="activeTab = 'users'"
        >
          {{ t('admin.users') }}
          <span class="tab-count">{{ totalUsers }}</span>
        </button>
        <button
          type="button"
          role="tab"
          class="tab-item"
          :class="{ active: activeTab === 'orgs' }"
          :aria-selected="activeTab === 'orgs'"
          @click="activeTab = 'orgs'"
        >
          {{ t('admin.tab_orgs') }}
          <span class="tab-count">{{ orgs.length }}</span>
        </button>
      </nav>

      <!-- PENDING MODS TAB -->
      <section v-if="activeTab === 'mods'" class="pane">
        <div v-if="pendingMods.length > 0" class="rule-list">
          <article v-for="mod in pendingMods" :key="mod._id" class="rule-row review-entry">
            <div class="review-head">
              <div class="review-logo">
                <img v-if="mod.logo" :src="mod.logo" :alt="mod.name">
                <span v-else :style="getFallbackGradientStyle(mod.name)">{{ mod.name ? mod.name.charAt(0).toUpperCase() : 'M' }}</span>
              </div>
              <div class="review-info">
                <div class="review-title-row">
                  <h3 class="review-title">{{ mod.name }}</h3>
                  <span class="review-slug">/{{ mod.slug }}</span>
                </div>
                <div class="meta-row review-meta">
                  <span>{{ gamesOf(mod).map(getGameLabel).join(', ') }}</span>
                  <span class="meta-sep" aria-hidden="true">/</span>
                  <span class="num">{{ formatDate(mod.createdAt) }}</span>
                </div>
              </div>
              <div class="review-actions">
                <NotifyDropdown v-model="notifyModes[mod._id]" class="review-notify" />
                <button type="button" class="btn btn-sm btn-approve" @click="approveMod(mod._id)">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                  {{ t('admin.approve') }}
                </button>
                <button type="button" class="btn btn-sm btn-danger-outline" @click="rejectMod(mod._id)">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                  {{ t('admin.reject') }}
                </button>
              </div>
            </div>

            <p class="review-summary">{{ mod.summary }}</p>

            <div v-if="mod.versions?.[0]" class="release-panel">
              <div v-for="(file, i) in mod.versions[0].files || []" :key="i" class="release-row">
                <span class="release-label">{{ t('admin.initial_release', { version: mod.versions[0].version }) }} · {{ fileLabel(file) }}</span>
                <a :href="file.url" target="_blank" rel="noopener" class="release-link">{{ file.url }}</a>
              </div>
              <details v-if="mod.versions[0].changelog" class="release-details">
                <summary>{{ t('mod.details.changelog') }}</summary>
                <p class="release-changelog">{{ mod.versions[0].changelog }}</p>
              </details>
            </div>

            <footer class="review-foot">
              <span class="review-foot-label">{{ t('admin.submitted_by') }}</span>
              <img :src="mod.authorId?.avatar || '/images/default_avatar.png'" alt="" class="avatar-xs" @error="onAvatarError">
              <span class="review-foot-name">{{ mod.authorId?.globalName || mod.authorId?.username || mod.organization?.name }}</span>
              <VerifiedMark v-if="mod.authorId?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
            </footer>
          </article>
        </div>
        <div v-else class="empty-state">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m22 4-10 10.01-3-3" /></svg>
          <p>{{ t('admin.no_pending') }}</p>
        </div>
      </section>

      <!-- PENDING UPDATES TAB -->
      <section v-if="activeTab === 'updates'" class="pane">
        <div v-if="pendingVersions.length > 0" class="rule-list">
          <article v-for="ver in pendingVersions" :key="ver.versionId" class="rule-row review-entry">
            <div class="review-head">
              <div class="review-logo">
                <span :style="getFallbackGradientStyle(ver.modName || '')">{{ ver.modName ? ver.modName.charAt(0).toUpperCase() : 'M' }}</span>
              </div>
              <div class="review-info">
                <div class="review-title-row">
                  <h3 class="review-title">
                    <NuxtLink :to="`/mods/${ver.modSlug}`" class="review-title-link">{{ ver.modName }}</NuxtLink>
                  </h3>
                  <span class="status-pill status-accent num">{{ t('admin.update_version', { version: ver.version }) }}</span>
                </div>
                <div class="meta-row review-meta">
                  <span>{{ getGameLabel(ver.game) }}</span>
                  <template v-if="ver.branchName">
                    <span class="meta-sep" aria-hidden="true">/</span>
                    <span>{{ t('branch.label') }}: {{ ver.branchName }}</span>
                  </template>
                  <span class="meta-sep" aria-hidden="true">/</span>
                  <span class="num">{{ formatDate(ver.createdAt) }}</span>
                </div>
              </div>
              <div class="review-actions">
                <NotifyDropdown v-model="notifyModes[ver.versionId]" class="review-notify" />
                <button type="button" class="btn btn-sm btn-approve" @click="approveVersion(ver.modId, ver.versionId)">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                  {{ t('admin.approve') }}
                </button>
                <button type="button" class="btn btn-sm btn-danger-outline" @click="rejectVersion(ver.modId, ver.versionId)">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                  {{ t('admin.reject') }}
                </button>
              </div>
            </div>

            <div class="release-panel">
              <div v-for="(file, i) in ver.files || []" :key="i" class="release-row">
                <span class="release-label">{{ fileLabel(file) }}</span>
                <a :href="file.url" target="_blank" rel="noopener" class="release-link">{{ file.url }}</a>
              </div>
              <details v-if="ver.changelog" class="release-details" open>
                <summary>{{ t('mod.details.changelog') }}</summary>
                <p class="release-changelog">{{ ver.changelog }}</p>
              </details>
            </div>

            <footer class="review-foot">
              <span class="review-foot-label">{{ t('admin.submitted_by') }}</span>
              <img :src="ver.submittedBy?.avatar || '/images/default_avatar.png'" alt="" class="avatar-xs" @error="onAvatarError">
              <span class="review-foot-name">{{ ver.submittedBy?.globalName || ver.submittedBy?.username || 'Unknown' }}</span>
              <VerifiedMark v-if="ver.submittedBy?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
            </footer>
          </article>
        </div>
        <div v-else class="empty-state">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m22 4-10 10.01-3-3" /></svg>
          <p>{{ t('admin.no_pending') }}</p>
        </div>
      </section>

      <!-- PENDING EDITS TAB -->
      <section v-if="activeTab === 'edits'" class="pane">
        <div v-if="pendingEdits.length > 0" class="rule-list">
          <article v-for="mod in pendingEdits" :key="mod._id" class="rule-row review-entry">
            <div class="review-head">
              <div class="review-logo">
                <img v-if="mod.logo" :src="mod.logo" :alt="mod.name">
                <span v-else :style="getFallbackGradientStyle(mod.name)">{{ mod.name ? mod.name.charAt(0).toUpperCase() : 'M' }}</span>
              </div>
              <div class="review-info">
                <div class="review-title-row">
                  <h3 class="review-title">
                    <NuxtLink :to="`/mods/${mod.slug}`" class="review-title-link" target="_blank">{{ mod.name }}</NuxtLink>
                  </h3>
                </div>
                <div class="meta-row review-meta">
                  <span>{{ gamesOf(mod).map(getGameLabel).join(', ') }}</span>
                  <span class="meta-sep" aria-hidden="true">/</span>
                  <span class="review-meta-user">
                    {{ t('admin.proposed_by') }}
                    <img :src="mod.authorId?.avatar || '/images/default_avatar.png'" alt="" class="avatar-xs" @error="onAvatarError">
                    <span class="review-foot-name">{{ mod.authorId?.globalName || mod.authorId?.username || mod.organization?.name }}</span>
                    <VerifiedMark v-if="mod.authorId?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
                  </span>
                </div>
              </div>
            </div>

            <div class="diff">
              <div class="diff-row diff-header">
                <span>{{ t('admin.field') }}</span>
                <span>{{ t('admin.current') }}</span>
                <span>{{ t('admin.proposed') }}</span>
              </div>

              <!-- Name Change -->
              <div v-if="mod.pendingEdit?.name && mod.pendingEdit.name !== mod.name" class="diff-row">
                <span class="diff-label">{{ t('submit.name') }}</span>
                <span class="diff-old" :data-label="t('admin.current')">{{ mod.name }}</span>
                <span class="diff-new" :data-label="t('admin.proposed')">{{ mod.pendingEdit.name }}</span>
              </div>

              <!-- Logo Change -->
              <div v-if="mod.pendingEdit?.logo !== undefined && mod.pendingEdit.logo !== mod.logo" class="diff-row">
                <span class="diff-label">{{ t('submit.logo') }}</span>
                <span class="diff-old diff-logo" :data-label="t('admin.current')">
                  <img v-if="mod.logo" :src="mod.logo" alt="" class="diff-logo-img">
                  <span v-else class="diff-empty">{{ t('admin.none') }}</span>
                </span>
                <span class="diff-new diff-logo" :data-label="t('admin.proposed')">
                  <img v-if="mod.pendingEdit.logo" :src="mod.pendingEdit.logo" alt="" class="diff-logo-img">
                  <span v-else class="diff-removed">{{ t('admin.removed') }}</span>
                </span>
              </div>

              <!-- Source URL Change -->
              <div v-if="mod.pendingEdit?.sourceUrl !== undefined && mod.pendingEdit.sourceUrl !== mod.sourceUrl" class="diff-row">
                <span class="diff-label">{{ t('submit.source_url') }}</span>
                <span class="diff-old diff-url" :data-label="t('admin.current')">{{ mod.sourceUrl || t('admin.none') }}</span>
                <span class="diff-new diff-url" :class="{ 'diff-removed': !mod.pendingEdit.sourceUrl }" :data-label="t('admin.proposed')">{{ mod.pendingEdit.sourceUrl || t('admin.removed') }}</span>
              </div>

              <!-- Community URL Change -->
              <div v-if="mod.pendingEdit?.communityUrl !== undefined && mod.pendingEdit.communityUrl !== mod.communityUrl" class="diff-row">
                <span class="diff-label">{{ t('submit.community_url') }}</span>
                <span class="diff-old diff-url" :data-label="t('admin.current')">{{ mod.communityUrl || t('admin.none') }}</span>
                <span class="diff-new diff-url" :class="{ 'diff-removed': !mod.pendingEdit.communityUrl }" :data-label="t('admin.proposed')">{{ mod.pendingEdit.communityUrl || t('admin.removed') }}</span>
              </div>

              <!-- Game Change -->
              <div v-if="mod.pendingEdit && pendingGamesChanged(mod)" class="diff-row">
                <span class="diff-label">{{ t('submit.game') }}</span>
                <span class="diff-old" :data-label="t('admin.current')">{{ gamesOf(mod).map(getGameLabel).join(', ') }}</span>
                <span class="diff-new" :data-label="t('admin.proposed')">{{ proposedGames(mod).map(getGameLabel).join(', ') }}</span>
              </div>

              <!-- Categories Change -->
              <div v-if="mod.pendingEdit?.categories && mod.pendingEdit.categories.length > 0 && JSON.stringify(mod.pendingEdit.categories) !== JSON.stringify(mod.categories)" class="diff-row">
                <span class="diff-label">{{ t('submit.category') }}</span>
                <span class="diff-old" :data-label="t('admin.current')">{{ mod.categories.map(getCategoryLabelOnly).join(', ') }}</span>
                <span class="diff-new" :data-label="t('admin.proposed')">{{ mod.pendingEdit.categories.map(getCategoryLabelOnly).join(', ') }}</span>
              </div>

              <!-- Dependencies Change -->
              <div v-if="mod.pendingEdit?.dependencies !== undefined && JSON.stringify(mod.pendingEdit.dependencies) !== JSON.stringify(mod.dependencies || [])" class="diff-row">
                <span class="diff-label">{{ t('submit.dependencies') }}</span>
                <span class="diff-old" :data-label="t('admin.current')">{{ mod.dependencies?.join(', ') || t('admin.none') }}</span>
                <span class="diff-new" :data-label="t('admin.proposed')">{{ mod.pendingEdit.dependencies?.join(', ') || t('admin.none') }}</span>
              </div>

              <!-- Summary Change -->
              <div v-if="mod.pendingEdit?.summary && mod.pendingEdit.summary !== mod.summary" class="diff-row">
                <span class="diff-label">{{ t('submit.summary') }}</span>
                <span class="diff-old diff-old-plain" :data-label="t('admin.current')">{{ mod.summary }}</span>
                <span class="diff-new" :data-label="t('admin.proposed')">{{ mod.pendingEdit.summary }}</span>
              </div>

              <!-- Description Change -->
              <details v-if="mod.pendingEdit?.description && mod.pendingEdit.description !== mod.description" class="diff-desc" open>
                <summary>{{ t('submit.description') }}</summary>
                <div class="diff-desc-grid">
                  <div class="diff-desc-box diff-desc-old" :data-label="t('admin.current')">{{ mod.description }}</div>
                  <div class="diff-desc-box diff-desc-new" :data-label="t('admin.proposed')">{{ mod.pendingEdit.description }}</div>
                </div>
              </details>

              <!-- Translation Changes (one block per changed language) -->
              <template v-if="mod.pendingEdit?.translations !== undefined">
                <details
                  v-for="lang in changedTranslationLocales(mod)"
                  :key="lang.id"
                  class="diff-desc"
                  open
                >
                  <summary>{{ t('admin.translation_change', { language: lang.label }) }}</summary>
                  <div class="diff-desc-grid">
                    <div class="diff-desc-box diff-desc-old" :data-label="t('admin.current')">{{ translationText(mod.translations?.[lang.id]) || t('admin.none') }}</div>
                    <div class="diff-desc-box diff-desc-new" :data-label="t('admin.proposed')">{{ translationText(mod.pendingEdit.translations?.[lang.id]) || t('admin.removed') }}</div>
                  </div>
                </details>
              </template>
            </div>

            <footer class="review-foot review-foot-actions">
              <button type="button" class="btn btn-sm btn-danger-outline" @click="rejectEdit(mod._id)">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                {{ t('admin.reject_edit') }}
              </button>
              <button type="button" class="btn btn-sm btn-approve" @click="approveEdit(mod._id)">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                {{ t('admin.approve_edit') }}
              </button>
            </footer>
          </article>
        </div>
        <div v-else class="empty-state">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m22 4-10 10.01-3-3" /></svg>
          <p>{{ t('admin.no_pending') }}</p>
        </div>
      </section>

      <!-- ORGANIZATIONS TAB -->
      <section v-if="activeTab === 'orgs'" class="pane">
        <div v-if="orgs.length > 0" class="rule-list">
          <article v-for="org in orgs" :key="org._id" class="rule-row review-entry">
            <div class="review-head">
              <OrgAvatar :name="org.name" :logo="org.logo" :size="48" />
              <div class="review-info">
                <div class="review-title-row">
                  <h3 class="review-title">
                    <NuxtLink :to="`/orgs/${org.slug}`" class="review-title-link">{{ org.name }}</NuxtLink>
                  </h3>
                  <span class="review-slug">/{{ org.slug }}</span>
                </div>
                <div class="meta-row review-meta">
                  <span class="num">{{ t('org.counts', { mods: org.modCount, members: org.memberCount }) }}</span>
                </div>
              </div>
              <div class="review-actions">
                <NuxtLink :to="`/orgs/${org.slug}`" class="btn btn-sm btn-secondary">{{ t('org.settings') }}</NuxtLink>
                <button type="button" class="btn btn-sm btn-danger-outline" @click="deleteOrg(org)">{{ t('org.delete') }}</button>
              </div>
            </div>
            <p v-if="org.description" class="review-summary">{{ org.description }}</p>
          </article>
        </div>
        <div v-else class="empty-state">
          <p>{{ t('admin.no_orgs') }}</p>
        </div>
      </section>

      <!-- MANAGE USERS TAB -->
      <section v-if="activeTab === 'users'" class="pane">
        <div class="users-toolbar">
          <div class="search-field">
            <svg aria-hidden="true" class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              v-model="userSearchQuery"
              type="search"
              :placeholder="t('admin.search_users')"
              :aria-label="t('admin.search_users')"
              @input="debouncedUserSearch"
            >
          </div>
        </div>

        <div v-if="users.length > 0" class="rule-list users-list">
          <div v-for="u in users" :key="u._id" class="rule-row user-row">
            <img :src="u.avatar || '/images/default_avatar.png'" alt="" class="user-avatar" @error="onAvatarError">
            <div class="user-names">
              <span class="user-global">
                {{ u.globalName || u.username }}
                <BotMark v-if="u.isBot" :owner="u.botOwner" />
                <span v-if="u.isBot && u.isVerifiedDeveloper" class="status-pill badge-verified user-badge">{{ t('profile.role_verified_dev') }}</span>
                <span v-if="u._id === user.id" class="user-you">({{ t('admin.you') }})</span>
              </span>
              <span class="user-sub">
                <CopyText :text="`@${u.username}`" :value="u.username" />
                <CopyText class="user-id num" :text="u.discordId" :value="u.discordId" />
                <span v-if="u.isBot && u.botOwner">{{ t('bot.automated_by', { owner: u.botOwner.globalName || `@${u.botOwner.username}` }) }}</span>
              </span>
            </div>
            <NuxtLink v-if="u.isBot" to="/bots" class="btn btn-secondary user-control">{{ t('bots.manage_link') }}</NuxtLink>
            <UIDropdown
              v-else
              class="user-control"
              :model-value="roleOf(u)"
              :values="USER_ROLES"
              :display="roleLabel"
              :aria-label="`${t('admin.role_title')}: @${u.username}`"
              :disabled="u._id === user.id"
              disable-reset
              @update:model-value="(role: UserRole) => askRole(u, role)"
            >
              <template #icon="{ item }">
                <svg aria-hidden="true" class="role-icon" :class="`is-${item}`" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="ROLE_ICONS[item as UserRole]" /></svg>
              </template>
            </UIDropdown>
          </div>
        </div>
        <div v-else class="empty-state">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
          <p>{{ t('admin.no_users') }}</p>
        </div>

        <div v-if="userTotalPages > 1" class="pagination-container">
          <button
            type="button"
            class="pagination-btn"
            :disabled="userCurrentPage === 1"
            @click="changeUserPage(userCurrentPage - 1)"
          >
            {{ t('pagination.prev') }}
          </button>
          <div class="pagination-pages">
            <button
              v-for="p in visibleUserPages"
              :key="p"
              type="button"
              class="pagination-page-btn"
              :class="{ active: p === userCurrentPage }"
              @click="changeUserPage(p)"
            >
              {{ p }}
            </button>
          </div>
          <button
            type="button"
            class="pagination-btn"
            :disabled="userCurrentPage === userTotalPages"
            @click="changeUserPage(userCurrentPage + 1)"
          >
            {{ t('pagination.next') }}
          </button>
        </div>

        <RoleDialog v-if="roleChange" :user="roleChange.user" :role="roleChange.role" @changed="onRoleChanged" @close="roleChange = null" />
      </section>
    </template>

    <!-- Error State -->
    <div v-else class="surface-panel denied">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
      <h2>{{ t('admin.access_denied_title') }}</h2>
      <p>{{ t('admin.access_denied_desc') }}</p>
      <NuxtLink to="/" class="btn btn-secondary">{{ t('mod.details.back_home') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { SITE_LOCALES } from '../utils/locales'
import { gameLabelKey } from '../utils/games'
import type { NotifyMode } from '../utils/notify'
import { loaderLabel, platformLabel } from '../utils/loaders'
import { ROLE_LABELS, USER_ROLES, roleOf } from '../utils/roles'
import type { UserRole } from '../utils/roles'
import type { ModTranslation, ModTranslations } from '../utils/locales'
import { ref, computed, watch } from 'vue'
import { useI18n, navigateTo, useSeoMeta } from '#imports'
import { useAuth } from '../composables/useAuth'

const { t } = useI18n()

interface VersionFileRow { url: string; loader?: string; platform?: string; gameVersion?: string }

const fileLabel = (f: VersionFileRow) => [
  f.loader ? loaderLabel(f.loader) : t('files.any_loader'),
  f.platform ? platformLabel(f.platform) : t('files.any_os'),
  ...(f.gameVersion ? [f.gameVersion] : [])
].join(', ')

// Organizations tab
interface AdminOrg { _id: string; name: string; slug: string; logo: string; description: string; modCount: number; memberCount: number }
const orgs = ref<AdminOrg[]>([])
const fetchOrgs = async () => {
  try {
    orgs.value = (await $fetch<{ organizations: AdminOrg[] }>('/api/orgs')).organizations
  } catch (e) {
    console.error('Failed to load organizations:', e)
  }
}
const deleteOrg = async (org: AdminOrg) => {
  if (!confirm(t('org.delete_confirm', { name: org.name }))) return
  try {
    const url: string = `/api/orgs/${org.slug}`
    await $fetch(url, { method: 'DELETE' })
    await fetchOrgs()
  } catch (e) {
    console.error('Failed to delete organization:', e)
    alert(t('org.failed'))
  }
}
const { user, loading: authLoading } = useAuth()

useSeoMeta({
  title: () => t('admin.title'),
  ogTitle: () => t('admin.title'),
  description: () => t('seo.description'),
  ogDescription: () => t('seo.description'),
  ogImage: '/favicon.svg',
  twitterCard: 'summary',
  robots: 'noindex, nofollow'
})

const activeTab = ref('mods')
const loadingData = ref(true)

// Tab Data
interface CreatorUser {
  _id: string
  username: string
  globalName?: string
  avatar?: string
  isVerifiedDeveloper?: boolean
}

interface PendingVersion {
  modId: string
  modName: string
  modSlug: string
  game: string
  games?: string[]
  versionId: string
  version: string
  downloadUrl: string
  branchName?: string
  files?: VersionFileRow[]
  changelog: string
  submittedBy?: {
    username: string
    globalName?: string
    avatar?: string
    isVerifiedDeveloper?: boolean
  }
  createdAt: string
}

interface ModVersion {
  _id?: string
  version: string
  downloadUrl: string
  files?: VersionFileRow[]
  changelog: string
  isApproved: boolean
  createdAt: string
  submittedBy?: {
    username: string
    globalName?: string
  }
}

interface PendingEdit {
  name?: string
  summary?: string
  description?: string
  translations?: ModTranslations
  game?: 'all' | 'adofai' | 'rhythm-doctor' | 'dancing-line'
  games?: string[]
  categories?: Array<'ui' | 'gameplay' | 'utility' | 'visuals' | 'library'>
  logo?: string
  sourceUrl?: string
  communityUrl?: string
  dependencies?: string[]
  createdAt: string
}

interface ModItem {
  _id: string
  name: string
  slug: string
  summary: string
  description?: string
  translations?: ModTranslations
  game: 'all' | 'adofai' | 'rhythm-doctor' | 'dancing-line'
  games?: string[]
  categories: Array<'ui' | 'gameplay' | 'utility' | 'visuals' | 'library'>
  authorId: CreatorUser | null
  organization?: { name: string } | null
  isApproved: boolean
  createdAt: string
  versions: ModVersion[]
  pendingEdit?: PendingEdit | null
  logo?: string
  sourceUrl?: string
  communityUrl?: string
  dependencies?: string[]
}

interface UserItem {
  _id: string
  discordId: string
  username: string
  globalName?: string
  avatar?: string
  isVerifiedDeveloper: boolean
  isAdmin: boolean
  isBot?: boolean
  botOwner?: { _id: string; username: string; globalName?: string; avatar?: string } | null
}

// Tab Data
const pendingMods = ref<ModItem[]>([])
const pendingVersions = ref<PendingVersion[]>([])
const pendingEdits = ref<ModItem[]>([])
// Discord notification choice per pending mod or version id; unset means the default (ping)
const notifyModes = ref<Record<string, NotifyMode>>({})
const users = ref<UserItem[]>([])
const userSearchQuery = ref('')

// Pagination states for users
const userCurrentPage = ref(1)
const userTotalPages = ref(1)
const totalUsers = ref(0)

const fetchData = async () => {
  if (!user.value || !user.value.isAdmin) return
  loadingData.value = true
  try {
    // Fetch pending list
    const pendingRes = await $fetch<{ pendingMods: ModItem[]; pendingVersions: PendingVersion[]; pendingEdits: ModItem[] }>('/api/admin/pending')
    pendingMods.value = pendingRes.pendingMods || []
    pendingVersions.value = pendingRes.pendingVersions || []
    pendingEdits.value = pendingRes.pendingEdits || []

    // Fetch users
    await Promise.all([fetchUsersList(), fetchOrgs()])
  } catch (e) {
    console.error('Failed to load admin panel data:', e)
  } finally {
    loadingData.value = false
  }
}

const fetchUsersList = async () => {
  try {
    const params: Record<string, string> = {
      page: String(userCurrentPage.value),
      limit: '20'
    }
    if (userSearchQuery.value.trim().length > 0) {
      params.search = userSearchQuery.value
    }
    const userRes = await $fetch<{ users: UserItem[]; pagination?: { total: number; page: number; limit: number; totalPages: number } }>('/api/admin/users', { params })
    users.value = userRes.users || []
    if (userRes.pagination) {
      totalUsers.value = userRes.pagination.total
      userTotalPages.value = userRes.pagination.totalPages
      userCurrentPage.value = userRes.pagination.page
    } else {
      totalUsers.value = users.value.length
      userTotalPages.value = 1
    }
  } catch (e) {
    console.error('Failed to fetch users:', e)
  }
}

const changeUserPage = (page: number) => {
  if (page < 1 || page > userTotalPages.value) return
  userCurrentPage.value = page
  fetchUsersList()
}

const visibleUserPages = computed(() => {
  const range = []
  const maxVisible = 5
  let start = Math.max(1, userCurrentPage.value - Math.floor(maxVisible / 2))
  const end = Math.min(userTotalPages.value, start + maxVisible - 1)

  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1)
  }

  for (let i = start; i <= end; i++) {
    range.push(i)
  }
  return range
})

let userSearchTimeout: ReturnType<typeof setTimeout> | null = null
const debouncedUserSearch = () => {
  clearTimeout(userSearchTimeout || undefined)
  userSearchTimeout = setTimeout(() => {
    userCurrentPage.value = 1
    fetchUsersList()
  }, 300)
}

const approveMod = async (modId: string) => {
  try {
    await $fetch('/api/admin/approve-mod', {
      method: 'POST',
      body: { modId, notify: notifyModes.value[modId] }
    })
    // Reload data
    await fetchData()
  } catch (e) {
    console.error('Failed to approve mod:', e)
    alert('Approval failed.')
  }
}

const rejectMod = async (modId: string) => {
  const reason = prompt(t('admin.reject_reason_prompt') || 'Please enter the rejection reason:')
  if (reason === null) return // Canceled
  try {
    await $fetch('/api/admin/reject-mod', {
      method: 'POST',
      body: { modId, reason }
    })
    // Reload data
    await fetchData()
  } catch (e) {
    console.error('Failed to reject mod:', e)
    alert('Rejection failed.')
  }
}

const approveVersion = async (modId: string, versionId: string) => {
  try {
    await $fetch('/api/admin/approve-version', {
      method: 'POST',
      body: { modId, versionId, notify: notifyModes.value[versionId] }
    })
    // Reload data
    await fetchData()
  } catch (e) {
    console.error('Failed to approve update:', e)
    alert('Approval failed.')
  }
}

const rejectVersion = async (modId: string, versionId: string) => {
  const reason = prompt(t('admin.reject_reason_prompt') || 'Please enter the rejection reason:')
  if (reason === null) return // Canceled
  try {
    await $fetch('/api/admin/reject-version', {
      method: 'POST',
      body: { modId, versionId, reason }
    })
    // Reload data
    await fetchData()
  } catch (e) {
    console.error('Failed to reject version:', e)
    alert('Rejection failed.')
  }
}

// Role changes are confirmed by typing the username (RoleDialog)
const ROLE_ICONS: Record<UserRole, string> = {
  member: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  developer: 'M20 6 9 17l-5-5',
  admin: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z'
}
const roleLabel = (role: UserRole) => t(ROLE_LABELS[role])
const roleChange = ref<{ user: UserItem; role: UserRole } | null>(null)

const askRole = (target: UserItem, role: UserRole) => {
  if (role !== roleOf(target)) roleChange.value = { user: target, role }
}

const onRoleChanged = (role: UserRole) => {
  if (!roleChange.value) return
  roleChange.value.user.isAdmin = role === 'admin'
  roleChange.value.user.isVerifiedDeveloper = role !== 'member'
}

const approveEdit = async (modId: string) => {
  try {
    await $fetch('/api/admin/approve-edit', {
      method: 'POST',
      body: { modId }
    })
    await fetchData()
  } catch (e) {
    console.error('Failed to approve edits:', e)
    alert('Approval failed.')
  }
}

const rejectEdit = async (modId: string) => {
  const reason = prompt(t('admin.reject_reason_prompt') || 'Please enter the rejection reason:')
  if (reason === null) return // Canceled
  try {
    await $fetch('/api/admin/reject-edit', {
      method: 'POST',
      body: { modId, reason }
    })
    await fetchData()
  } catch (e) {
    console.error('Failed to reject edits:', e)
    alert('Rejection failed.')
  }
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

const getCategoryLabelOnly = (val: string) => {
  if (val === 'ui') return t('categories.ui')
  if (val === 'gameplay') return t('categories.gameplay')
  if (val === 'utility') return t('categories.utility')
  if (val === 'visuals') return t('categories.visuals')
  if (val === 'library') return t('categories.library')
  return val
}

const translationText = (entry?: ModTranslation) => [entry?.summary, entry?.description].filter(Boolean).join('\n\n')

const changedTranslationLocales = (mod: { translations?: ModTranslations; pendingEdit?: { translations?: ModTranslations } | null }) =>
  SITE_LOCALES.filter((l) => translationText(mod.translations?.[l.id]) !== translationText(mod.pendingEdit?.translations?.[l.id]))

const gamesOf = (mod: { game: string; games?: string[] }) => mod.games?.length ? mod.games : [mod.game]

const proposedGames = (mod: { game: string; games?: string[]; pendingEdit?: { game?: string; games?: string[] } | null }) => {
  const edit = mod.pendingEdit
  if (edit?.games?.length) return edit.games
  if (edit?.game) return [edit.game]
  return gamesOf(mod)
}

const pendingGamesChanged = (mod: { game: string; games?: string[]; pendingEdit?: { game?: string; games?: string[] } | null }) =>
  proposedGames(mod).join(',') !== gamesOf(mod).join(',')

const getGameLabel = (game: string) => t(gameLabelKey(game))

const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleString()
}

// Auth may still be resolving on a direct page load; act once it settles
watch(authLoading, async (isLoading) => {
  if (isLoading) return
  if (!user.value || !user.value.isAdmin) {
    navigateTo('/')
  } else {
    await fetchData()
  }
}, { immediate: true })
</script>

<style scoped>
h1, h2, h3, .page-title {
  overflow-wrap: break-word;
  min-width: 0;
}

.admin {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.state-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-3xl) 0;
  color: var(--text-secondary);
}

.num {
  font-variant-numeric: tabular-nums;
}

/* Tabs */
.admin-tabs {
  scrollbar-width: none;
}

.admin-tabs::-webkit-scrollbar {
  display: none;
}

.tab-count {
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--text-tertiary);
  font-size: var(--text-compact);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.tab-count.alert {
  background: var(--accent-soft);
  color: var(--accent);
}

.pane {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

/* Review entries (hairline rows, zero nested card cages) */
.review-entry {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg) 0;
}

.review-head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-md);
}

.review-logo {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.review-logo img,
.review-logo span {
  width: 100%;
  height: 100%;
}

.review-logo img {
  display: block;
  object-fit: cover;
}

.review-logo span {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--text-heading);
  font-weight: 800;
  color: var(--text);
}

.review-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.review-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-sm);
  min-width: 0;
}

.review-title {
  margin: 0;
  font-size: var(--text-body);
  font-weight: 700;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.review-title-link {
  color: var(--text);
  text-decoration: none;
  transition: color var(--dur-fast) var(--ease-out);
}

.review-title-link:hover {
  color: var(--accent);
}

.review-slug {
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  overflow-wrap: anywhere;
}

.review-meta {
  color: var(--text-tertiary);
}

.review-meta-user {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  min-width: 0;
}

.review-actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.review-actions .review-notify {
  width: 210px;
}

.review-summary {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-body);
  line-height: 1.55;
  max-width: 65ch;
}

.btn-approve {
  background: var(--success-soft);
  border-color: var(--success-border);
  color: var(--success);
}

.btn-approve:hover:not(:disabled) {
  background: var(--success);
  border-color: var(--success);
  color: var(--accent-ink);
}

/* Release info (surface-tinted, no card-in-card border) */
.release-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-md);
  background: var(--bg-elev);
  border-left: 2px solid var(--border-strong);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  font-size: var(--text-sm);
}

.release-row {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-2xs) var(--space-sm);
  min-width: 0;
}

.release-label {
  flex-shrink: 0;
  color: var(--text-secondary);
  font-weight: 600;
}

.release-link {
  min-width: 0;
  color: var(--accent);
  text-decoration: none;
  word-break: break-all;
}

.release-link:hover {
  text-decoration: underline;
}

.release-details summary,
.diff-desc summary {
  width: fit-content;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.release-details summary:hover,
.diff-desc summary:hover {
  color: var(--text);
}

.release-changelog {
  margin: var(--space-xs) 0 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-width: 65ch;
}

.review-foot {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  min-width: 0;
}

.review-foot-actions {
  justify-content: flex-end;
  flex-wrap: wrap;
  padding-top: var(--space-xs);
}

.review-foot-name {
  color: var(--text-secondary);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.avatar-xs {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: 50%;
  object-fit: cover;
}

/* Diff (clean hairline table with subtle tint, no nested card box) */
.diff {
  display: flex;
  flex-direction: column;
  background: var(--bg-elev);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.diff-row {
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-md);
  align-items: center;
  padding: var(--space-sm) var(--space-md);
  font-size: var(--text-sm);
  border-top: var(--rule-hair) solid var(--border);
}

.diff-header {
  border-top: none;
  padding-top: var(--space-xs);
  padding-bottom: var(--space-xs);
  background: var(--surface);
  color: var(--text-tertiary);
  font-size: var(--text-compact);
  font-weight: 600;
}

.diff-label {
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  font-weight: 600;
}

.diff-old {
  color: var(--text-tertiary);
  text-decoration: line-through;
  text-decoration-color: var(--danger);
  overflow-wrap: anywhere;
}

.diff-old-plain {
  text-decoration: none;
}

.diff-new {
  color: var(--accent);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.diff-url {
  word-break: break-all;
}

.diff-logo {
  display: flex;
  align-items: center;
  text-decoration: none;
}

.diff-logo-img {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  border: var(--rule-hair) solid var(--border);
  object-fit: cover;
}

.diff-old .diff-logo-img {
  opacity: 0.55;
}

.diff-new .diff-logo-img {
  border-color: var(--accent-border);
}

.diff-empty {
  color: var(--text-tertiary);
}

.diff-removed,
.diff-new.diff-removed {
  color: var(--danger);
}

.diff-desc {
  padding: var(--space-sm) var(--space-md);
  border-top: var(--rule-hair) solid var(--border);
  font-size: var(--text-sm);
}

.diff-desc-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}

.diff-desc-box {
  max-height: 220px;
  overflow-y: auto;
  padding: var(--space-sm);
  border-radius: var(--radius-xs);
  font-size: var(--text-sm);
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.diff-desc-box::before {
  content: attr(data-label);
  display: block;
  margin-bottom: var(--space-xs);
  font-size: var(--text-compact);
  font-weight: 600;
}

.diff-desc-old {
  background: var(--bg);
  border-left: 2px solid var(--border-strong);
  color: var(--text-tertiary);
}

.diff-desc-new {
  background: var(--accent-soft);
  border-left: 2px solid var(--accent);
  color: var(--text);
}

.diff-desc-new::before {
  color: var(--accent);
}

/* Users */
.users-toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.search-field {
  position: relative;
  width: 100%;
  max-width: 420px;
}

.search-field input {
  width: 100%;
  padding-left: 40px;
}

.search-icon {
  position: absolute;
  left: 13px;
  top: 50%;
  width: 16px;
  height: 16px;
  transform: translateY(-50%);
  color: var(--text-tertiary);
  pointer-events: none;
}

.user-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-sm) var(--space-sm);
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--surface);
}

.user-names {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.user-global {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 6px;
  font-size: var(--text-body);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-you {
  font-weight: 400;
  color: var(--text-tertiary);
}

.user-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px var(--space-sm);
  color: var(--text-tertiary);
  font-size: var(--text-sm);
}

.user-id {
  font-size: var(--text-compact);
}

/* Same height as the Bot mark beside it */
.user-badge {
  height: 22px;
}

/* Role picker, or the link to the bots page: one size */
.user-control {
  width: 200px;
  height: 38px;
}

.role-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--text-tertiary);
}

.role-icon.is-developer {
  color: var(--success);
}

.role-icon.is-admin {
  color: var(--accent);
}

/* Access denied */
.denied {
  width: 100%;
  max-width: 480px;
  margin: var(--space-xl) auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  text-align: center;
}

.denied svg {
  width: 40px;
  height: 40px;
  color: var(--text-tertiary);
}

.denied h2,
.denied p {
  margin: 0;
}

.denied p {
  margin-bottom: var(--space-xs);
  color: var(--text-secondary);
}

@media (max-width: 640px) {
  .user-row {
    grid-template-columns: 40px minmax(0, 1fr);
    row-gap: var(--space-sm);
  }
  .user-control {
    grid-column: 2;
  }
}

@media (max-width: 720px) {
  .review-head {
    flex-wrap: wrap;
  }
  .review-info {
    flex-basis: calc(100% - 64px);
  }
  .review-actions {
    width: 100%;
    flex-wrap: wrap;
  }
  .review-actions .review-notify {
    width: 100%;
  }
  .review-actions .btn {
    flex: 1;
  }
  .diff-header {
    display: none;
  }
  .diff-row {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-xs);
  }
  .diff-old::before,
  .diff-new::before {
    content: attr(data-label) ': ';
    color: var(--text-tertiary);
    font-size: var(--text-compact);
    font-weight: 600;
    text-decoration: none;
    display: inline-block;
    white-space: pre;
    margin-right: var(--space-2xs);
  }
  .diff-desc-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .review-foot-actions .btn {
    flex: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .review-title-link {
    transition: none;
  }
}
</style>
