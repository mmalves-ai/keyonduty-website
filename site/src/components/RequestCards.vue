<script setup>
// Request types KeyOnDuty handles, each with a photo and an "Emergency" /
// "Routine" label in text (color only reinforces it).
import { useCopy } from '@/i18n/index.js'
import ResponsiveImage from './ResponsiveImage.vue'

defineProps({
  headingLevel: { type: Number, default: 3 },
  withText: { type: Boolean, default: true },
})

const { t } = useCopy()
const REQUESTS = ['leak', 'heat', 'power', 'repair']
</script>

<template>
  <ul class="request-cards">
    <li v-for="key in REQUESTS" :key="key" class="card request-cards__item">
      <ResponsiveImage
        :name="`request-${key}`"
        :alt="t(`whoItsFor.items.${key}.imageAlt`)"
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
      />
      <component :is="`h${headingLevel}`">{{ t(`whoItsFor.items.${key}.name`) }}</component>
      <p>
        <span class="tag" :class="`tag--${t(`whoItsFor.items.${key}.kind`)}`">
          {{ t(`whoItsFor.kinds.${t(`whoItsFor.items.${key}.kind`)}`) }}
        </span>
      </p>
      <p v-if="withText" class="request-cards__text">{{ t(`whoItsFor.items.${key}.text`) }}</p>
    </li>
  </ul>
</template>

<style scoped>
.request-cards {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-5);
}

.request-cards__item {
  display: grid;
  gap: var(--space-3);
  align-content: start;
  padding: var(--space-4);
}

.request-cards__text {
  color: var(--color-text-muted);
}

@media (min-width: 640px) {
  .request-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .request-cards {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
