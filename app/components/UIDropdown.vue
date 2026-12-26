<template>
  <div
    ref="containerRef"
    class="ui-dropdown"
    :class="{ 'is-expanded': isExpanded, 'is-disabled': isDisabled }"
  >
    <button
      ref="triggerRef"
      type="button"
      class="ui-dropdown-trigger"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="isExpanded"
      :aria-controls="listboxId"
      :aria-activedescendant="isExpanded && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined"
      :aria-label="ariaLabel"
      :disabled="isDisabled"
      @click="toggle"
      @keydown="onKeydown"
    >
      <slot name="icon" :item="modelValue" />
      <span class="ui-dropdown-label" :class="{ 'is-placeholder': isPlaceholder }">
        {{ selectedLabel }}
      </span>
      <svg
        aria-hidden="true"
        class="ui-dropdown-chevron"
        :class="{ 'is-expanded': isExpanded }"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m5.5 7.75 4.5 4.5 4.5-4.5" />
      </svg>
    </button>

    <Teleport v-if="isMounted" to="body">
      <Transition :css="false" v-bind="expandHooks">
        <div
          v-if="isExpanded"
          :id="listboxId"
          ref="listRef"
          role="listbox"
          class="ui-dropdown-list"
          :style="listStyle"
          @click.stop
        >
          <button
            v-for="(item, idx) in values"
            :id="`${listboxId}-opt-${idx}`"
            :key="idx"
            type="button"
            role="option"
            class="ui-dropdown-option"
            :class="{ 'is-selected': item === modelValue, 'is-active': idx === activeIndex }"
            :aria-selected="item === modelValue"
            @click="selectItem(item)"
            @mouseenter="activeIndex = idx"
          >
            <slot name="icon" :item="item" />
            <span class="ui-dropdown-option-text">{{ display(item) }}</span>
            <svg
              v-if="item === modelValue"
              aria-hidden="true"
              class="ui-dropdown-check"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="m3.5 8.5 3 3 6-6.5" />
            </svg>
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts" generic="T">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, type CSSProperties } from 'vue'
import { expandHooks } from '../utils/expandHooks'

const props = defineProps<{
  modelValue: T
  defaultValue?: T
  values: T[] | readonly T[]
  display: (item: T) => string
  blocked?: boolean
  disabled?: boolean
  fontSize?: number
  disableReset?: boolean
  placeholder?: string
  ariaLabel?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: T): void
}>()

const listboxId = `uidropdown-${useId()}`
const isMounted = ref(false)
const isExpanded = ref(false)
const activeIndex = ref(-1)
const containerRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const listStyle = ref<CSSProperties>({})

const isDisabled = computed(() => Boolean(props.disabled || props.blocked))

const selectedLabel = computed(() => {
  const label = props.display(props.modelValue)
  if (label) return label
  return props.placeholder || ''
})

const isPlaceholder = computed(() => !props.display(props.modelValue) && Boolean(props.placeholder))

const updatePosition = () => {
  if (!triggerRef.value || typeof window === 'undefined') return
  const rect = triggerRef.value.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) {
    closeMenu(false)
    return
  }

  // Convert trigger rect into document coordinates via documentElement so Safari's
  // visual-viewport getBoundingClientRect() never drifts from layout coordinates on pinch-zoom.
  const docRect = document.documentElement.getBoundingClientRect()
  const docLeft = rect.left - docRect.left
  const docRight = rect.right - docRect.left
  const docTop = rect.top - docRect.top
  const docBottom = rect.bottom - docRect.top

  const vv = window.visualViewport
  const visLeft = vv ? vv.pageLeft : window.scrollX
  const visTop = vv ? vv.pageTop : window.scrollY
  const visW = vv?.width || document.documentElement.clientWidth || window.innerWidth
  const visH = vv?.height || document.documentElement.clientHeight || window.innerHeight
  const visRight = visLeft + visW
  const visBottom = visTop + visH

  const spaceBelow = visBottom - docBottom
  const spaceAbove = docTop - visTop
  const shouldFlipUp = spaceBelow < 220 && spaceAbove > spaceBelow
  const shouldAlignRight = (docLeft - visLeft) > visW * 0.55
  const availableHeight = Math.max(120, (shouldFlipUp ? spaceAbove : spaceBelow) - 16)

  const transforms: string[] = []
  let maxWidth: number
  let left: number

  if (shouldAlignRight) {
    // Anchor from left + translateX(-100%) so right-edge scrollbars/gutters never shift the menu.
    left = Math.min(visRight - 8, docRight)
    transforms.push('translateX(-100%)')
    maxWidth = Math.max(120, left - (visLeft + 8))
  } else {
    left = Math.max(visLeft + 8, docLeft)
    maxWidth = Math.max(120, visRight - left - 8)
  }

  let top: number
  if (shouldFlipUp) {
    top = Math.min(visBottom - 8, docTop - 6)
    transforms.push('translateY(-100%)')
  } else {
    top = Math.max(visTop + 8, docBottom + 6)
  }

  const style: CSSProperties = {
    top: `${top}px`,
    left: `${left}px`,
    minWidth: `${Math.min(rect.width, maxWidth)}px`,
    maxWidth: `${maxWidth}px`,
    maxHeight: `${Math.min(260, availableHeight)}px`
  }

  if (transforms.length > 0) {
    style.transform = transforms.join(' ')
  }

  listStyle.value = style
}

const bindPositionListeners = () => {
  window.addEventListener('scroll', updatePosition, { passive: true, capture: true })
  window.addEventListener('resize', updatePosition, { passive: true })
  window.visualViewport?.addEventListener('scroll', updatePosition, { passive: true })
  window.visualViewport?.addEventListener('resize', updatePosition, { passive: true })
}

const unbindPositionListeners = () => {
  window.removeEventListener('scroll', updatePosition, { capture: true })
  window.removeEventListener('resize', updatePosition)
  window.visualViewport?.removeEventListener('scroll', updatePosition)
  window.visualViewport?.removeEventListener('resize', updatePosition)
}

const openMenu = () => {
  if (isDisabled.value) return
  updatePosition()
  isExpanded.value = true
  bindPositionListeners()
  const currentIdx = props.values.findIndex((item) => item === props.modelValue)
  activeIndex.value = currentIdx >= 0 ? currentIdx : 0
}

const closeMenu = (restoreFocus = false) => {
  if (!isExpanded.value) return
  isExpanded.value = false
  unbindPositionListeners()
  if (restoreFocus) {
    nextTick(() => triggerRef.value?.focus())
  }
}

const toggle = () => {
  if (isExpanded.value) closeMenu(false)
  else openMenu()
}

const selectItem = (item: T) => {
  emit('update:modelValue', item)
  closeMenu(true)
}

const onKeydown = (e: KeyboardEvent) => {
  if (isDisabled.value) return
  const count = props.values.length
  if (count === 0) return

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (!isExpanded.value) {
      openMenu()
    } else {
      activeIndex.value = (activeIndex.value + 1) % count
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (!isExpanded.value) {
      openMenu()
    } else {
      activeIndex.value = (activeIndex.value - 1 + count) % count
    }
  } else if (e.key === 'Home' && isExpanded.value) {
    e.preventDefault()
    activeIndex.value = 0
  } else if (e.key === 'End' && isExpanded.value) {
    e.preventDefault()
    activeIndex.value = count - 1
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (isExpanded.value && activeIndex.value >= 0 && activeIndex.value < count) {
      e.preventDefault()
      selectItem(props.values[activeIndex.value] as T)
    } else if (!isExpanded.value && e.key === ' ') {
      e.preventDefault()
      openMenu()
    }
  } else if (e.key === 'Escape' && isExpanded.value) {
    e.preventDefault()
    closeMenu(true)
  } else if (e.key === 'Tab' && isExpanded.value) {
    closeMenu(false)
  }
}

const handleClickOutside = (event: MouseEvent) => {
  if (!isExpanded.value) return
  const target = event.target as Node
  if (containerRef.value?.contains(target) || listRef.value?.contains(target)) return
  closeMenu(false)
}

onMounted(() => {
  isMounted.value = true
  document.addEventListener('click', handleClickOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
  unbindPositionListeners()
})
</script>

<style scoped>
.ui-dropdown {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
}

.ui-dropdown.is-disabled {
  opacity: 0.5;
}

.ui-dropdown-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
  width: 100%;
  height: 38px;
  padding: 0 10px 0 12px;
  background-color: var(--surface-3);
  border: var(--rule-hair) solid var(--color-field-edge);
  border-radius: var(--radius-sm);
  color: var(--text);
  font-size: var(--text-sm);
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  user-select: none;
  transition: border-color var(--dur-fast) var(--ease-effects-fast), background-color var(--dur-fast) var(--ease-effects-fast), transform var(--dur-spatial-fast) var(--ease-spatial-fast);
}

.ui-dropdown-trigger:hover:not(:disabled) {
  border-color: var(--accent);
  background-color: var(--color-control-hover);
}

.ui-dropdown-trigger:active:not(:disabled) {
  transform: scale(0.985);
}

.ui-dropdown.is-expanded .ui-dropdown-trigger {
  border-color: var(--accent);
}

.ui-dropdown-trigger:disabled {
  cursor: not-allowed;
}

.ui-dropdown-label {
  flex: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.ui-dropdown-label.is-placeholder {
  color: var(--text-tertiary);
}

.ui-dropdown-chevron {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--text-secondary);
  transition: transform var(--dur-spatial-fast) var(--ease-spatial-fast), color var(--dur-fast) var(--ease-effects-fast);
}

.ui-dropdown-chevron.is-expanded {
  color: var(--accent);
  transform: rotate(180deg);
}

.ui-dropdown-list {
  position: absolute;
  z-index: calc(var(--z-modal) + 20);
  width: max-content;
  max-width: calc(100% - 16px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: 4px;
  background-color: var(--surface);
  border: var(--rule-hair) solid var(--border-strong);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-pop);
}

.ui-dropdown-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  width: 100%;
  min-height: 36px;
  padding: 0 10px;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.ui-dropdown-option.is-active,
.ui-dropdown-option:hover {
  background-color: var(--surface-hover);
  color: var(--text);
}

.ui-dropdown-option.is-selected {
  color: var(--accent);
  font-weight: 600;
}

.ui-dropdown-option-text {
  flex: auto;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ui-dropdown-check {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: var(--accent);
}

@media (forced-colors: active) {
  .ui-dropdown-trigger,
  .ui-dropdown-list {
    border: 1px solid CanvasText;
  }

  .ui-dropdown-option.is-selected {
    outline: 1px solid Highlight;
  }
}
</style>
