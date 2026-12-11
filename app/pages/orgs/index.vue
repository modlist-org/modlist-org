<template>
  <div class="orgs-page">
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ t('nav.organizations') }}</h1>
        <p class="page-subtitle">{{ t('org.page_subtitle') }}</p>
      </div>
    </header>

    <section class="orgs-section" aria-labelledby="orgs-all-heading">
      <div class="orgs-section-head">
        <h2 id="orgs-all-heading">{{ t('org.all') }}</h2>
        <span class="orgs-count num">{{ allOrgs.length }}</span>
      </div>

      <div v-if="allOrgs.length === 0" class="empty-state">
        <p>{{ t('org.empty_directory') }}</p>
      </div>

      <ul v-else class="orgs-list rule-list">
        <li v-for="o in allOrgs" :key="o._id" class="rule-row rule-row-interactive">
          <NuxtLink
            :to="`/orgs/${o.slug}`"
            class="orgs-item"
            @pointerenter="prefetchRoute(`/orgs/${o.slug}`)"
            @focusin="prefetchRoute(`/orgs/${o.slug}`)"
            @pointerdown="prefetchRoute(`/orgs/${o.slug}`)"
          >
            <OrgAvatar :name="o.name" :logo="o.logo" :size="48" />
            <div class="orgs-item-main">
              <div class="orgs-item-head">
                <strong class="orgs-item-name">{{ o.name }}</strong>
                <span
                  v-if="myRoles[o._id]"
                  class="status-pill"
                  :class="myRoles[o._id] === 'owner' ? 'status-accent' : 'status-neutral'"
                >
                  {{ t(`org.role_${myRoles[o._id]}`) }}
                </span>
              </div>
              <p class="orgs-item-desc">{{ o.description || `@${o.slug}` }}</p>
            </div>
            <div class="orgs-item-aside">
              <span class="orgs-counts num">{{ t('org.counts', { mods: o.modCount, members: o.memberCount }) }}</span>
              <svg
                aria-hidden="true"
                class="orgs-chevron"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m7.5 5 5 5-5 5" />
              </svg>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section v-if="user" class="surface-panel orgs-create-panel" aria-labelledby="orgs-new-heading">
      <h2 id="orgs-new-heading" class="orgs-create-title">{{ t('org.new') }}</h2>
      <form class="orgs-create" @submit.prevent="createOrg">
        <div class="form-row">
          <div class="form-group">
            <label for="org-new-name">{{ t('org.name') }}</label>
            <input id="org-new-name" v-model="newOrg.name" type="text" maxlength="60" required>
          </div>
          <div class="form-group">
            <label for="org-new-slug">{{ t('org.slug') }}</label>
            <input id="org-new-slug" v-model="newOrg.slug" type="text" maxlength="40" pattern="[a-zA-Z0-9_\-]+">
          </div>
        </div>
        <div class="form-group">
          <label for="org-new-desc">{{ t('org.description') }}</label>
          <textarea id="org-new-desc" v-model="newOrg.description" rows="3" maxlength="2000" />
        </div>
        <p v-if="orgError" class="callout callout-danger" role="alert">{{ orgError }}</p>
        <div class="orgs-create-actions">
          <button type="submit" class="btn btn-primary" :disabled="creating">{{ t('org.create') }}</button>
        </div>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n, navigateTo, useSeoMeta } from '#imports'
import { useAuth } from '../../composables/useAuth'
import { invalidateRouteCache, prefetchRoute, useCachedApiFetch } from '../../composables/useRoutePrefetch'

const { t } = useI18n()
const { user } = useAuth()

const { data: directory } = await useCachedApiFetch<{
  organizations: { _id: string; name: string; slug: string; description: string; logo: string; modCount: number; memberCount: number }[]
}>('/api/orgs')
const allOrgs = computed(() => directory.value?.organizations ?? [])
useSeoMeta({ title: () => t('nav.organizations') })

const orgs = ref<{ _id: string; role: 'owner' | 'member' }[]>([])
const myRoles = computed(() => Object.fromEntries(orgs.value.map((o) => [o._id, o.role])))
const newOrg = ref({ name: '', slug: '', description: '' })
const creating = ref(false)
const orgError = ref('')

watch(user, async (u) => {
  if (!u) return
  try {
    orgs.value = (await $fetch<{ organizations: typeof orgs.value }>('/api/orgs/mine')).organizations
  } catch (e) {
    console.error('Failed to load organizations:', e)
  }
}, { immediate: true })

const createOrg = async () => {
  creating.value = true
  orgError.value = ''
  try {
    const res = await $fetch<{ organization: { slug: string } }>('/api/orgs', { method: 'POST', body: newOrg.value })
    invalidateRouteCache('/api/orgs')
    await navigateTo(`/orgs/${res.organization.slug}`)
  } catch (err: unknown) {
    const e = err as { data?: { statusMessage?: string } }
    orgError.value = e.data?.statusMessage || t('org.failed')
  } finally {
    creating.value = false
  }
}
</script>

<style scoped>
.orgs-page {
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.orgs-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.orgs-section-head {
  display: flex;
  align-items: baseline;
  gap: var(--space-sm);
}

.orgs-count {
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  font-weight: 600;
}

.orgs-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.orgs-item {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-sm);
  color: inherit;
  text-decoration: none;
  border-radius: var(--radius-xs);
}

.orgs-item-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3xs);
}

.orgs-item-head {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

.orgs-item-name {
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text);
  overflow-wrap: anywhere;
}

.orgs-item-desc {
  margin: 0;
  max-width: 65ch;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.orgs-item-aside {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-shrink: 0;
}

.orgs-counts {
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  white-space: nowrap;
}

.orgs-chevron {
  width: 18px;
  height: 18px;
  color: var(--text-tertiary);
  flex-shrink: 0;
  transition: transform var(--dur-spatial-fast) var(--ease-spatial-fast), color var(--dur-fast) var(--ease-effects-fast);
}

.orgs-item:hover .orgs-chevron {
  color: var(--accent);
  transform: translateX(3px);
}

.orgs-create-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.orgs-create-title {
  margin: 0;
}

.orgs-create {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.orgs-create .form-group {
  margin-bottom: 0;
}

.orgs-create-actions {
  display: flex;
  justify-content: flex-start;
  padding-top: var(--space-2xs);
}

@media (max-width: 640px) {
  .orgs-item {
    flex-wrap: wrap;
    padding: var(--space-md) var(--space-2xs);
  }

  .orgs-item-main {
    flex: 1 1 calc(100% - 64px);
  }

  .orgs-item-aside {
    width: 100%;
    padding-left: calc(48px + var(--space-md));
    justify-content: space-between;
  }

  .orgs-item-desc {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
}
</style>
