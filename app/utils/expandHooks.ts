export const EXPAND_DURATION_MS = 180
export const COLLAPSE_DURATION_MS = 160
export const EXPAND_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const COLLAPSE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)'

const activeAnimations = new WeakMap<Element, Animation>()

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function stopAnimation(el: HTMLElement) {
  const anim = activeAnimations.get(el)
  if (anim) {
    activeAnimations.delete(el)
    anim.cancel()
  }
}

function cleanup(el: HTMLElement) {
  stopAnimation(el)
  el.style.overflow = ''
  el.style.pointerEvents = ''
}

function runAnimation(el: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions, done: () => void) {
  stopAnimation(el)
  const anim = el.animate(keyframes, options)
  activeAnimations.set(el, anim)
  anim.finished.then(
    () => {
      if (activeAnimations.get(el) === anim) {
        if (options.fill !== 'forwards') {
          activeAnimations.delete(el)
        }
        done()
      }
    },
    () => {
      // Cancelled mid-flight; cancel/after hooks handle cleanup.
    }
  )
}

/** Hooks for `<Transition :css="false" v-bind="expandHooks">`. */
export const expandHooks = {
  onEnter(element: Element, done: () => void) {
    const el = element as HTMLElement
    if (prefersReducedMotion() || typeof el.animate !== 'function') {
      done()
      return
    }
    const targetHeight = el.offsetHeight
    if (targetHeight <= 0) {
      done()
      return
    }
    const cs = getComputedStyle(el)
    el.style.overflow = 'hidden'
    runAnimation(
      el,
      [
        { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 },
        { height: `${targetHeight}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1 }
      ],
      { duration: EXPAND_DURATION_MS, easing: EXPAND_EASE, fill: 'none' },
      done
    )
  },
  onAfterEnter(element: Element) {
    cleanup(element as HTMLElement)
  },
  onEnterCancelled(element: Element) {
    cleanup(element as HTMLElement)
  },
  onLeave(element: Element, done: () => void) {
    const el = element as HTMLElement
    if (prefersReducedMotion() || typeof el.animate !== 'function') {
      done()
      return
    }
    const startHeight = el.offsetHeight
    if (startHeight <= 0) {
      done()
      return
    }
    const cs = getComputedStyle(el)
    const startOpacity = Number.parseFloat(cs.opacity)
    el.style.overflow = 'hidden'
    el.style.pointerEvents = 'none'
    runAnimation(
      el,
      [
        {
          height: `${startHeight}px`,
          paddingTop: cs.paddingTop,
          paddingBottom: cs.paddingBottom,
          opacity: Number.isFinite(startOpacity) ? startOpacity : 1
        },
        { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }
      ],
      { duration: COLLAPSE_DURATION_MS, easing: COLLAPSE_EASE, fill: 'forwards' },
      done
    )
  },
  onAfterLeave(element: Element) {
    cleanup(element as HTMLElement)
  },
  onLeaveCancelled(element: Element) {
    cleanup(element as HTMLElement)
  }
}
