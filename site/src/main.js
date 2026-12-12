import { ViteSSG } from 'vite-ssg'
import App from './App.vue'
import { routes } from './router/routes.js'
import { loadRouteCopy } from './i18n/index.js'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'

/**
 * Anchor offset: the sticky header's real height plus a small gap (the header
 * has one row on desktop and two or three on phones), else the CSS
 * scroll-padding-top.
 */
export function anchorOffset() {
  if (typeof window === 'undefined') return 88
  const header = document.querySelector('.site-header')
  const height = header ? header.getBoundingClientRect().height : 0
  if (height > 0) return Math.ceil(height) + 16
  const px = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
  return Number.isFinite(px) && px > 0 ? px : 88
}

export const createApp = ViteSSG(
  App,
  {
    routes,
    scrollBehavior(to, from, saved) {
      if (saved) return saved
      if (to.hash) return { el: to.hash, top: anchorOffset() }
      return { top: 0 }
    },
  },
  ({ router }) => {
    router.beforeEach(async (to) => {
      await loadRouteCopy(to)
      return true
    })
  },
  { hydration: true },
)
