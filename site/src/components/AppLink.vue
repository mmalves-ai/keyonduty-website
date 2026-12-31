<script setup>
// Outbound link to the product: "Get started" (app signup, optionally with a plan),
// "Log in" (app login) or "Try the live demo" (the demo on the product landing), in
// the page's language (Spanish pages add ?lang=es / use the landing's /es/ page).
// URLs come from config (appUrl, landingUrl): see site.config.js. After hydration they
// also carry the ad click parameters (lib/attribution.js).
import { computed } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { withAttribution } from '@/lib/attribution.js'
import { demoUrl, loginUrl, signupUrl, siteConfig } from '../../site.config.js'

const props = defineProps({
  kind: {
    type: String,
    default: 'signup',
    validator: (value) => ['signup', 'login', 'demo'].includes(value),
  },
  // Signup only: preselect an app plan ('standard' | 'pro').
  plan: { type: String, default: undefined },
  // Button style: 'primary' | 'secondary' | '' (plain link).
  variant: { type: String, default: 'primary' },
})

const { t, locale } = useCopy()

const base = computed(() => {
  if (props.kind === 'login') return loginUrl(siteConfig.appUrl, locale.value)
  if (props.kind === 'demo') return demoUrl(siteConfig.landingUrl, locale.value)
  return signupUrl(siteConfig.appUrl, { plan: props.plan, locale: locale.value })
})
const href = computed(() => withAttribution(base.value))
const label = computed(() => t(`global.cta.${props.kind === 'signup' ? 'getStarted' : props.kind}`))
const classes = computed(() => (props.variant ? ['btn', `btn--${props.variant}`] : []))
</script>

<template>
  <a :href="href" :class="classes" :data-app-link="kind">
    <slot>{{ label }}</slot>
  </a>
</template>
