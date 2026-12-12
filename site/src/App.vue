<script setup>
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import { useHead } from '@unhead/vue'
import { useRouter } from 'vue-router'
import { useCopy } from './i18n/index.js'
import { siteConfig } from '../site.config.js'
import { organizationJsonLd } from './seo/jsonld.js'
import { consentState } from './lib/consent.js'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'

// Browser-only overlay: loaded after hydration, never prerendered.
const CookieBanner = defineAsyncComponent(() => import('./components/CookieBanner.vue'))

const { t, langTag } = useCopy()
const router = useRouter()
const overlays = ref(false)

useHead({
  htmlAttrs: { lang: computed(() => langTag.value) },
  titleTemplate: (title) => title || siteConfig.siteName,
  script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(organizationJsonLd()) }],
})

// Google Analytics 4 (opt-out model, see lib/analytics.js): browser only, at
// idle after hydration, in its own chunk. The dev server stays silent unless
// VITE_GA_ID is set.
function startAnalytics() {
  if (!siteConfig.gaMeasurementId || (import.meta.env.DEV && !import.meta.env.VITE_GA_ID)) return
  import('./lib/analytics.js').then((m) => m.startAnalytics(router))
}

onMounted(() => {
  const show = () => {
    overlays.value = true
    startAnalytics()
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(show, { timeout: 1500 })
  else window.setTimeout(show, 200)
})
</script>

<template>
  <a class="skip-link" href="#main">{{ t('global.skipLink') }}</a>
  <!-- Mounts at idle, or at once when "Your privacy choices" is clicked earlier. -->
  <CookieBanner v-if="overlays || consentState.bannerOpen" />
  <SiteHeader />
  <main id="main" tabindex="-1">
    <RouterView v-slot="{ Component, route }">
      <component :is="Component" :key="route.path" />
    </RouterView>
  </main>
  <SiteFooter />
</template>
