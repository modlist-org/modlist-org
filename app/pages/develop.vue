<template>
  <div class="develop">
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ t('develop.title') }}</h1>
        <p class="page-subtitle">{{ t('develop.subtitle') }}</p>
      </div>
    </header>

    <div class="develop-grid">
      <NuxtLink to="/cli" class="surface-panel develop-card develop-link" aria-labelledby="develop-cli-title">
        <p class="develop-kicker">CLI</p>
        <h2 id="develop-cli-title">{{ t('develop.cli_title') }}</h2>
        <p class="develop-desc">{{ t('develop.cli_desc') }}</p>
        <div class="copy-line">
          <pre class="code-inline" tabindex="0"><code><span class="install-prompt" aria-hidden="true">$ </span>modlist search --limit 5</code></pre>
        </div>
        <span class="develop-cta">{{ t('develop.cli_open') }} <span class="develop-cta-arrow" aria-hidden="true">&gt;</span></span>
      </NuxtLink>

      <NuxtLink to="/docs" class="surface-panel develop-card develop-link" aria-labelledby="develop-api-title">
        <p class="develop-kicker">API</p>
        <h2 id="develop-api-title">{{ t('develop.api_title') }}</h2>
        <p class="develop-desc">{{ t('develop.api_desc') }}</p>
        <div class="copy-line">
          <pre class="code-inline" tabindex="0"><code>https://modlist.org/api</code></pre>
        </div>
        <span class="develop-cta">{{ t('develop.api_open') }} <span class="develop-cta-arrow" aria-hidden="true">&gt;</span></span>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n, useSeoMeta } from '#imports'

const { t } = useI18n()

useSeoMeta({
  title: () => `${t('develop.title')} - modlist.org`,
  description: () => t('develop.subtitle')
})
</script>

<style scoped>
:global(.app-main:has(.develop)) {
  flex: 0 0 auto;
  padding-bottom: var(--space-lg);
}

.develop-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
  padding-top: var(--space-xl);
}

.develop-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-xl);
}

.develop-kicker {
  margin: 0;
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  font-weight: 800;
  letter-spacing: 0.12em;
}

.develop-card h2 {
  margin: 0;
  color: var(--text);
  font-size: var(--text-xl);
  letter-spacing: -0.02em;
}

.develop-desc {
  margin: 0;
  color: var(--text-secondary);
}

.develop-card .copy-line {
  margin-top: var(--space-xs);
}

.develop-link {
  color: inherit;
  text-decoration: none;
  transition: transform var(--dur-base) var(--ease-out), border-color var(--dur-fast) var(--ease-out), box-shadow var(--dur-base) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

.develop-link:hover {
  transform: translateY(-2px);
  border-color: var(--accent-border);
  box-shadow: 0 12px 32px -12px var(--color-shadow);
}

.develop-link:active {
  transform: translateY(0) scale(0.997);
  background-color: var(--surface-2);
}

.develop-cta {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-2xs);
  margin-top: var(--space-sm);
  color: var(--accent-strong);
  font-weight: 800;
}

.develop-cta-arrow {
  display: inline-block;
  transition: transform var(--dur-fast) var(--ease-out);
}

.develop-link:hover .develop-cta-arrow {
  transform: translateX(4px);
}

.develop-link:focus-visible {
  outline: 2px solid var(--accent-strong);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .develop-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
