<script setup>
// Secondary CTA "Get launch alerts": external link to the parent site's
// launch-alert form in the page's language (URL from config: vinciUrl +
// [/es]/notify?product=keyonduty).
import { computed } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { launchAlertsUrl, siteConfig } from '../../site.config.js'

const { t, locale } = useCopy()
const href = computed(() => launchAlertsUrl(siteConfig.vinciUrl, locale.value))
</script>

<template>
  <a :href="href" rel="noopener" class="btn btn--secondary">
    {{ t('global.cta.launchAlerts') }}
    <span class="visually-hidden">{{ t('global.cta.launchAlertsHint') }}</span>
  </a>
</template>
