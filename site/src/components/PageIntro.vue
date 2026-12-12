<script setup>
import RichText from './RichText.js'
import { useCopy } from '@/i18n/index.js'

defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  intro: { type: String, default: '' },
})

const { lp } = useCopy()
</script>

<template>
  <header class="page-intro section--dark">
    <div class="container">
      <p v-if="eyebrow" class="eyebrow page-intro__eyebrow">{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <RichText v-if="intro" tag="p" class="page-intro__text" :text="intro" :localize="lp" />
    </div>
  </header>
</template>

<style scoped>
.page-intro {
  padding-block: var(--space-12) var(--space-10);
}

.page-intro h1 {
  max-width: 48rem;
  color: var(--color-on-dark);
}

.page-intro__eyebrow {
  color: var(--color-accent-on-dark);
}

.page-intro__text {
  margin-top: var(--space-4);
  max-width: var(--measure);
  font-size: var(--fs-18);
  color: var(--color-on-dark-muted);
}

.page-intro__text :deep(a) {
  color: var(--color-on-dark);
}
</style>
