<template>
  <!-- The CLI speaks English only, and so does its login page -->
  <div class="device" lang="en">
    <header class="page-header">
      <div>
        <h1 class="page-title">Authorize the CLI</h1>
        <p class="page-subtitle">Let <code>modlist</code> on your computer act as you: submit mods and versions.</p>
      </div>
    </header>

    <div v-if="loading" class="card device-card">
      <div class="spinner" />
    </div>

    <div v-else-if="!user" class="card device-card">
      <p>Log in first. You come back here afterwards.</p>
      <a :href="loginHref" class="btn btn-discord">Log in with Discord</a>
    </div>

    <div v-else-if="result" class="card device-card" role="status">
      <h2>{{ result === 'approved' ? 'The CLI is logged in' : 'Login denied' }}</h2>
      <p>{{ result === 'approved' ? 'Go back to your terminal.' : 'Nothing was shared. You can close this page.' }}</p>
    </div>

    <form v-else class="card device-card" @submit.prevent="respond(true)">
      <p>Signed in as <strong>{{ user.globalName || user.username }}</strong>.</p>
      <div class="form-group">
        <label for="device-code">Code shown by <code>modlist auth login</code></label>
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
      <p v-if="error" class="text-danger" role="alert">{{ error }}</p>
      <div class="device-actions">
        <button type="submit" class="btn btn-primary" :disabled="busy">Authorize</button>
        <button type="button" class="btn btn-secondary" :disabled="busy" @click="respond(false)">Deny</button>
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
  max-width: 560px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.device-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-md);
}

.device-card p,
.device-card h2 {
  margin: 0;
}

.device-card .form-group {
  width: 100%;
  margin: 0;
}

code,
.device-code {
  font-family: var(--font-outlier);
}

.device-code {
  font-size: var(--text-xl);
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.device-actions {
  display: flex;
  gap: var(--space-xs);
}
</style>
