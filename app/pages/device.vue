<template>
  <!-- The CLI speaks English only, and so does its login page -->
  <div class="device" lang="en">
    <header class="page-header">
      <div>
        <h1 class="page-title">Authorize the CLI</h1>
        <p class="page-subtitle">Let <code class="inline-code">modlist</code> on your computer act as you: submit mods and versions.</p>
      </div>
    </header>

    <div v-if="loading" class="surface-panel device-sheet device-loading">
      <div class="spinner" />
    </div>

    <section v-else-if="!user" class="surface-panel device-sheet">
      <p class="device-copy prose">Log in first. You come back here afterwards.</p>
      <a :href="loginHref" class="btn btn-discord">Log in with Discord</a>
    </section>

    <section v-else-if="result" class="surface-panel device-sheet" role="status">
      <h2 class="device-result-title" :class="result === 'approved' ? 'is-approved' : 'is-denied'">
        {{ result === 'approved' ? 'The CLI is logged in' : 'Login denied' }}
      </h2>
      <p class="device-copy prose">
        {{ result === 'approved' ? 'Go back to your terminal.' : 'Nothing was shared. You can close this page.' }}
      </p>
    </section>

    <form v-else class="surface-panel device-sheet" @submit.prevent="respond(true)">
      <div class="device-account">
        <img :src="user.avatar || '/images/default_avatar.png'" alt="" class="device-avatar">
        <p class="device-account-text">Signed in as <strong>{{ user.globalName || user.username }}</strong>.</p>
      </div>

      <div class="form-group">
        <label for="device-code">Code shown by <code class="inline-code">modlist auth login</code></label>
        <input
          id="device-code"
          v-model="code"
          class="device-code"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          placeholder="XXXX-XXXX"
          maxlength="9"
          required
        >
        <p class="form-help-text">Only continue if you started this login yourself. Someone who sends you a code is asking for your account.</p>
      </div>

      <p v-if="error" class="callout callout-danger" role="alert">{{ error }}</p>

      <div class="device-actions">
        <button type="submit" class="btn btn-primary" :disabled="busy">Authorize</button>
        <button type="button" class="btn btn-ghost" :disabled="busy" @click="respond(false)">Deny</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useSeoMeta } from '#imports'
import { useAuth } from '../composables/useAuth'

const { user, loading } = useAuth()
const route = useRoute()

const code = ref(typeof route.query.code === 'string' ? route.query.code : '')
const busy = ref(false)
const error = ref('')
const result = ref<'approved' | 'denied' | null>(null)

const loginHref = computed(() => {
  const back = code.value ? `/device?code=${encodeURIComponent(code.value)}` : '/device'
  return `/api/auth/login?next=${encodeURIComponent(back)}`
})

const respond = async (approve: boolean) => {
  busy.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/device/approve', { method: 'POST', body: { userCode: code.value, approve } })
    result.value = approve ? 'approved' : 'denied'
  } catch (e) {
    error.value = (e as { data?: { statusMessage?: string } }).data?.statusMessage || 'Something went wrong. Try again.'
  } finally {
    busy.value = false
  }
}

useSeoMeta({ title: 'Authorize the CLI - modlist.org', robots: 'noindex' })
</script>

<style scoped>
.device {
  width: 100%;
  max-width: 540px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.device-sheet {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-lg);
}

.device-loading {
  align-items: center;
  padding: var(--space-2xl) var(--space-lg);
}

.device-sheet .form-group {
  width: 100%;
  margin: 0;
}

.device-copy {
  margin: 0;
  color: var(--text-secondary);
}

.device-result-title.is-approved {
  color: var(--success);
}

.device-result-title.is-denied {
  color: var(--text);
}

.device-account {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  padding-bottom: var(--space-md);
  border-bottom: var(--rule-hair) solid var(--border);
}

.device-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.device-account-text {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.device-account-text strong {
  color: var(--text);
  font-weight: 600;
}

.inline-code {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  color: var(--text);
  background: var(--surface-2);
  border: var(--rule-hair) solid var(--border);
  border-radius: var(--radius-xs);
  padding: 1px 6px;
}

.device-code {
  width: 100%;
  height: 56px;
  font-family: var(--font-mono);
  font-size: var(--text-heading);
  font-weight: 700;
  letter-spacing: 0.18em;
  text-align: center;
  text-transform: uppercase;
}

.device-actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  width: 100%;
}

@media (max-width: 480px) {
  .device-actions {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
