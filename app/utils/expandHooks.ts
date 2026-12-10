export const EXPAND_DURATION_MS = 180
export const EXPAND_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

const TRANSITION = `height ${EXPAND_DURATION_MS}ms ${EXPAND_EASE}, opacity ${EXPAND_DURATION_MS}ms ${EXPAND_EASE}`

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function cleanup(el: HTMLElement) {
  el.style.height = ''
  el.style.opacity = ''
  el.style.transition = ''
  el.style.overflow = ''
}

function whenDone(el: HTMLElement, done: () => void) {
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    el.removeEventListener('transitionend', onEnd)
    done()
  }
  const onEnd = (e: TransitionEvent) => {
    if (e.target === el && e.propertyName === 'opacity') finish()
  }
  el.addEventListener('transitionend', onEnd)
  setTimeout(finish, EXPAND_DURATION_MS + 60)
}

/** Hooks for `<Transition :css="false" v-bind="expandHooks">`. */
export const expandHooks = {
  onEnter(element: Element, done: () => void) {
    if (prefersReducedMotion()) {
      done()
      return
    }
    const el = element as HTMLElement
    const target = el.offsetHeight
    el.style.overflow = 'hidden'
    el.style.height = '0px'
    el.style.opacity = '0'
    void el.offsetHeight
    el.style.transition = TRANSITION
    el.style.height = `${target}px`
    el.style.opacity = '1'
    whenDone(el, done)
  },
  onAfterEnter(element: Element) {
    cleanup(element as HTMLElement)
  },
  onEnterCancelled(element: Element) {
    cleanup(element as HTMLElement)
  },
  onLeave(element: Element, done: () => void) {
    if (prefersReducedMotion()) {
      done()
      return
    }
    const el = element as HTMLElement
    el.style.overflow = 'hidden'
    el.style.height = `${el.offsetHeight}px`
    el.style.opacity = getComputedStyle(el).opacity
    void el.offsetHeight
    el.style.transition = TRANSITION
    el.style.height = '0px'
    el.style.opacity = '0'
    whenDone(el, done)
  },
  onAfterLeave(element: Element) {
    cleanup(element as HTMLElement)
  }
}
