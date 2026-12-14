<script setup>
// The logo is artwork (never retyped): light variant for the header, dark
// variant (white text) for the footer. Intrinsic size keeps the 1280x320 aspect.
import { computed } from 'vue'
import { useCopy } from '@/i18n/index.js'

const props = defineProps({
  variant: { type: String, default: 'light' },
  height: { type: Number, default: 40 },
})

const { t } = useCopy()
const width = computed(() => Math.round((props.height * 1280) / 320))
const srcset = computed(
  () =>
    `/brand/opt/logo-${props.variant}-256-v2.webp, /brand/opt/logo-${props.variant}-512-v2.webp 2x`,
)
const fallback = computed(() =>
  props.variant === 'dark'
    ? '/brand/logo-horizontal-dark-v2.png'
    : '/brand/logo-horizontal-transparent-v2.png',
)
</script>

<template>
  <picture class="brand-logo">
    <source type="image/webp" :srcset="srcset" />
    <img
      :src="fallback"
      :alt="t('global.logoAlt')"
      :width="width"
      :height="height"
      decoding="async"
    />
  </picture>
</template>

<style scoped>
.brand-logo img {
  width: auto;
  max-width: none;
}
</style>
