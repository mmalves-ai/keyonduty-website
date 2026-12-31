// What the visitor is looking at right now ("pricing" on screen, "sample_call" playing).
// Components report it here and know nothing about tracking: lib/pixel.js, when the visitor
// accepted cookies, turns each into one ViewContent per page load. Nothing is stored or sent
// from this file.
import { reactive } from 'vue'

export const activeViews = reactive(new Set())

export function setView(name, active) {
  if (active) activeViews.add(name)
  else activeViews.delete(name)
}

/** Keep `name` active while at least a quarter of the element is on screen. Returns a stop function. */
export function observeView(element, name) {
  if (!element || typeof IntersectionObserver !== 'function') return () => {}
  const observer = new IntersectionObserver(
    (entries) => setView(name, entries.at(-1).intersectionRatio >= 0.25),
    { threshold: 0.25 },
  )
  observer.observe(element)
  return () => {
    observer.disconnect()
    setView(name, false)
  }
}
