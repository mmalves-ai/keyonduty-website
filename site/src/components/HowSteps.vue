<script setup>
import { computed } from 'vue'
import { useCopy } from '@/i18n/index.js'

const { tm } = useCopy()
const steps = computed(() => tm('shared.steps') || [])
</script>

<template>
  <ol class="steps">
    <li v-for="(step, index) in steps" :key="index" class="card steps__item">
      <span class="steps__number" aria-hidden="true">{{ index + 1 }}</span>
      <h3>{{ step.title }}</h3>
      <p>{{ step.text }}</p>
    </li>
  </ol>
</template>

<style scoped>
.steps {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-5);
}

.steps__item {
  display: grid;
  gap: var(--space-3);
  align-content: start;
}

.steps__number {
  display: inline-grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-weight: 800;
}

.steps__item p {
  color: var(--color-text-muted);
}

@media (min-width: 900px) {
  .steps {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
