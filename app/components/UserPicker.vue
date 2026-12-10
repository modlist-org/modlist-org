<template>
  <div class="user-picker">
    <input
      v-model="query"
      type="text"
      :placeholder="placeholder || t('submit.search_user_placeholder')"
      autocomplete="off"
      @input="search"
    >
    <ul v-if="results.length > 0" class="user-picker-results" role="listbox">
      <li v-for="u in results" :key="u._id" role="option" aria-selected="false">
        <button type="button" @click="pick(u)">
          <img :src="u.avatar || '/images/default_avatar.png'" alt="" @error="onAvatarError">
          <span class="user-picker-name">{{ u.globalName || u.username }}</span>
          <BotMark v-if="u.isBot" />
          <span class="user-picker-handle">@{{ u.username }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from '#imports'

export interface PickedUser {
  _id: string
  username: string
  globalName?: string
  avatar?: string
  isBot?: boolean
}

const props = defineProps<{ exclude?: string[]; placeholder?: string }>()
const emit = defineEmits<{ (event: 'pick', value: PickedUser): void }>()
const { t } = useI18n()

const query = ref('')
const results = ref<PickedUser[]>([])
let timer: ReturnType<typeof setTimeout> | undefined

const search = () => {
  clearTimeout(timer)
  if (query.value.trim().length < 2) {
    results.value = []
    return
  }
  timer = setTimeout(async () => {
    try {
      const data = await $fetch<{ users: PickedUser[] }>('/api/users/search', { params: { q: query.value } })
      results.value = (data.users || []).filter((u) => !props.exclude?.includes(u._id))
    } catch (e) {
      console.error(e)
    }
  }, 300)
}

const pick = (u: PickedUser) => {
  emit('pick', u)
  query.value = ''
  results.value = []
}

const onAvatarError = (e: Event) => {
  (e.target as HTMLImageElement).src = '/images/default_avatar.png'
}
</script>

<style scoped>
.user-picker {
  position: relative;
  min-width: 0;
}

.user-picker input {
  width: 100%;
}

.user-picker-results {
  position: absolute;
  z-index: var(--z-dropdown);
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  margin: 0;
  padding: var(--space-2xs);
  list-style: none;
  border: var(--rule-hair) solid var(--border-strong);
  border-radius: var(--radius-card);
  background: var(--bg-elev);
  box-shadow: var(--shadow-pop);
  max-height: 240px;
  overflow-y: auto;
}

.user-picker-results button {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  width: 100%;
  padding: 8px var(--space-sm);
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: var(--text-sm);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out);
}

.user-picker-results button:hover,
.user-picker-results button:focus-visible {
  background: var(--surface-hover);
}

.user-picker-results img {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.user-picker-name {
  font-weight: 600;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-picker-handle {
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .user-picker-results button {
    transition: none;
  }
}
</style>
