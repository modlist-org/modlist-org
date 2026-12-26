<template>
  <form class="branch-name-field" @submit.prevent="submit">
    <input
      ref="inputRef"
      v-model="name"
      type="text"
      maxlength="40"
      required
      autocomplete="off"
      enterkeyhint="done"
      :size="Math.max(name.length, 8)"
      :readonly="busy"
      :placeholder="t('branch.name_prompt')"
      :aria-label="t('branch.name_prompt')"
      @keydown.esc="onEscape"
    >
    <button type="submit" class="btn btn-ghost btn-icon" :aria-label="submitLabel" :disabled="busy || !name.trim()">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
    </button>
    <button type="button" class="btn btn-ghost btn-icon" :aria-label="t('submit.cancel')" :disabled="busy" @click="emit('cancel')">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
    </button>
  </form>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{ initial?: string; busy?: boolean; submitLabel: string }>(), { initial: '' })
const emit = defineEmits<{ (event: 'save', name: string): void; (event: 'cancel'): void }>()
const { t } = useI18n()

const name = ref(props.initial)
const inputRef = ref<HTMLInputElement | null>(null)

const submit = () => {
  const trimmed = name.value.trim()
  if (props.busy || !trimmed) return
  if (trimmed === props.initial) emit('cancel')
  else emit('save', trimmed)
}

// Escape during IME input (Korean, Chinese) only cancels the composition
const onEscape = (event: KeyboardEvent) => {
  if (!event.isComposing && !props.busy) emit('cancel')
}

onMounted(() => {
  inputRef.value?.focus()
  inputRef.value?.select()
  // The tab bar scrolls sideways: keep the buttons in view too
  inputRef.value?.form?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
})
</script>

<style scoped>
.branch-name-field {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 42px;
  flex-shrink: 0;
}

.branch-name-field input {
  field-sizing: content;
  min-width: 96px;
  max-width: 200px;
  height: 30px;
  padding: 0 var(--space-xs);
  font-size: var(--text-sm);
  font-weight: 600;
}

.branch-name-field input:focus-visible {
  outline-offset: -2px;
}

.btn-icon {
  width: 30px;
  height: 30px;
}
</style>
