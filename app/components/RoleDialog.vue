<template>
  <dialog
    ref="dialogRef"
    class="role-dialog"
    aria-labelledby="role-dialog-title"
    @close="emit('close')"
    @cancel="busy && $event.preventDefault()"
    @pointerdown.self="close"
  >
    <form class="role-dialog-body" @submit.prevent="submit">
      <header class="role-dialog-head">
        <h2 id="role-dialog-title">{{ t('admin.role_title') }}</h2>
        <button type="button" class="btn btn-ghost btn-icon" :aria-label="t('submit.cancel')" @click="close">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <div class="role-dialog-user">
        <img :src="user.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
        <strong>{{ user.globalName || user.username }}</strong>
        <span class="role-dialog-change">
          <span class="status-pill" :class="PILLS[from]">{{ t(ROLE_LABELS[from]) }}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          <span class="status-pill" :class="PILLS[role]">{{ t(ROLE_LABELS[role]) }}</span>
        </span>
      </div>

      <p class="role-dialog-note">
        {{ t(`admin.role_note_${role}`) }}
        <template v-if="from === 'admin'">{{ t('admin.role_note_lose_admin') }}</template>
      </p>

      <div class="role-dialog-confirm">
        <label for="role-confirm">{{ t('admin.role_confirm') }}</label>
        <strong id="role-confirm-name" class="role-dialog-name">{{ user.username }}</strong>
        <input
          id="role-confirm"
          ref="inputRef"
          v-model="typed"
          type="text"
          aria-describedby="role-confirm-name"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          :readonly="busy"
        >
      </div>

      <p v-if="error" class="role-dialog-error" role="alert">{{ error }}</p>

      <button type="submit" class="btn" :class="isDemotion ? 'btn-danger' : 'btn-primary'" :disabled="!matches || busy">
        {{ t('admin.role_submit', { role: t(ROLE_LABELS[role]) }) }}
      </button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from '#imports'
import { ROLE_LABELS, USER_ROLES, roleOf } from '../utils/roles'
import type { UserRole } from '../utils/roles'

interface RoleTarget {
  _id: string
  username: string
  globalName?: string
  avatar?: string
  isAdmin: boolean
  isVerifiedDeveloper: boolean
}

const PILLS: Record<UserRole, string> = { member: 'status-neutral', developer: 'badge-verified', admin: 'badge-admin' }

const props = defineProps<{ user: RoleTarget; role: UserRole }>()
const emit = defineEmits<{ (event: 'changed', role: UserRole): void; (event: 'close'): void }>()
const { t } = useI18n()

const dialogRef = ref<HTMLDialogElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const typed = ref('')
const busy = ref(false)
const error = ref('')

const from = roleOf(props.user)
const isDemotion = USER_ROLES.indexOf(props.role) < USER_ROLES.indexOf(from)
const matches = computed(() => typed.value.trim() === props.user.username)

const close = () => {
  if (!busy.value) dialogRef.value?.close()
}

const submit = async () => {
  if (!matches.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await $fetch('/api/admin/set-role', { method: 'POST', body: { targetUserId: props.user._id, role: props.role } })
    emit('changed', props.role)
    busy.value = false
    close()
  } catch (err: unknown) {
    error.value = (err as { data?: { statusMessage?: string } }).data?.statusMessage || t('admin.role_failed')
    busy.value = false
  }
}

const onAvatarError = (event: Event) => {
  const img = event.target as HTMLImageElement
  if (!img.src.endsWith('/images/default_avatar.png')) img.src = '/images/default_avatar.png'
}

onMounted(() => {
  dialogRef.value?.showModal()
  inputRef.value?.focus()
})
</script>

<style scoped>
.role-dialog {
  width: calc(100% - 2 * var(--space-md));
  max-width: 440px;
  margin: auto;
  padding: 0;
  border: var(--rule-hair) solid var(--border-strong);
  border-radius: var(--radius-lg);
  background: var(--bg-elev);
  color: var(--text);
  box-shadow: var(--shadow-pop);
}

.role-dialog::backdrop {
  background: var(--color-overlay);
}

.role-dialog-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
}

.role-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  margin: calc(-1 * var(--space-xs)) calc(-1 * var(--space-xs)) 0 0;
}

.role-dialog-head h2 {
  margin: 0;
  font-size: var(--text-heading);
}

.role-dialog-user {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
  text-align: center;
  overflow-wrap: anywhere;
}

.role-dialog-user img {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  object-fit: cover;
}

.role-dialog-change {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--text-tertiary);
}

.role-dialog-change svg {
  width: 16px;
  height: 16px;
}

.role-dialog-note {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
  word-break: keep-all;
  overflow-wrap: break-word;
}

.role-dialog-confirm {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding-top: var(--space-md);
  border-top: var(--rule-hair) solid var(--border);
}

.role-dialog-confirm label {
  font-size: var(--text-sm);
}

/* One click selects the whole name */
.role-dialog-name {
  font-size: var(--text-heading);
  line-height: 1.3;
  overflow-wrap: anywhere;
  user-select: all;
}

.role-dialog-error {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--danger);
}
</style>
