<template>
  <div v-if="loading" class="detail-loading-state">
    <div class="spinner" />
    <p>{{ t('loading') }}</p>
  </div>

  <div v-else-if="mod" class="mod-page">
    <!-- Edge-style "try NeoUMM" banner on UMMBridge, which NeoUMM supersedes; backdrop follows neoumm.modlist.org -->
    <aside v-if="isUmmBridge && !neoummBannerClosed" class="neoumm-banner">
      <svg class="neoumm-banner-logo" aria-hidden="true" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#161618" /><rect x="0.75" y="0.75" width="30.5" height="30.5" rx="6.25" fill="none" stroke="#2B2B30" stroke-width="1.5" /><path d="M9.5 23V9h3.2l6.6 9.3V9h3.2v14h-3.1l-6.7-9.4V23H9.5z" fill="#7CD6A0" /></svg>
      <img class="neoumm-banner-shot" src="/images/neoumm-mods.webp" alt="" width="1920" height="1200" loading="lazy">
      <div class="neoumm-banner-body">
        <p class="neoumm-banner-title">{{ t('mod.neoumm_banner.title') }}</p>
        <a href="https://neoumm.modlist.org" target="_blank" rel="noopener" class="neoumm-banner-cta">{{ t('home.get_app') }}</a>
      </div>
      <button type="button" class="neoumm-banner-close" :aria-label="t('mod.neoumm_banner.close')" @click="neoummBannerClosed = true">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
    </aside>

    <!-- Status callouts -->
    <div v-if="!mod.isApproved && mod.rejectionReason" class="callout callout-danger">
      <svg aria-hidden="true" class="callout-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="m15 9-6 6M9 9l6 6" /></svg>
      <span>{{ t('mod.rejection_reason_banner', { reason: mod.rejectionReason }) }}</span>
    </div>
    <div v-else-if="!mod.isApproved" class="callout callout-info">
      <svg aria-hidden="true" class="callout-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      <span>{{ t('mod.details.pending_notice') }}</span>
    </div>

    <div v-if="mod.editRejectionReason" class="callout callout-danger">
      <svg aria-hidden="true" class="callout-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="m15 9-6 6M9 9l6 6" /></svg>
      <span>{{ t('mod.edit_rejection_reason_banner', { reason: mod.editRejectionReason }) }}</span>
    </div>

    <!-- Pending Edit Banner (Only for owners/collabs/admins) -->
    <div v-if="mod.pendingEdit && isEditable" class="callout callout-warning pending-edit-callout">
      <svg aria-hidden="true" class="callout-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" /></svg>
      <span class="callout-text">{{ t('mod.details.pending_edit_banner') }}</span>
      <UIToggle
        v-model="showPreviewMode"
        :default-value="false"
        :label="t('mod.details.preview_changes')"
        class="preview-toggle"
      />
    </div>

    <!-- Editorial Counter Header -->
    <header class="mod-header" :data-vt-mod="mod.slug" :style="modTransitionStyle(mod.slug, 'card')">
      <div class="mod-logo" data-vt-role="logo" :style="modTransitionStyle(mod.slug, 'logo')">
        <img v-if="activeLogo" :src="activeLogo" :alt="activeName">
        <span v-else :style="fallbackGradientStyle">{{ activeName ? activeName.charAt(0).toUpperCase() : 'M' }}</span>
      </div>

      <div class="mod-identity">
        <div class="mod-title-row">
          <h1 class="mod-title" data-vt-role="title" tabindex="-1" :style="modTransitionStyle(mod.slug, 'title')">{{ activeName }}</h1>
          <span v-if="mod.isFeatured" class="status-pill badge-featured">{{ t('sort.featured', 'Featured') }}</span>
          <span v-if="!mod.isApproved" class="status-pill badge-pending">{{ t('mod.details.pending_approval') }}</span>
        </div>

        <p class="mod-summary">{{ shownSummary }}</p>

        <div class="mod-creators">
          <NuxtLink
            v-if="mod.organization"
            :to="`/orgs/${mod.organization.slug}`"
            class="creator-link creator-link-org"
            @focusin="prefetchRoute(`/orgs/${mod.organization.slug}`)"
            @pointerdown="prefetchRoute(`/orgs/${mod.organization.slug}`)"
          >
            <OrgAvatar :name="mod.organization.name" :logo="mod.organization.logo" :size="22" />
            <span class="creator-name">{{ mod.organization.name }}</span>
          </NuxtLink>
          <span v-if="!mod.organization" class="creator-link">
            <img :src="mod.authorId?.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
            <span class="creator-name">{{ mod.authorId?.globalName || mod.authorId?.username }}</span>
            <BotMark v-if="mod.authorId?.isBot" :owner="mod.authorId?.botOwner" />
            <VerifiedMark v-if="mod.authorId?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
          </span>
          <span v-for="c in outsideCollaborators" :key="c._id" class="creator-link">
            <img :src="c.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
            <span class="creator-name">{{ c.globalName || c.username }}</span>
            <BotMark v-if="c.isBot" :owner="c.botOwner" />
            <VerifiedMark v-if="c.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
          </span>
        </div>

        <div class="meta-row mod-taxonomy">
          <span class="taxonomy-games">{{ activeGames.map(getGameLabel).join(', ') }}</span>
          <template v-if="activeCategories.length > 0">
            <span class="meta-sep" aria-hidden="true">/</span>
            <span class="taxonomy-cats">{{ activeCategories.map(getCategoryLabel).join(', ') }}</span>
          </template>
        </div>
      </div>

      <div class="surface-panel mod-counter">
        <button
          v-if="latestVersion"
          type="button"
          class="btn btn-primary btn-lg download-btn"
          @click="triggerDownloadModal(`/api/mods/${mod.slug}/download`)"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
          <span>{{ t('mod.details.download') }}</span>
          <span class="download-btn-version">v{{ latestVersion.version }}</span>
        </button>

        <button
          v-if="latestBetaVersion"
          type="button"
          class="btn btn-secondary download-btn beta-btn"
          @click="triggerDownloadModal(`/api/mods/${mod.slug}/download?beta=true`)"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
          <span class="num">v{{ latestBetaVersion.version }}</span>
          <span class="status-pill badge-beta">{{ t('mod.details.beta') }}</span>
        </button>

        <p v-if="!latestVersion && !latestBetaVersion" class="no-downloads">{{ t('mod.details.no_downloads') }}</p>

        <div class="counter-meta">
          <span class="counter-figure">
            <strong class="num">{{ mod.downloads.toLocaleString('en-US') }}</strong>
            <span>{{ t('mod.details.downloads_label') }}</span>
          </span>
          <span v-if="latestVersion?.availablePlatforms?.length" class="counter-platforms">
            {{ latestVersion.availablePlatforms.map(getPlatformLabel).join(', ') }}
          </span>
        </div>

        <div v-if="isEditable" class="editor-actions">
          <NuxtLink :to="`/edit/${mod.slug}`" class="btn btn-ghost btn-sm">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
            {{ t('mod.details.edit') }}
          </NuxtLink>
          <a href="#submit-update" class="btn btn-ghost btn-sm">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14" /></svg>
            {{ t('mod.details.update') }}
          </a>
        </div>
      </div>
    </header>

    <div class="mod-layout" :class="{ 'has-admin': user?.isAdmin }">
      <div class="mod-main">
        <!-- Description -->
        <section class="mod-section">
          <div class="section-head">
            <h2 class="section-title">{{ t('mod.details.about') }}</h2>
            <div v-if="availableTranslations.length > 0" class="segmented" role="tablist">
              <button
                type="button"
                role="tab"
                class="segmented-item"
                :class="{ active: shownLang === 'default' }"
                :aria-selected="shownLang === 'default'"
                @click="descriptionLang = 'default'"
              >
                {{ t('mod.details.original_language') }}
              </button>
              <button
                v-for="lang in availableTranslations"
                :key="lang.id"
                type="button"
                role="tab"
                class="segmented-item"
                :class="{ active: shownLang === lang.id }"
                :aria-selected="shownLang === lang.id"
                @click="descriptionLang = lang.id"
              >
                {{ lang.label }}
              </button>
            </div>
          </div>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="markdown-body" v-html="renderedDescription" />
        </section>

        <!-- Version History -->
        <section class="mod-section">
          <div class="section-head">
            <h2 class="section-title">
              {{ t('mod.details.versions') }}
              <span v-if="branchVersions.length" class="section-count num">{{ branchVersions.length }}</span>
            </h2>
          </div>

          <div v-if="mod.branches?.length > 1 || isEditable" class="branch-bar">
            <div ref="branchTabs" class="tab-bar" role="tablist">
              <template v-for="b in mod.branches" :key="b._id">
                <BranchNameField
                  v-if="branchEdit === b._id"
                  :initial="b.name"
                  :busy="branchBusy"
                  :submit-label="t('update.save_edit')"
                  @save="renameBranch"
                  @cancel="closeBranchEdit"
                />
                <span v-else class="branch-tab" role="presentation">
                  <button
                    type="button"
                    role="tab"
                    class="tab-item"
                    :class="{ active: b._id === selectedBranchId }"
                    :aria-selected="b._id === selectedBranchId"
                    @click="selectBranch(b._id)"
                    @dblclick="openBranchEdit(b._id)"
                  >
                    <span>{{ b.name }}</span>
                    <span v-if="b.isDefault" class="branch-default-note">({{ t('branch.default') }})</span>
                    <span v-if="b.isBeta" class="status-pill badge-beta">{{ t('branch.default_beta') }}</span>
                  </button>
                  <button
                    v-if="isEditable && b._id === selectedBranchId"
                    v-tooltip="t('branch.rename')"
                    type="button"
                    class="btn btn-ghost btn-icon branch-rename"
                    :aria-label="t('branch.rename')"
                    @click="openBranchEdit(b._id)"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                  </button>
                </span>
              </template>
              <BranchNameField
                v-if="branchEdit === NEW_BRANCH"
                :busy="branchBusy"
                :submit-label="t('branch.new')"
                @save="createBranch"
                @cancel="closeBranchEdit"
              />
              <button v-else-if="isEditable" type="button" class="tab-item branch-add" @click="openBranchEdit(NEW_BRANCH)">
                + {{ t('branch.new') }}
              </button>
            </div>

            <p v-if="branchError" class="branch-error" role="alert">{{ branchError }}</p>

            <div v-if="isEditable && selectedBranch && mod.branches.length > 1" class="branch-actions">
              <button v-if="!selectedBranch.isDefault" type="button" class="btn btn-ghost btn-sm" @click="updateBranch({ isDefault: true })">{{ t('branch.make_default') }}</button>
              <button v-if="!selectedBranch.isDefault && !selectedBranch.isBeta" type="button" class="btn btn-ghost btn-sm" @click="updateBranch({ isBeta: true })">{{ t('branch.make_beta') }}</button>
              <button v-if="selectedBranch.isBeta" type="button" class="btn btn-ghost btn-sm" @click="updateBranch({ isBeta: false })">{{ t('branch.unset_beta') }}</button>
              <div class="branch-sync-control">
                <span class="branch-sync-label">{{ t('branch.sync_with') }}</span>
                <UIDropdown
                  :model-value="selectedBranch.syncedBranchId || ''"
                  default-value=""
                  :values="syncTargetIds"
                  :display="syncTargetLabel"
                  :aria-label="t('branch.sync_with')"
                  disable-reset
                  @update:model-value="(id) => updateBranch({ syncedBranchId: id || null })"
                />
              </div>
              <button v-if="!selectedBranch.isDefault" type="button" class="btn btn-danger-outline btn-sm" @click="deleteBranch">{{ t('branch.delete') }}</button>
            </div>

            <p v-if="selectedBranchSyncedFrom" class="branch-description">
              {{ t('branch.sync_note', { name: selectedBranchSyncedFrom.name }) }}
            </p>
            <p v-if="selectedBranch?.description" class="branch-description">{{ selectedBranch.description }}</p>
          </div>

          <p v-if="branchVersions.length === 0" class="no-downloads">{{ t('branch.empty') }}</p>

          <div v-else class="rule-list versions-list">
            <div
              v-for="(ver, idx) in paginatedVersions"
              :key="ver._id"
              class="rule-row rule-row-interactive version-row"
              :class="{ pending: !ver.isApproved, editing: editingVersionId === ver._id }"
            >
              <div class="version-head">
                <div class="version-main">
                  <div class="version-title">
                    <span class="version-number num">v{{ ver.version }}</span>
                    <span v-if="ver.branchId !== selectedBranchId" class="status-pill branch-synced-pill">{{ t('branch.synced_from', { name: branchName(ver.branchId) }) }}</span>
                    <span v-if="ver.isBeta" class="status-pill badge-beta">{{ t('mod.details.beta') }}</span>
                    <span v-if="!ver.isApproved" class="status-pill badge-pending">{{ t('mod.details.pending_approval') }}</span>
                  </div>

                  <div class="meta-row version-meta">
                    <span v-if="ver.gameVersion" v-tooltip="t('mod.details.game_version_label')" class="version-meta-item num">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="3" /><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01" /></svg>
                      {{ ver.gameVersion }}
                    </span>
                    <span class="version-meta-item num">{{ formatDate(ver.createdAt) }}</span>
                    <span class="version-meta-item">
                      {{ t('mod.details.submitted_by', { user: 'USER_PLACEHOLDER' }).split('USER_PLACEHOLDER')[0] }}<span class="version-submitter">{{ ver.submittedBy?.globalName || ver.submittedBy?.username || 'Unknown' }}<BotMark v-if="ver.submittedBy?.isBot" :owner="ver.submittedBy?.botOwner" /><VerifiedMark v-if="ver.submittedBy?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" /></span>{{ t('mod.details.submitted_by', { user: 'USER_PLACEHOLDER' }).split('USER_PLACEHOLDER')[1] }}
                    </span>
                    <template v-if="ver.availablePlatforms?.length">
                      <span class="meta-sep" aria-hidden="true">&middot;</span>
                      <span class="version-meta-text">{{ ver.availablePlatforms.map(getPlatformLabel).join(', ') }}</span>
                    </template>
                    <template v-if="ver.availableLoaders?.length">
                      <span class="meta-sep" aria-hidden="true">&middot;</span>
                      <span class="version-meta-loader">{{ ver.availableLoaders.map(loaderLabel).join(', ') }}</span>
                    </template>
                  </div>
                </div>

                <div class="version-actions">
                  <button
                    v-if="isEditable && ver.branchId === selectedBranchId"
                    type="button"
                    class="btn btn-ghost btn-sm"
                    @click="startEditVersion(ver)"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                    {{ t('mod.details.edit_version') }}
                  </button>
                  <button
                    v-if="!ver.isApproved && isEditable && ver.branchId === selectedBranchId"
                    type="button"
                    class="btn btn-danger-outline btn-sm"
                    @click="deleteVersion(ver._id)"
                  >
                    {{ t('mod.details.delete_version') }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    @click="triggerDownloadModal(`/api/mods/${mod.slug}/download?version=${encodeURIComponent(ver.version)}&branch=${ver.branchId}`)"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
                    {{ t('mod.details.download') }}
                  </button>
                </div>
              </div>

              <div v-if="(ver.files?.length ?? 0) > 1" class="version-file-list">
                <button
                  v-for="f in ver.files"
                  :key="f.index"
                  type="button"
                  class="version-file"
                  @click="triggerDownloadModal(`/api/mods/${mod.slug}/download?version=${encodeURIComponent(ver.version)}&branch=${ver.branchId}&file=${f.index}`)"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 12-4-4m4 4 4-4M2 17l.62 2.48A2 2 0 0 0 4.56 21h14.88a2 2 0 0 0 1.94-1.52L22 17" /></svg>
                  {{ fileLabel(f) }}
                </button>
              </div>

              <div v-if="!ver.isApproved && ver.rejectionReason" class="callout callout-danger">
                <span><strong>{{ t('mod.details.rejection_reason_label') || 'Rejection Reason:' }}</strong> {{ ver.rejectionReason }}</span>
              </div>

              <details v-if="ver.changelog" class="version-changelog" :open="versionPage === 1 && idx === 0">
                <summary>{{ t('mod.details.changelog') }}</summary>
                <!-- eslint-disable-next-line vue/no-v-html -->
                <div class="markdown-body changelog-body" v-html="renderChangelog(ver.changelog)" />
              </details>
            </div>
          </div>

          <!-- Versions Pagination -->
          <div v-if="totalVersionPages > 1" class="pagination-container">
            <button
              type="button"
              class="pagination-btn"
              :disabled="versionPage === 1"
              @click="changeVersionPage(versionPage - 1)"
            >
              {{ t('pagination.prev') }}
            </button>
            <div class="pagination-pages">
              <button
                v-for="p in visibleVersionPages"
                :key="p"
                type="button"
                class="pagination-page-btn"
                :class="{ active: p === versionPage }"
                @click="changeVersionPage(p)"
              >
                {{ p }}
              </button>
            </div>
            <button
              type="button"
              class="pagination-btn"
              :disabled="versionPage === totalVersionPages"
              @click="changeVersionPage(versionPage + 1)"
            >
              {{ t('pagination.next') }}
            </button>
          </div>
        </section>

        <!-- Submit Update (Author / Collab only) -->
        <section v-if="isEditable" id="submit-update" class="mod-section">
          <div class="section-head">
            <h2 class="section-title">
              {{ editingVersion ? t('update.edit_title', { version: editingVersion.version }) : t('update.title') }}
            </h2>
            <button v-if="editingVersion" type="button" class="btn btn-ghost btn-sm" @click="cancelEditVersion">
              {{ t('update.cancel_edit') }}
            </button>
          </div>

          <div v-if="editingVersion && editingVersion.isApproved && !(user?.isVerifiedDeveloper || user?.isAdmin)" class="callout callout-warning form-message">
            {{ t('update.edit_review_notice') }}
          </div>

          <form class="update-form" @submit.prevent="submitUpdate">
            <div class="form-row">
              <div class="form-group">
                <label for="new-version">{{ t('update.version') }}</label>
                <input
                  id="new-version"
                  v-model="updateForm.version"
                  type="text"
                  :placeholder="t('submit.version_placeholder')"
                  required
                >
              </div>

              <div class="form-group">
                <label>{{ t('branch.label') }}</label>
                <UIDropdown
                  v-model="updateForm.branchId"
                  :default-value="mod.defaultBranchId"
                  :values="mod.branches.map((b) => b._id)"
                  :display="branchLabel"
                  disable-reset
                />
              </div>
            </div>

            <div class="form-group">
              <VersionFilesInput v-model="updateForm.files" />
            </div>

            <div class="form-group">
              <label for="new-changelog">{{ t('submit.changelog') }}</label>
              <textarea
                id="new-changelog"
                v-model="updateForm.changelog"
                rows="4"
                :placeholder="t('update.changelog_placeholder')"
              />
            </div>

            <div v-if="!editingVersion && (user?.isVerifiedDeveloper || user?.isAdmin)" class="form-group">
              <label>{{ t('notify.label') }}</label>
              <NotifyDropdown v-model="updateNotify" />
              <span class="form-help-text">{{ t('notify.help') }}</span>
            </div>

            <div v-if="formError" class="callout callout-danger form-message">
              {{ formError }}
            </div>
            <div v-if="formSuccess" class="callout callout-success form-message">
              {{ formSuccess }}
            </div>

            <button type="submit" class="btn btn-primary submit-update-btn" :disabled="submittingUpdate">
              <span v-if="submittingUpdate" class="spinner btn-spinner" />
              {{ submittingUpdate ? t('update.submitting') : editingVersion ? t('update.save_edit') : t('update.submit') }}
            </button>
          </form>
        </section>
      </div>

      <!-- Admin Controls Panel (Only Admins) -->
      <section v-if="user?.isAdmin" class="admin-panel">
        <h3 class="rail-title admin-title">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /></svg>
          {{ t('admin.controls') }}
        </h3>
        <div class="admin-buttons">
          <button
            v-if="mod.isApproved"
            type="button"
            class="btn btn-sm"
            :class="mod.isFeatured ? 'btn-secondary' : 'btn-primary'"
            @click="adminToggleFeatured"
          >
            {{ mod.isFeatured ? t('admin.unfeature_mod', 'Unfeature Mod') : t('admin.feature_mod', 'Feature Mod') }}
          </button>
          <NotifyDropdown v-if="!mod.isApproved" v-model="approveNotify" />
          <button v-if="!mod.isApproved" type="button" class="btn btn-sm btn-success" @click="adminApprove">
            {{ t('admin.approve_mod') }}
          </button>
          <button v-if="!mod.isApproved" type="button" class="btn btn-sm btn-danger-outline" @click="adminReject">
            {{ t('admin.reject_mod') }}
          </button>
          <button v-if="mod.isApproved" type="button" class="btn btn-sm btn-danger-outline" @click="adminUnapprove">
            {{ t('admin.unapprove_mod') }}
          </button>
          <button type="button" class="btn btn-sm btn-danger" @click="adminDelete">
            {{ t('admin.delete_mod') }}
          </button>
        </div>
      </section>

      <!-- Editorial Metadata Rail -->
      <aside class="mod-sidebar">
        <section class="rail-section">
          <h3 class="rail-title">{{ t('mod.details.info') }}</h3>
          <dl class="info-list">
            <div class="info-row">
              <dt>{{ t('mod.details.game') }}</dt>
              <dd>{{ activeGames.map(getGameLabel).join(', ') }}</dd>
            </div>
            <div v-if="activeCategories.length > 0" class="info-row">
              <dt>{{ t('mod.details.categories') }}</dt>
              <dd>{{ activeCategories.map(getCategoryLabel).join(', ') }}</dd>
            </div>
            <div class="info-row">
              <dt>{{ t('mod.details.downloads_label') }}</dt>
              <dd class="num">{{ mod.downloads.toLocaleString('en-US') }}</dd>
            </div>
            <div v-if="latestVersion || latestBetaVersion" class="info-row">
              <dt>{{ t('mod.details.latest_version') }}</dt>
              <dd class="num">v{{ (latestVersion || latestBetaVersion)?.version }}</dd>
            </div>
            <div v-if="latestVersion || latestBetaVersion" class="info-row">
              <dt>{{ t('mod.details.updated') }}</dt>
              <dd class="num">{{ formatDate((latestVersion || latestBetaVersion)?.createdAt || '') }}</dd>
            </div>
            <div v-if="latestVersion?.gameVersion" class="info-row">
              <dt>{{ t('mod.details.game_version_label') }}</dt>
              <dd class="num">{{ latestVersion.gameVersion }}</dd>
            </div>
          </dl>
        </section>

        <section v-if="(activeSourceUrl && sourceInfo) || (activeCommunityUrl && communityInfo)" class="rail-section">
          <h3 class="rail-title">{{ t('mod.details.links') }}</h3>
          <div class="link-list">
            <!-- Source Code Link -->
            <a
              v-if="activeSourceUrl && sourceInfo"
              :href="activeSourceUrl"
              target="_blank"
              rel="noopener"
              class="side-link"
            >
              <!-- GitHub Icon -->
              <svg v-if="sourceInfo?.type === 'github'" aria-hidden="true" class="side-link-icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
              <!-- GitLab Icon -->
              <svg v-else-if="sourceInfo?.type === 'gitlab'" aria-hidden="true" class="side-link-icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M23.953 13.072l-1.653-5.09a.908.908 0 0 0-.317-.417.92.92 0 0 0-.52-.108.932.932 0 0 0-.486.205.918.918 0 0 0-.275.428L18.42 15.02H5.58L3.298 7.973a.918.918 0 0 0-.275-.428.932.932 0 0 0-.486-.205.92.92 0 0 0-.52.108.908.908 0 0 0-.317.417L.047 13.072a1.002 1.002 0 0 0 .356 1.107l10.913 7.94a1.144 1.144 0 0 0 1.368 0l10.913-7.94a1.002 1.002 0 0 0 .356-1.107z" />
              </svg>
              <!-- Bitbucket Icon -->
              <svg v-else-if="sourceInfo?.type === 'bitbucket'" aria-hidden="true" class="side-link-icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.313 3.007a1.246 1.246 0 0 0-1.226 1.01L18.59 20.306a1.07 1.07 0 0 1-1.053.864H6.467a1.07 1.07 0 0 1-1.053-.864L2.915 4.017A1.246 1.246 0 0 0 1.69 3.007c-.99 0-1.636 1.008-1.34 1.95l2.49 14.887a2.535 2.535 0 0 0 2.497 2.05H17.81a2.535 2.535 0 0 0 2.497-2.05l2.49-14.887a1.157 1.157 0 0 0-.156-.837 1.18 1.18 0 0 0-.74-.47L22.313 3z" />
              </svg>
              <!-- Generic Code Icon -->
              <svg v-else aria-hidden="true" class="side-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
              <span>{{ sourceInfo?.name }}</span>
              <svg aria-hidden="true" class="side-link-external" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
            </a>
            <!-- Community Link -->
            <a
              v-if="activeCommunityUrl && communityInfo"
              :href="activeCommunityUrl"
              target="_blank"
              rel="noopener"
              class="side-link"
              :class="communityInfo.type"
            >
              <!-- Discord Icon -->
              <svg v-if="communityInfo.type === 'discord'" aria-hidden="true" class="side-link-icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.094 13.094 0 0 1-1.873-.894.077.077 0 0 1-.008-.128c.126-.093.252-.19.372-.287a.075.075 0 0 1 .077-.011c3.92 1.793 8.18 1.793 12.061 0a.073.073 0 0 1 .078.009c.12.099.246.195.373.289a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.156 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.156 2.418z" />
              </svg>
              <!-- Generic Chat Icon -->
              <svg v-else aria-hidden="true" class="side-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>{{ communityInfo.name }}</span>
              <svg aria-hidden="true" class="side-link-external" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
            </a>
          </div>
        </section>

        <section v-if="loadedDependencies && loadedDependencies.length > 0" class="rail-section">
          <h3 class="rail-title">{{ t('mod.details.dependencies') }}</h3>
          <div class="dep-list">
            <NuxtLink
              v-for="dep in loadedDependencies"
              :key="dep._id"
              :to="`/mods/${dep.slug}`"
              class="dep-item"
              @focusin="prefetchRoute(`/mods/${dep.slug}`)"
              @pointerdown="prefetchRoute(`/mods/${dep.slug}`)"
            >
              <span class="dep-logo">
                <img v-if="dep.logo" :src="dep.logo" alt="" @error="onAvatarError">
                <span v-else :style="getFallbackGradientStyle(dep.name)">{{ dep.name ? dep.name.charAt(0).toUpperCase() : 'M' }}</span>
              </span>
              <span class="dep-text">
                <span class="dep-name">{{ dep.name }}</span>
                <span v-if="dep.summary" class="dep-summary">{{ dep.summary }}</span>
              </span>
            </NuxtLink>
          </div>
        </section>

        <section class="rail-section">
          <h3 class="rail-title">{{ t('mod.details.creators') }}</h3>
          <div class="creator-list">
            <NuxtLink v-if="mod.organization" :to="`/orgs/${mod.organization.slug}`" class="creator-item creator-org">
              <OrgAvatar :name="mod.organization.name" :logo="mod.organization.logo" />
              <div class="creator-text">
                <span class="creator-item-name">{{ mod.organization.name }}</span>
                <span class="creator-role">{{ t('org.label') }}</span>
              </div>
            </NuxtLink>
            <div v-if="!mod.organization" class="creator-item">
              <img :src="mod.authorId?.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
              <div class="creator-text">
                <span class="creator-item-name">
                  {{ mod.authorId?.globalName || mod.authorId?.username }}
                  <BotMark v-if="mod.authorId?.isBot" :owner="mod.authorId?.botOwner" />
                  <VerifiedMark v-if="mod.authorId?.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
                </span>
                <span class="creator-role">{{ mod.authorId?.isBot && mod.authorId?.botOwner ? t('bot.automated_by', { owner: mod.authorId.botOwner.globalName || `@${mod.authorId.botOwner.username}` }) : t('mod.details.author') }}</span>
              </div>
            </div>
            <div v-for="c in outsideCollaborators" :key="c._id" class="creator-item">
              <img :src="c.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
              <div class="creator-text">
                <span class="creator-item-name">
                  {{ c.globalName || c.username }}
                  <BotMark v-if="c.isBot" :owner="c.botOwner" />
                  <VerifiedMark v-if="c.isVerifiedDeveloper" v-tooltip="t('mod.details.verified_source')" />
                </span>
                <span class="creator-role">{{ c.isBot && c.botOwner ? t('bot.automated_by', { owner: c.botOwner.globalName || `@${c.botOwner.username}` }) : t('mod.details.collaborator') }}</span>
              </div>
            </div>
          </div>
        </section>
      </aside>
    </div>

    <!-- App Recommendation Modal -->
    <transition name="modal-fade" :duration="{ enter: 500, leave: 200 }">
      <div v-if="showAppRecommendModal" class="modal-overlay" @click.self="showAppRecommendModal = false">
        <div class="app-recommend-card" role="dialog" aria-modal="true">
          <button type="button" class="btn btn-ghost btn-icon modal-close-btn" aria-label="Close modal" @click="showAppRecommendModal = false">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>

          <h3 class="modal-recommend-title">
            {{ t('mod.download_modal.title') }}
          </h3>
          <p class="modal-recommend-desc">
            {{ t('mod.download_modal.desc') }}
          </p>

          <ul class="app-features-list">
            <li class="app-feature-item">
              <svg aria-hidden="true" class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>
              <span>{{ t('mod.download_modal.feature_1') }}</span>
            </li>
            <li class="app-feature-item">
              <svg aria-hidden="true" class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5" /></svg>
              <span>{{ t('mod.download_modal.feature_2') }}</span>
            </li>
            <li class="app-feature-item">
              <svg aria-hidden="true" class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H4v-4a2 2 0 1 0 0-4Z" /></svg>
              <span>{{ t('mod.download_modal.feature_3') }}</span>
            </li>
          </ul>

          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-lg modal-app-btn" @click="handleAppDownload">
              {{ t('mod.download_modal.get_app_btn') }}
            </button>
            <button type="button" class="modal-direct-btn" @click="handleDirectDownload">
              {{ t('mod.download_modal.direct_btn') }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>

  <div v-else class="empty-state detail-not-found-state">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" /></svg>
    <h2>{{ t('submit.mod_not_found') }}</h2>
    <p>{{ t('mod.details.not_approved_detail') }}</p>
    <NuxtLink to="/" class="btn btn-secondary">
      {{ t('mod.details.back_home') }}
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, watch } from 'vue'
import { useRoute, useI18n, navigateTo, useSeoMeta, useCookie } from '#imports'
import { useAuth } from '../../composables/useAuth'
import { useHomeModsCache, useModTransitionStyle } from '../../composables/useViewTransitionMod'
import { getCachedApiData, prefetchRoute, setCachedApiData, useCachedApiFetch } from '../../composables/useRoutePrefetch'
import { renderSafeMarkdown } from '../../utils/markdown'
import { SITE_LOCALES } from '../../utils/locales'
import { gameLabelKey } from '../../utils/games'
import type { NotifyMode } from '../../utils/notify'
import { emptyFileRow, filesFromApi, filesToBody, hasFile, loaderLabel, platformLabel } from '../../utils/loaders'
import type { ModTranslations } from '../../utils/locales'

interface CreatorUser {
  _id: string
  username: string
  globalName?: string
  avatar?: string
  isVerifiedDeveloper: boolean
  isBot?: boolean
  botOwner?: { _id: string; username: string; globalName?: string; avatar?: string } | null
}

interface ModVersion {
  _id?: string
  version: string
  downloadUrl: string
  platformDownloads?: Partial<Record<'windows' | 'macos' | 'linux', string>>
  changelog: string
  gameVersion?: string
  isApproved: boolean
  availablePlatforms?: Array<'windows' | 'macos' | 'linux'>
  availableLoaders?: string[]
  files?: Array<{ index: number; loader?: string; platform?: string; gameVersion?: string }>
  rawFiles?: Array<{ url: string; loader?: string; platform?: string; gameVersion?: string }>
  branchId: string
  isBeta?: boolean
  rejectionReason?: string
  submittedBy?: {
    username: string
    globalName?: string
    isVerifiedDeveloper?: boolean
    isBot?: boolean
    botOwner?: { _id: string; username: string; globalName?: string; avatar?: string } | null
  }
  createdAt: string
}

interface DependencyMod {
  _id: string
  name: string
  slug: string
  logo?: string
  summary?: string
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
  collaboratorIds: CreatorUser[]
  pendingEdit?: PendingEdit | null
  isApproved: boolean
  rejectionReason?: string
  editRejectionReason?: string
  logo?: string
  sourceUrl?: string
  communityUrl?: string
  dependencies: string[]
  downloads: number
  versions: ModVersion[]
  branches: ModBranch[]
  defaultBranchId: string
  betaBranchId: string | null
  organization: { _id: string; name: string; slug: string; logo?: string; memberIds: string[] } | null
  transferToUserId?: string | null
  isFeatured?: boolean
}

interface ModBranch {
  _id: string
  name: string
  description: string
  isDefault: boolean
  isBeta: boolean
  syncedBranchId?: string | null
}

const route = useRoute()
const slug = route.params.slug as string
const { t, locale } = useI18n()
const { user } = useAuth()

const mod = ref<ModItem | null>(null)
const latestVersion = ref<ModVersion | null>(null)
const latestBetaVersion = ref<ModVersion | null>(null)
const isEditable = ref(false)
const showPreviewMode = ref(false)
const loading = ref(true)

// App Recommendation Modal State
const showAppRecommendModal = ref(false)
const pendingDownloadUrl = ref('')

const triggerDownloadModal = (downloadUrl: string) => {
  pendingDownloadUrl.value = downloadUrl
  if (!mod.value) return

  showAppRecommendModal.value = true
}

const handleAppDownload = () => {
  window.open('https://neoumm.modlist.org', '_blank', 'noopener')
  showAppRecommendModal.value = false
}

const handleDirectDownload = () => {
  if (pendingDownloadUrl.value) {
    if (mod.value) {
      mod.value.downloads++
    }
    window.open(pendingDownloadUrl.value, '_blank')
  }
  showAppRecommendModal.value = false
}

// Fetch mod details on both server and client side; seed instantly from home list cache when cold-clicked
interface ModDetailResponse {
  mod: ModItem
  latestVersion: ModVersion | null
  latestBetaVersion: ModVersion | null
  isEditable: boolean
}

const modTransitionStyle = useModTransitionStyle()
const modApiUrl = `/api/mods/${slug}`
const warmModDetail = getCachedApiData<ModDetailResponse>(modApiUrl)
const homeModsCache = useHomeModsCache()
const cachedHomeMod = (!warmModDetail && import.meta.client)
  ? (homeModsCache.value?.mods.find((m) => m.slug === slug) as (ModItem & { latestVersion?: ModVersion | null }) | undefined)
  : undefined

const seedModDetail: ModDetailResponse | undefined = cachedHomeMod
  ? {
      mod: cachedHomeMod,
      latestVersion: cachedHomeMod.latestVersion ?? null,
      latestBetaVersion: null,
      isEditable: false
    }
  : undefined

const { data: modData, error: fetchError } = await useCachedApiFetch<ModDetailResponse>(
  modApiUrl,
  seedModDetail
    ? { lazy: true, default: () => seedModDetail }
    : undefined
)

watch([modData, fetchError], ([newVal, err]) => {
  if (newVal) {
    mod.value = newVal.mod
    latestVersion.value = newVal.latestVersion
    latestBetaVersion.value = newVal.latestBetaVersion
    isEditable.value = newVal.isEditable
    loading.value = false
  } else if (err) {
    mod.value = null
    latestVersion.value = null
    latestBetaVersion.value = null
    isEditable.value = false
    loading.value = false
  }
}, { immediate: true })

// An organization-owned mod is credited to the organization plus collaborators outside it (like GitHub)
const outsideCollaborators = computed(() => mod.value?.organization
  ? mod.value.collaboratorIds.filter((c) => !mod.value!.organization!.memberIds.includes(c._id))
  : mod.value?.collaboratorIds ?? [])

// Branches: the version list shows one branch at a time, default branch first
const selectedBranchId = ref('')
const selectedBranch = computed(() => mod.value?.branches?.find((b) => b._id === selectedBranchId.value) ?? null)
const selectedBranchSyncedFrom = computed(() => {
  const targetId = selectedBranch.value?.syncedBranchId
  return targetId ? mod.value?.branches?.find((b) => b._id === targetId) ?? null : null
})
const branchSyncSet = (startId: string) => {
  const seen = new Set<string>()
  const byId = new Map((mod.value?.branches ?? []).map((b) => [b._id, b.syncedBranchId ?? null]))
  let cur: string | null | undefined = startId
  while (cur && !seen.has(cur)) {
    seen.add(cur)
    cur = byId.get(cur)
  }
  return seen
}
const branchVersions = computed(() => {
  const versions = mod.value?.versions ?? []
  const id = selectedBranchId.value
  if (!id) return []
  const chain = branchSyncSet(id)
  if (chain.size <= 1) return versions.filter((v) => v.branchId === id)
  const norm = (s: string) => s.trim().replace(/^v/i, '').toLowerCase()
  const ownVersions = new Set(versions.filter((v) => v.branchId === id).map((v) => norm(v.version)))
  return versions.filter((v) => v.branchId === id || (v.isApproved && chain.has(v.branchId) && !ownVersions.has(norm(v.version))))
})
watch(mod, (m) => {
  if (m && !m.branches?.some((b) => b._id === selectedBranchId.value)) selectedBranchId.value = m.defaultBranchId
}, { immediate: true })

const branchName = (id: string) => mod.value?.branches.find((x) => x._id === id)?.name ?? id

const branchLabel = (id: string) => {
  const b = mod.value?.branches.find((x) => x._id === id)
  if (!b) return id
  return b.isDefault ? `${b.name} (${t('branch.default')})` : b.isBeta ? `${b.name} (${t('branch.default_beta')})` : b.name
}

const syncTargetIds = computed(() => {
  const cur = selectedBranch.value
  if (!cur || !mod.value?.branches) return ['']
  return ['', ...mod.value.branches
    .filter((b) => b._id !== cur._id && !branchSyncSet(b._id).has(cur._id))
    .map((b) => b._id)]
})

const syncTargetLabel = (id: string) => id ? branchLabel(id) : t('branch.sync_none')

// The branch being renamed in its tab, or NEW_BRANCH while naming a new one
const NEW_BRANCH = 'new'
const branchEdit = ref('')
const branchBusy = ref(false)
const branchError = ref('')
const branchTabs = ref<HTMLElement | null>(null)

const openBranchEdit = (id: string) => {
  if (!isEditable.value || branchBusy.value) return
  branchError.value = ''
  branchEdit.value = id
}

const closeBranchEdit = async () => {
  branchError.value = ''
  branchEdit.value = ''
  await nextTick()
  branchTabs.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
}

const selectBranch = (id: string) => {
  if (id !== selectedBranchId.value) {
    branchError.value = ''
    branchEdit.value = ''
  }
  selectedBranchId.value = id
  versionPage.value = 1
  if (!editingVersionId.value) updateForm.value.branchId = id
}

const branchRequest = async (path: string, method: 'POST' | 'PUT' | 'DELETE', body?: Record<string, unknown>) => {
  branchError.value = ''
  branchBusy.value = true
  try {
    const res = await $fetch<{ branch?: { _id: string } }>(`/api/mods/${slug}/branches${path}`, { method, body })
    await fetchModDetails(true)
    return res
  } catch (err: unknown) {
    const e = err as { data?: { statusMessage?: string } }
    branchError.value = e.data?.statusMessage || t('branch.failed')
  } finally {
    branchBusy.value = false
  }
}

const createBranch = async (name: string) => {
  const res = await branchRequest('', 'POST', { name })
  if (!res?.branch) return
  selectBranch(res.branch._id)
  await closeBranchEdit()
}

const renameBranch = async (name: string) => {
  if (await branchRequest(`/${branchEdit.value}`, 'PUT', { name })) await closeBranchEdit()
}

const updateBranch = async (change: { isDefault?: boolean; isBeta?: boolean; syncedBranchId?: string | null }) => {
  if (selectedBranch.value) await branchRequest(`/${selectedBranch.value._id}`, 'PUT', change)
}

const deleteBranch = async () => {
  if (!selectedBranch.value || !confirm(t('branch.delete_confirm', { name: selectedBranch.value.name }))) return
  await branchRequest(`/${selectedBranch.value._id}`, 'DELETE')
}

// Version History Pagination
const versionPage = ref(1)
const versionsPerPage = 5

const totalVersionPages = computed(() => {
  return Math.ceil(branchVersions.value.length / versionsPerPage) || 1
})

const paginatedVersions = computed(() => {
  const start = (versionPage.value - 1) * versionsPerPage
  const end = start + versionsPerPage
  return branchVersions.value.slice(start, end)
})

const changeVersionPage = (page: number) => {
  if (page < 1 || page > totalVersionPages.value) return
  versionPage.value = page
}

const visibleVersionPages = computed(() => {
  const range = []
  const maxVisible = 5
  let start = Math.max(1, versionPage.value - Math.floor(maxVisible / 2))
  const end = Math.min(totalVersionPages.value, start + maxVisible - 1)

  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1)
  }

  for (let i = start; i <= end; i++) {
    range.push(i)
  }
  return range
})

watch(totalVersionPages, (newTotal) => {
  if (versionPage.value > newTotal) {
    versionPage.value = Math.max(1, newTotal)
  }
})

// SEO Metadata
useSeoMeta({
  title: () => mod.value ? mod.value.name : 'Loading...',
  ogTitle: () => mod.value ? mod.value.name : 'Loading...',
  description: () => mod.value?.summary || t('seo.description'),
  ogDescription: () => mod.value?.summary || t('seo.description'),
  ogImage: () => mod.value?.logo || '/favicon.svg',
  twitterCard: 'summary'
})

// Update Release form state
const updateForm = ref({
  version: '',
  files: [emptyFileRow()],
  changelog: '',
  branchId: selectedBranchId.value
})
const updateNotify = ref<NotifyMode>('ping')
const approveNotify = ref<NotifyMode>('ping')
const hasUpdateDownload = computed(() => hasFile(updateForm.value.files))
const submittingUpdate = ref(false)
const editingVersionId = ref<string | null>(null)
const editingVersion = computed(() => mod.value?.versions?.find((v) => v._id === editingVersionId.value) ?? null)

const emptyUpdateForm = () => ({
  version: '',
  files: [emptyFileRow()],
  changelog: '',
  branchId: selectedBranchId.value
})

const startEditVersion = (ver: ModVersion) => {
  if (!ver._id) return
  editingVersionId.value = ver._id
  updateForm.value = {
    version: ver.version,
    files: filesFromApi(ver.rawFiles),
    changelog: ver.changelog || '',
    branchId: ver.branchId
  }
  formError.value = ''
  formSuccess.value = ''
  nextTick(() => document.getElementById('submit-update')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

const cancelEditVersion = () => {
  editingVersionId.value = null
  updateForm.value = emptyUpdateForm()
  formError.value = ''
}
const formError = ref('')
const formSuccess = ref('')

const activeLogo = computed(() => {
  if (showPreviewMode.value && mod.value?.pendingEdit?.logo !== undefined) {
    return mod.value.pendingEdit.logo
  }
  return mod.value?.logo
})

const activeName = computed(() => {
  if (showPreviewMode.value && mod.value?.pendingEdit?.name) {
    return mod.value.pendingEdit.name
  }
  return mod.value?.name || ''
})

const activeSourceUrl = computed(() => {
  if (showPreviewMode.value && mod.value?.pendingEdit?.sourceUrl !== undefined) {
    return mod.value.pendingEdit.sourceUrl
  }
  return mod.value?.sourceUrl
})

const activeCommunityUrl = computed(() => {
  if (showPreviewMode.value && mod.value?.pendingEdit?.communityUrl !== undefined) {
    return mod.value.pendingEdit.communityUrl
  }
  return mod.value?.communityUrl
})

const activeGames = computed<string[]>(() => {
  const edit = mod.value?.pendingEdit
  if (showPreviewMode.value && (edit?.games?.length || edit?.game)) {
    return edit?.games?.length ? edit.games : [edit!.game!]
  }
  if (!mod.value) return []
  return mod.value.games?.length ? mod.value.games : [mod.value.game]
})

const activeCategories = computed(() => {
  if (showPreviewMode.value && mod.value?.pendingEdit?.categories && mod.value.pendingEdit.categories.length > 0) {
    return mod.value.pendingEdit.categories
  }
  return mod.value?.categories || []
})

const loadedDependencies = ref<DependencyMod[]>([])

const activeDependencySlugs = computed(() => {
  if (showPreviewMode.value && mod.value?.pendingEdit?.dependencies !== undefined) {
    return mod.value.pendingEdit.dependencies
  }
  return mod.value?.dependencies || []
})

watch(activeDependencySlugs, async (slugs) => {
  if (!slugs || slugs.length === 0) {
    loadedDependencies.value = []
    return
  }
  try {
    const data = await $fetch<{ mods: DependencyMod[] }>('/api/mods', {
      query: {
        slugs: slugs.join(','),
        limit: slugs.length
      }
    })
    loadedDependencies.value = data.mods || []
  } catch (err) {
    console.error('Failed to fetch dynamic dependencies:', err)
    loadedDependencies.value = []
  }
}, { immediate: true })

const isUmmBridge = computed(() => /github\.com\/modlist-org\/ummbridge(?:[/?#.]|$)/i.test(mod.value?.sourceUrl ?? ''))
// Cookie (not localStorage) so SSR skips the banner without a flash; X hides it for a day
const neoummBannerClosed = useCookie<boolean>('neoumm_banner_closed', { default: () => false, maxAge: 60 * 60 * 24, sameSite: 'lax' })

const sourceInfo = computed(() => {
  const url = activeSourceUrl.value
  if (!url) return null
  const lower = url.toLowerCase()
  if (lower.includes('github.com')) {
    return { name: 'GitHub', type: 'github' }
  }
  if (lower.includes('gitlab.com') || lower.includes('gitlab')) {
    return { name: 'GitLab', type: 'gitlab' }
  }
  if (lower.includes('bitbucket.org') || lower.includes('bitbucket')) {
    return { name: 'Bitbucket', type: 'bitbucket' }
  }
  if (lower.includes('gitee.com') || lower.includes('gitee')) {
    return { name: 'Gitee', type: 'gitee' }
  }
  return { name: t('mod.details.source_code'), type: 'code' }
})

const communityInfo = computed(() => {
  const url = activeCommunityUrl.value
  if (!url) return null
  const lower = url.toLowerCase()
  if (lower.includes('discord.gg') || lower.includes('discord.com')) {
    return { name: 'Discord', type: 'discord' }
  }
  if (lower.includes('twitter.com') || lower.includes('x.com')) {
    return { name: 'Twitter / X', type: 'twitter' }
  }
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return { name: 'YouTube', type: 'youtube' }
  }
  return { name: t('mod.details.community'), type: 'community' }
})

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

const onAvatarError = (e: Event) => {
  (e.target as HTMLImageElement).src = '/images/default_avatar.png'
}

const fileLabel = (f: { loader?: string; platform?: string; gameVersion?: string }) => [
  f.loader ? loaderLabel(f.loader) : t('files.any_loader'),
  f.platform ? platformLabel(f.platform) : t('files.any_os'),
  ...(f.gameVersion ? [f.gameVersion] : [])
].join(', ')

const getPlatformLabel = (platform: string) => {
  if (platform === 'windows') return 'Windows'
  if (platform === 'macos') return 'macOS'
  if (platform === 'linux') return 'Linux'
  return platform
}

const fallbackGradientStyle = computed(() => getFallbackGradientStyle(mod.value?.name || 'M'))

// quiet: refresh in place, without the loading screen
const fetchModDetails = async (quiet = false) => {
  loading.value = !quiet
  try {
    const response = await $fetch<ModDetailResponse>(`/api/mods/${slug}`)
    setCachedApiData(modApiUrl, response)
    mod.value = response.mod
    latestVersion.value = response.latestVersion
    latestBetaVersion.value = response.latestBetaVersion
    isEditable.value = response.isEditable
    versionPage.value = 1
  } catch (error) {
    console.error('Failed to load mod details:', error)
    if (!quiet) mod.value = null
  } finally {
    loading.value = false
  }
}

// Translations: show the visitor's language when the mod provides it, with a manual switch
const activeTranslations = computed<ModTranslations>(() => {
  if (showPreviewMode.value && mod.value?.pendingEdit?.translations !== undefined) return mod.value.pendingEdit.translations
  return mod.value?.translations ?? {}
})
const availableTranslations = computed(() => SITE_LOCALES.filter((l) => {
  const entry = activeTranslations.value[l.id]
  return !!(entry?.summary?.trim() || entry?.description?.trim())
}))
const descriptionLang = ref<string | null>(null)
const shownLang = computed(() => {
  if (descriptionLang.value) return descriptionLang.value
  return availableTranslations.value.some((l) => l.id === locale.value) ? locale.value : 'default'
})
const shownTranslation = computed(() => shownLang.value === 'default' ? undefined : activeTranslations.value[shownLang.value])
const shownSummary = computed(() => {
  const base = (showPreviewMode.value && mod.value?.pendingEdit?.summary) ? mod.value.pendingEdit.summary : mod.value?.summary
  return shownTranslation.value?.summary?.trim() || base || ''
})

const renderedDescription = computed(() => {
  const baseDesc = (showPreviewMode.value && mod.value?.pendingEdit?.description !== undefined)
    ? mod.value.pendingEdit.description
    : mod.value?.description
  const desc = shownTranslation.value?.description?.trim() || baseDesc

  if (!desc) return '<em>No description provided.</em>'
  try {
    return renderSafeMarkdown(desc)
  } catch {
    return ''
  }
})

const renderChangelog = (text: string) => {
  if (!text) return ''
  try {
    return renderSafeMarkdown(text, { breaks: true })
  } catch {
    return ''
  }
}

const getGameLabel = (game: string) => t(gameLabelKey(game))

const getCategoryLabel = (val: string) => {
  if (val === 'ui') return t('categories.ui')
  if (val === 'gameplay') return t('categories.gameplay')
  if (val === 'utility') return t('categories.utility')
  if (val === 'visuals') return t('categories.visuals')
  if (val === 'library') return t('categories.library')
  return val
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

// Delete version submission helper
const deleteVersion = async (versionId: string | undefined) => {
  if (!versionId) return
  if (!confirm(t('mod.details.delete_version_confirm') || 'Are you sure you want to delete this version submission?')) return
  try {
    const data = await $fetch<{ success: boolean }>(`/api/mods/${slug}/versions/delete`, {
      method: 'POST',
      body: { versionId }
    })
    if (data.success) {
      await fetchModDetails()
    }
  } catch (e) {
    console.error(e)
    alert('Failed to delete version submission.')
  }
}

// Submit Update version
const submitUpdate = async () => {
  submittingUpdate.value = true
  formError.value = ''
  formSuccess.value = ''

  if (!hasUpdateDownload.value) {
    formError.value = t('submit.download_required', 'Add a download link.')
    submittingUpdate.value = false
    return
  }

  try {
    const isEditing = !!editingVersionId.value
    const response = await $fetch<{ requiresReview?: boolean }>(isEditing ? `/api/mods/${slug}/versions/${editingVersionId.value}` : `/api/mods/${slug}/versions`, {
      method: isEditing ? 'PUT' : 'POST',
      body: {
        version: updateForm.value.version,
        changelog: updateForm.value.changelog,
        branchId: updateForm.value.branchId,
        files: filesToBody(updateForm.value.files),
        notify: isEditing ? undefined : updateNotify.value
      }
    })

    if (isEditing) {
      formSuccess.value = response.requiresReview ? t('update.edit_saved_review') : t('update.edit_saved')
    } else {
      formSuccess.value = user.value?.isVerifiedDeveloper || user.value?.isAdmin
        ? 'Update published successfully!'
        : 'Update submitted and is pending administrator approval.'
    }

    // Reset Form
    editingVersionId.value = null
    updateForm.value = emptyUpdateForm()
    updateNotify.value = 'ping'

    // Refresh details after a short delay
    setTimeout(() => {
      fetchModDetails()
      formSuccess.value = ''
    }, 1500)
  } catch (err: unknown) {
    console.error('Failed to submit version update:', err)
    const error = err as { data?: { statusMessage?: string } }
    formError.value = error.data?.statusMessage || 'An unexpected error occurred.'
  } finally {
    submittingUpdate.value = false
  }
}

const adminApprove = async () => {
  try {
    await $fetch('/api/admin/approve-mod', {
      method: 'POST',
      body: { modId: mod.value?._id, notify: approveNotify.value }
    })
    await fetchModDetails()
  } catch (e) {
    console.error(e)
    alert('Failed to approve mod.')
  }
}

const adminReject = async () => {
  const reason = prompt(t('admin.reject_reason_prompt') || 'Please enter the rejection reason:')
  if (reason === null) return
  try {
    await $fetch('/api/admin/reject-mod', {
      method: 'POST',
      body: { modId: mod.value?._id, reason }
    })
    await fetchModDetails()
  } catch (e) {
    console.error(e)
    alert('Failed to reject mod.')
  }
}

const adminUnapprove = async () => {
  if (!confirm(t('admin.unapprove_confirm'))) return
  try {
    await $fetch('/api/admin/unapprove-mod', {
      method: 'POST',
      body: { modId: mod.value?._id }
    })
    await fetchModDetails()
  } catch (e) {
    console.error(e)
    alert('Failed to unapprove mod.')
  }
}

const adminDelete = async () => {
  if (!confirm(t('admin.delete_confirm'))) return
  try {
    await $fetch('/api/admin/delete-mod', {
      method: 'POST',
      body: { modId: mod.value?._id }
    })
    navigateTo('/')
  } catch (e) {
    console.error(e)
    alert('Failed to delete mod.')
  }
}

const adminToggleFeatured = async () => {
  try {
    await $fetch('/api/admin/toggle-featured', {
      method: 'POST',
      body: { modId: mod.value?._id }
    })
    await fetchModDetails()
  } catch (e) {
    console.error(e)
    alert('Failed to toggle featured status.')
  }
}

onMounted(() => {
  // Already fetched via useFetch on server/client hydration
})
</script>

<style scoped>
.num {
  font-variant-numeric: tabular-nums;
}

.detail-loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-3xl) 0;
  color: var(--text-secondary);
  font-size: var(--text-body);
}

.mod-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

/* NeoUMM banner: contained card banner with neoumm.modlist.org colours */
.neoumm-banner {
  position: relative;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
  padding: var(--space-xl) var(--space-2xl);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(420px 240px at 14% 55%, rgb(124 214 160 / 0.13), transparent 70%),
    radial-gradient(circle, rgb(46 46 53) 1.5px, transparent 1.6px) center / 28px 28px,
    oklch(20.1% 0.005 286);
  border: var(--rule-hair) solid oklch(29.1% 0.009 286);
}

.neoumm-banner-logo {
  position: absolute;
  left: max(24px, 7%);
  top: 50%;
  width: 96px;
  height: 96px;
  transform: translateY(-50%) rotate(-10deg);
  filter: drop-shadow(0 0 28px rgb(124 214 160 / 0.35));
}

.neoumm-banner-shot {
  position: absolute;
  right: max(16px, 4%);
  top: 36px;
  width: 280px;
  height: auto;
  border: var(--rule-hair) solid oklch(38% 0.012 286);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-pop);
  transform: rotate(-6deg);
}

.neoumm-banner-body {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-md);
  max-width: 520px;
  text-align: center;
}

.neoumm-banner-title {
  margin: 0;
  color: oklch(97.3% 0.005 286);
  font-size: var(--text-heading);
  font-weight: 700;
  line-height: 1.3;
  word-break: keep-all;
}

.neoumm-banner-cta {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--space-lg);
  border-radius: var(--radius-sm);
  background: oklch(80.5% 0.117 156);
  color: oklch(18.6% 0.015 163);
  font-size: var(--text-sm);
  font-weight: 700;
  text-decoration: none;
  transition: background-color var(--dur-fast) var(--ease-out);
}

.neoumm-banner-cta:hover {
  background: oklch(85.5% 0.098 157);
}

.neoumm-banner-close {
  position: absolute;
  top: var(--space-sm);
  right: var(--space-sm);
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: oklch(72% 0.012 286);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.neoumm-banner-close:hover {
  background: oklch(27.4% 0.007 286);
  color: oklch(97.3% 0.005 286);
}

.neoumm-banner-close svg {
  width: 18px;
  height: 18px;
}

/* Callout icons */
.callout-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.callout-danger .callout-icon { color: var(--danger); }
.callout-warning .callout-icon { color: var(--warning); }
.callout-info .callout-icon { color: var(--accent); }
.callout-success .callout-icon { color: var(--success); }

.pending-edit-callout {
  flex-wrap: wrap;
}

.callout-text {
  flex: 1;
  min-width: 200px;
}

.preview-toggle {
  flex-shrink: 0;
}

/* Editorial Counter Header */
.mod-header {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) 300px;
  align-items: start;
  gap: var(--space-lg) var(--space-xl);
  padding: var(--space-sm) 0 var(--space-xl);
  border-bottom: var(--rule-hair) solid var(--border);
}

.mod-logo {
  width: 96px;
  height: 96px;
  flex-shrink: 0;
  border-radius: var(--radius-card);
  overflow: hidden;
}

.mod-logo img,
.mod-logo span {
  width: 100%;
  height: 100%;
}

.mod-logo img {
  display: block;
  object-fit: cover;
}

.mod-logo span {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--text-page-head);
  font-weight: 800;
  color: var(--text);
}

.mod-identity {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.mod-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-sm);
}

.mod-title {
  margin: 0;
  width: fit-content;
  font-size: var(--text-page-head);
  font-weight: 800;
  letter-spacing: var(--tracking-display);
  line-height: 1.06;
  overflow-wrap: break-word;
  min-width: 0;
}

.mod-summary {
  margin: 0;
  max-width: 65ch;
  color: var(--text-secondary);
  font-size: var(--text-body);
  line-height: 1.55;
}

.mod-creators {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs) var(--space-md);
}

.creator-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text);
  text-decoration: none;
  border-radius: var(--radius-xs);
}

a.creator-link:hover .creator-name {
  text-decoration: underline;
  text-underline-offset: 0.18em;
}

.creator-link img {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.creator-link .org-avatar {
  border-radius: var(--radius-xs);
}

.creator-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mod-taxonomy {
  padding-top: var(--space-3xs);
}

.taxonomy-games {
  font-weight: 600;
  color: var(--text-secondary);
}

.taxonomy-cats {
  color: var(--text-tertiary);
}

/* Primary Download Counter Panel */
.mod-counter {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md);
}

.download-btn {
  width: 100%;
}

.download-btn-version {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.beta-btn .status-pill {
  height: 20px;
}

.counter-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--text-sm);
  color: var(--text-tertiary);
}

.counter-figure {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
}

.counter-figure strong {
  color: var(--text);
  font-weight: 700;
}

.counter-platforms {
  color: var(--text-tertiary);
}

.no-downloads {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--text-tertiary);
}

.editor-actions {
  display: grid;
  grid-template-columns: auto auto;
  gap: var(--space-xs);
  padding-top: var(--space-sm);
  border-top: var(--rule-hair) solid var(--border);
}

.editor-actions .btn {
  min-width: 0;
  padding: 0 var(--space-xs);
}

/* Two-column editorial layout */
.mod-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  grid-template-areas: "main side";
  gap: var(--space-2xl);
  align-items: start;
}

.mod-layout.has-admin {
  grid-template-rows: auto 1fr;
  grid-template-areas:
    "main admin"
    "main side";
}

.mod-main {
  grid-area: main;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xl);
}

.mod-section {
  min-width: 0;
}

.mod-section + .mod-section {
  padding-top: var(--space-2xl);
  border-top: var(--rule-hair) solid var(--border);
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
  margin-bottom: var(--space-lg);
}

.section-title {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-xs);
  margin: 0;
  font-size: var(--text-heading);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
}

.section-count {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-tertiary);
}

/* Branches */
.branch-bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}

/* With nothing between the tabs and the list, one line is enough */
.branch-bar:has(> .tab-bar:only-child) {
  margin-bottom: 0;
}

.branch-bar:has(> .tab-bar:only-child) + .versions-list {
  border-top: none;
}

.branch-default-note {
  font-weight: 400;
  color: var(--text-tertiary);
}

/* The active underline spans the tab and its rename button */
.branch-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.branch-tab .tab-item {
  position: static;
}

.branch-rename {
  width: 28px;
  height: 28px;
  color: var(--text-tertiary);
}

.branch-rename svg {
  width: 14px;
  height: 14px;
}

.branch-error {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--danger);
}

.branch-add {
  flex-shrink: 0;
  color: var(--accent);
}

.branch-add:hover {
  color: var(--accent-hover);
}

.branch-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs);
}

.branch-sync-control {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}

.branch-sync-label {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  white-space: nowrap;
}

.branch-sync-control :deep(.ui-dropdown) {
  min-width: 9.5rem;
}

.branch-sync-control :deep(.ui-dropdown-trigger) {
  padding: 0.32rem 0.65rem;
  font-size: var(--text-sm);
  min-height: 2rem;
}

.branch-synced-pill {
  background: var(--surface-2);
  color: var(--text-secondary);
}

.branch-description {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
  max-width: 65ch;
}

/* Versions list */
.version-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-sm);
}

.version-row.pending {
  background: var(--danger-soft);
}

.version-row.editing {
  box-shadow: var(--outline);
  border-radius: var(--radius-sm);
}

.version-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
}

.version-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.version-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.version-number {
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text);
}

.version-meta {
  gap: 4px 10px;
  color: var(--text-tertiary);
}

.version-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.version-meta-item svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.version-submitter {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--text-secondary);
  font-weight: 600;
}

.version-meta-text {
  color: var(--text-secondary);
}

.version-meta-loader {
  font-weight: 600;
  color: var(--text-secondary);
}

.version-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.version-file-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.version-file {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 var(--space-sm);
  border: var(--rule-hair) solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-secondary);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

.version-file:hover {
  color: var(--text);
  border-color: var(--color-field-edge);
  background: var(--surface-hover);
}

.version-file svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.version-changelog summary {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  list-style: none;
  user-select: none;
  transition: color var(--dur-fast) var(--ease-out);
}

.version-changelog summary::-webkit-details-marker {
  display: none;
}

.version-changelog summary::before {
  content: '';
  width: 6px;
  height: 6px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: rotate(-45deg);
  transition: transform var(--dur-spatial-fast) var(--ease-spatial-fast);
}

.version-changelog[open] summary::before {
  transform: rotate(45deg);
}

.version-changelog summary:hover {
  color: var(--text);
}

.changelog-body {
  margin-top: var(--space-sm);
  padding: var(--space-xs) 0 var(--space-xs) var(--space-md);
  border-left: 2px solid var(--border-strong);
  color: var(--text-secondary);
}

/* Update form */
.update-form {
  display: flex;
  flex-direction: column;
}

/* Same size as the UIDropdown beside it */
.update-form .form-row input {
  height: 38px;
  padding: 0 12px;
  font-size: var(--text-sm);
  font-weight: 500;
}

.form-message {
  margin-bottom: var(--space-md);
}

.submit-update-btn {
  width: 100%;
}

.btn-spinner {
  width: 14px;
  height: 14px;
  border-width: 2px;
}

/* Admin panel: distinct semantic surface */
.admin-panel {
  grid-area: admin;
  padding: var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: var(--rule-hair) solid var(--danger-border);
  border-left-width: 3px;
  border-left-color: var(--danger);
}

.admin-title {
  color: var(--danger);
}

.admin-buttons {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.btn-success {
  background: var(--success-soft);
  border-color: var(--success-border);
  color: var(--success);
}

.btn-success:hover:not(:disabled) {
  background: var(--success);
  border-color: var(--success);
  color: var(--accent-ink);
}

/* Editorial Metadata Rail: clean hairline sections, zero nested card cages */
.mod-sidebar {
  grid-area: side;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.rail-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.rail-section + .rail-section {
  padding-top: var(--space-lg);
  border-top: var(--rule-hair) solid var(--border);
}

.rail-title {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--text);
}

.rail-title svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.info-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-sm);
  font-size: var(--text-sm);
}

.info-row dt {
  color: var(--text-tertiary);
  flex-shrink: 0;
}

.info-row dd {
  margin: 0;
  text-align: right;
  font-weight: 600;
  color: var(--text);
  min-width: 0;
  overflow-wrap: break-word;
}

.link-list,
.dep-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.side-link,
.dep-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-sm);
  margin: 0 calc(-1 * var(--space-sm));
  border-radius: var(--radius-sm);
  color: var(--text);
  text-decoration: none;
  font-size: var(--text-sm);
  font-weight: 500;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.side-link:hover,
.dep-item:hover {
  background: var(--surface-hover);
}

.side-link-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--text-secondary);
}

.side-link.discord .side-link-icon {
  color: var(--color-discord);
}

.side-link-external {
  width: 14px;
  height: 14px;
  margin-left: auto;
  color: var(--text-tertiary);
  flex-shrink: 0;
}

.dep-logo {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.dep-logo img,
.dep-logo span {
  width: 100%;
  height: 100%;
}

.dep-logo img {
  display: block;
  object-fit: cover;
}

.dep-logo span {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--text-sm);
  font-weight: 800;
  color: var(--text);
}

.dep-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.dep-name,
.dep-summary {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dep-name {
  font-weight: 600;
  color: var(--text);
}

.dep-summary {
  font-size: var(--text-sm);
  color: var(--text-tertiary);
}

.creator-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.creator-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
}

.creator-item img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.creator-item .org-avatar {
  border-radius: var(--radius-sm);
}

.creator-org {
  text-decoration: none;
  color: inherit;
}

.creator-org:hover .creator-item-name {
  text-decoration: underline;
  text-underline-offset: 0.18em;
}

.creator-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.creator-item-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text);
}

.creator-role {
  font-size: var(--text-sm);
  color: var(--text-tertiary);
}

/* Not found */
.detail-not-found-state {
  max-width: 520px;
  width: 100%;
  margin: var(--space-xl) auto;
}

.detail-not-found-state h2 {
  margin: 0;
  font-size: var(--text-heading);
  color: var(--text);
}

.detail-not-found-state p {
  margin: 0;
  font-size: var(--text-body);
}

/* App recommendation modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-lg);
  background: var(--color-overlay);
}

.app-recommend-card {
  position: relative;
  width: 100%;
  max-width: 440px;
  padding: var(--space-xl) var(--space-lg) var(--space-lg);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: var(--bg-elev);
  border: var(--rule-hair) solid var(--border-strong);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-pop);
}

.modal-close-btn {
  position: absolute;
  top: var(--space-sm);
  right: var(--space-sm);
}

.modal-recommend-title {
  margin: 0 0 var(--space-xs);
  font-size: var(--text-heading);
  font-weight: 700;
  letter-spacing: -0.02em;
  word-break: keep-all;
  overflow-wrap: break-word;
}

.modal-recommend-desc {
  margin: 0 0 var(--space-lg);
  font-size: var(--text-body);
  line-height: 1.55;
  color: var(--text-secondary);
  word-break: keep-all;
  overflow-wrap: break-word;
}

.app-features-list {
  width: 100%;
  margin: 0 0 var(--space-lg);
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  border-top: var(--rule-hair) solid var(--border);
}

.app-feature-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) 0;
  border-bottom: var(--rule-hair) solid var(--border);
  text-align: left;
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--text);
}

.feature-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: var(--accent);
}

.modal-actions {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
}

.modal-app-btn {
  width: 100%;
}

.modal-direct-btn {
  padding: var(--space-xs);
  background: none;
  border: none;
  color: var(--text-secondary);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease-out);
}

.modal-direct-btn:hover {
  color: var(--text);
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity var(--dur-base) var(--ease-effects);
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-active .app-recommend-card {
  transition: transform var(--dur-spatial) var(--ease-spatial);
}

.modal-fade-leave-active .app-recommend-card {
  transition: transform var(--dur-base) var(--ease-effects);
}

.modal-fade-enter-from .app-recommend-card,
.modal-fade-leave-to .app-recommend-card {
  transform: translateY(12px) scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .modal-fade-enter-active,
  .modal-fade-leave-active,
  .modal-fade-enter-active .app-recommend-card,
  .modal-fade-leave-active .app-recommend-card,
  .version-changelog summary::before {
    transition: none;
  }
}

/* Responsive */
@media (max-width: 1180px) {
  .neoumm-banner-shot {
    display: none;
  }
}

@media (max-width: 960px) {
  .mod-header {
    grid-template-columns: 80px minmax(0, 1fr);
    gap: var(--space-md) var(--space-lg);
  }

  .mod-logo {
    width: 80px;
    height: 80px;
  }

  .mod-counter {
    grid-column: 1 / -1;
  }

  .mod-layout,
  .mod-layout.has-admin {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: none;
    grid-template-areas: "main" "side";
    gap: var(--space-xl);
  }

  .mod-layout.has-admin {
    grid-template-areas: "admin" "main" "side";
  }

  .mod-sidebar {
    padding-top: var(--space-lg);
    border-top: var(--rule-hair) solid var(--border);
  }
}

@media (max-width: 760px) {
  .neoumm-banner {
    min-height: 0;
    padding: var(--space-xl) var(--space-lg) var(--space-lg);
  }

  .neoumm-banner-logo {
    display: none;
  }
}

@media (max-width: 640px) {
  .mod-header {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-md);
  }

  .mod-logo {
    width: 68px;
    height: 68px;
  }

  .version-head {
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-sm);
  }

  .version-actions .btn {
    flex: 1;
  }

  .app-recommend-card {
    padding: var(--space-xl) var(--space-md) var(--space-md);
  }
}
</style>
