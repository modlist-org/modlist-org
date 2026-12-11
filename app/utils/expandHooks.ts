// Material 3 Expressive motion specs:
// - Enter spatial: Default Spatial (damping 0.8, stiffness 380, ~1.5% settle)
// - Enter effects: Fast Effects (damping 1.0, stiffness 3800, no overshoot)
// - Leave: Default Effects (damping 1.0, stiffness 1600, crisp collapse without rebound)
export const EXPAND_DURATION_MS = 500
export const EXPAND_EFFECTS_DURATION_MS = 150
export const COLLAPSE_DURATION_MS = 200

const SPATIAL_DEFAULT_LINEAR = 'linear(0, 0.007 1.3%, 0.0261 2.5%, 0.0549 3.8%, 0.0994 5.3%, 0.1426 6.5%, 0.1994 8%, 0.4339 13.8%, 0.54 16.5%, 0.6439 19.5%, 0.7263 22.3%, 0.8015 25.3%, 0.8621 28.2%, 0.9094 31.3%, 0.9477 34.5%, 0.9749 37.8%, 0.9943 41.3%, 1.0072 45.3%, 1.0138 49.8%, 1.0145 57%, 1.0022 81.8%, 1)'
const EFFECTS_FAST_LINEAR = 'linear(0, 0.004 1%, 0.0189 2.3%, 0.0423 3.5%, 0.079 5%, 0.1616 7.8%, 0.363 13.8%, 0.466 17%, 0.5584 20.3%, 0.6388 23.5%, 0.7072 26.8%, 0.7684 30.3%, 0.8182 33.8%, 0.8606 37.5%, 0.8995 42%, 0.9294 46.8%, 0.9535 52.3%, 0.9713 58.5%, 0.9835 65.5%, 0.9915 73.8%, 1)'
const EFFECTS_DEFAULT_LINEAR = 'linear(0, 0.0047 1.3%, 0.0209 2.8%, 0.0462 4.3%, 0.0842 6%, 0.1628 9%, 0.3589 15.8%, 0.4555 19.3%, 0.5431 22.8%, 0.6204 26.3%, 0.6872 29.8%, 0.744 33.3%, 0.7948 37%, 0.8365 40.8%, 0.8782 45.5%, 0.9113 50.5%, 0.9379 56%, 0.9589 62.3%, 0.9734 68.8%, 0.9841 76.3%, 0.9922 86.5%, 0.9969 99.8%, 1)'

export const EXPAND_EASE = SPATIAL_DEFAULT_LINEAR
export const COLLAPSE_EASE = EFFECTS_DEFAULT_LINEAR

let linearEasingSupported: boolean | undefined

function supportsLinearEasing(): boolean {
  if (linearEasingSupported !== undefined) return linearEasingSupported
  linearEasingSupported = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
    && CSS.supports('animation-timing-function', 'linear(0, 1)')
  return linearEasingSupported
}

function resolveEasing(linearCurve: string, fallback: string): string {
  return supportsLinearEasing() ? linearCurve : fallback
}

const activeAnimations = new WeakMap<Element, Animation[]>()

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function stopAnimations(el: HTMLElement) {
  const anims = activeAnimations.get(el)
  if (anims) {
    activeAnimations.delete(el)
    for (const anim of anims) anim.cancel()
  }
}

function cleanup(el: HTMLElement) {
  stopAnimations(el)
  el.style.overflow = ''
  el.style.pointerEvents = ''
}

function runAnimations(
  el: HTMLElement,
  specs: Array<{ keyframes: Keyframe[]; options: KeyframeAnimationOptions }>,
  keepForwards: boolean,
  done: () => void
) {
  stopAnimations(el)
  const anims = specs.map((spec) => el.animate(spec.keyframes, spec.options))
  activeAnimations.set(el, anims)
  Promise.all(anims.map((anim) => anim.finished)).then(
    () => {
      if (activeAnimations.get(el) === anims) {
        if (!keepForwards) {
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
    runAnimations(
      el,
      [
        {
          keyframes: [
            { height: '0px', paddingTop: '0px', paddingBottom: '0px' },
            { height: `${targetHeight}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom }
          ],
          options: {
            duration: EXPAND_DURATION_MS,
            easing: resolveEasing(SPATIAL_DEFAULT_LINEAR, 'cubic-bezier(0.22, 1.12, 0.36, 1)'),
            fill: 'none'
          }
        },
        {
          keyframes: [{ opacity: 0 }, { opacity: 1 }],
          options: {
            duration: EXPAND_EFFECTS_DURATION_MS,
            easing: resolveEasing(EFFECTS_FAST_LINEAR, 'cubic-bezier(0.22, 1, 0.36, 1)'),
            fill: 'none'
          }
        }
      ],
      false,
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
    runAnimations(
      el,
      [
        {
          keyframes: [
            {
              height: `${startHeight}px`,
              paddingTop: cs.paddingTop,
              paddingBottom: cs.paddingBottom,
              opacity: Number.isFinite(startOpacity) ? startOpacity : 1
            },
            { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }
          ],
          options: {
            duration: COLLAPSE_DURATION_MS,
            easing: resolveEasing(EFFECTS_DEFAULT_LINEAR, 'cubic-bezier(0.4, 0, 0.2, 1)'),
            fill: 'forwards'
          }
        }
      ],
      true,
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
