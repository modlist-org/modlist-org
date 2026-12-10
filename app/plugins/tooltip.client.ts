import { defineNuxtPlugin } from '#app'
import { useOverlayerState } from '../composables/useOverlayerState'

interface TooltipCallbacks {
  mouseEnter: (event: MouseEvent) => void
  mouseMove: (event: MouseEvent) => void
  focusIn: () => void
  hide: () => void
  keyDown: (event: KeyboardEvent) => void
}

const elementCallbacks = new WeakMap<HTMLElement, TooltipCallbacks>()

export default defineNuxtPlugin((nuxtApp) => {
  const { showTooltip, hideTooltip } = useOverlayerState()

  nuxtApp.vueApp.directive('tooltip', {
    mounted(el, binding) {
      const getText = () => (el as HTMLElement & { _tooltipText?: string })._tooltipText ?? binding.value

      const handleMouseEnter = (event: MouseEvent) => {
        const text = getText()
        if (!text) return
        showTooltip(text, event.clientX + 10, event.clientY + 14)
      }

      const handleMouseMove = (event: MouseEvent) => {
        const text = getText()
        if (!text) return
        showTooltip(text, event.clientX + 10, event.clientY + 14)
      }

      const handleFocusIn = () => {
        const text = getText()
        if (!text) return
        const rect = el.getBoundingClientRect()
        showTooltip(text, rect.left, rect.bottom + 8)
      }

      const handleHide = () => {
        hideTooltip()
      }

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          hideTooltip()
        }
      }

      ;(el as HTMLElement & { _tooltipText?: string })._tooltipText = binding.value

      el.addEventListener('mouseenter', handleMouseEnter)
      el.addEventListener('mousemove', handleMouseMove)
      el.addEventListener('mouseleave', handleHide)
      el.addEventListener('click', handleHide)
      el.addEventListener('focusin', handleFocusIn)
      el.addEventListener('focusout', handleHide)
      el.addEventListener('keydown', handleKeyDown)

      elementCallbacks.set(el, {
        mouseEnter: handleMouseEnter,
        mouseMove: handleMouseMove,
        focusIn: handleFocusIn,
        hide: handleHide,
        keyDown: handleKeyDown
      })
    },
    updated(el, binding) {
      ;(el as HTMLElement & { _tooltipText?: string })._tooltipText = binding.value
    },
    unmounted(el) {
      const callbacks = elementCallbacks.get(el)
      if (callbacks) {
        el.removeEventListener('mouseenter', callbacks.mouseEnter)
        el.removeEventListener('mousemove', callbacks.mouseMove)
        el.removeEventListener('mouseleave', callbacks.hide)
        el.removeEventListener('click', callbacks.hide)
        el.removeEventListener('focusin', callbacks.focusIn)
        el.removeEventListener('focusout', callbacks.hide)
        el.removeEventListener('keydown', callbacks.keyDown)
        elementCallbacks.delete(el)
      }
    }
  })
})
