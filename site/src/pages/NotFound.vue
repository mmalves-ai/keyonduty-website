<script setup>
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'

const { t, lp } = useCopy()
usePageHead({ noindex: true })
</script>

<template>
  <section class="section not-found" aria-labelledby="nf-title">
    <div class="container container--narrow">
      <h1 id="nf-title">{{ t('notFound.h1') }}</h1>
      <p class="not-found__text">{{ t('notFound.text') }}</p>
      <div class="not-found__actions">
        <RouterLink :to="lp('/')" class="btn btn--primary">{{ t('notFound.home') }}</RouterLink>
        <RouterLink :to="lp('/contact')" class="btn btn--secondary">
          {{ t('notFound.contact') }}
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.not-found {
  min-height: 50vh;
}

.not-found__text {
  margin-top: var(--space-4);
  font-size: var(--fs-18);
  color: var(--color-text-muted);
}

.not-found__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}
</style>
