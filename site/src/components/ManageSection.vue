<script setup>
// Beyond the phone line: equipment inventory, service history, tenant invoices and the
// portfolio view. Shown on the home page and on "How it works" (copy in shared.manage).
import { useCopy } from '@/i18n/index.js'
import SectionHeading from './SectionHeading.vue'

const { t, tm } = useCopy()
</script>

<template>
  <section id="manage" class="section section--warm" aria-labelledby="manage-title">
    <div class="container">
      <SectionHeading
        id="manage-title"
        :eyebrow="t('shared.manage.eyebrow')"
        :title="t('shared.manage.title')"
        :intro="t('shared.manage.intro')"
      />
      <ul class="manage">
        <li
          v-for="(item, index) in tm('shared.manage.items')"
          :key="index"
          class="card manage__item"
        >
          <h3 class="manage__title">{{ item.title }}</h3>
          <p>{{ item.body }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.manage {
  display: grid;
  gap: var(--space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.manage__item {
  border-top: 4px solid var(--color-accent);
}

.manage__title {
  margin-bottom: var(--space-2);
  font-size: var(--fs-18);
  color: var(--color-primary);
}

.manage__item p {
  color: var(--color-text-muted);
}

@media (min-width: 768px) {
  .manage {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1100px) {
  .manage {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
