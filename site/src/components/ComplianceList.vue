<script setup>
import { computed } from 'vue'
import { useCopy } from '@/i18n/index.js'

const { tm } = useCopy()
const items = computed(() => tm('shared.compliance') || [])
</script>

<template>
  <ul class="compliance">
    <li v-for="(item, index) in items" :key="index" class="compliance__item">
      <h3>{{ item.title }}</h3>
      <p>{{ item.text }}</p>
    </li>
  </ul>
</template>

<style scoped>
.compliance {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-5);
}

.compliance__item {
  padding: var(--space-5);
  border-left: 4px solid var(--color-accent-on-dark);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: rgba(255, 255, 255, 0.06);
}

.compliance__item h3 {
  margin-bottom: var(--space-2);
}

.compliance__item p {
  color: var(--color-on-dark-muted);
}

@media (min-width: 768px) {
  .compliance {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
