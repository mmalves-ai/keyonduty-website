<script setup>
// Secondary CTA "Get launch alerts": external link to the parent site's
// launch-alert form (URL from config: vinciUrl + /notify?product=keyonduty).
import { useCopy } from '@/i18n/index.js'
import { siteConfig } from '../../site.config.js'

const { t } = useCopy()
</script>

<template>
  <a :href="siteConfig.launchAlertsUrl" rel="noopener" class="btn btn--secondary">
    {{ t('global.cta.launchAlerts') }}
    <span class="visually-hidden">{{ t('global.cta.launchAlertsHint') }}</span>
  </a>
</template>
