// Route records for vite-ssg / vue-router: every page once per locale,
// English at the root, Spanish under /es and Portuguese under /pt.
import { DEFAULT_LOCALE, LOCALES, localeRouteName, localizePath, pagesFor } from './paths.js'

const components = {
  home: () => import('../pages/Home.vue'),
  howItWorks: () => import('../pages/HowItWorks.vue'),
  pricing: () => import('../pages/Pricing.vue'),
  whoItsFor: () => import('../pages/WhoItsFor.vue'),
  faq: () => import('../pages/Faq.vue'),
  contact: () => import('../pages/Contact.vue'),
  smsOptIn: () => import('../pages/SmsOptIn.vue'),
  legal: () => import('../pages/legal/LegalPage.vue'),
  notFound: () => import('../pages/NotFound.vue'),
}

function localeRoutes(locale) {
  return pagesFor(locale).map((page) => ({
    name: localeRouteName(page.name, locale),
    path: localizePath(page.path, locale),
    component: components[page.component],
    meta: {
      locale,
      page: page.name,
      metaKey: page.metaKey,
      basePath: page.path,
      legal: page.legal || null,
    },
  }))
}

export const routes = [
  ...LOCALES.filter((l) => l !== DEFAULT_LOCALE).flatMap(localeRoutes),
  ...localeRoutes(DEFAULT_LOCALE),
  // Client-side catch-all (not prerendered: Apache serves dist/404.html for
  // every unknown path, /es/... and /pt/... included).
  {
    name: 'catch-all',
    path: '/:pathMatch(.*)*',
    component: components.notFound,
    // Always English: it must match the single English 404.html it hydrates.
    meta: { locale: DEFAULT_LOCALE, page: 'not-found', metaKey: 'meta.notFound', basePath: '/404' },
  },
]

export default routes
