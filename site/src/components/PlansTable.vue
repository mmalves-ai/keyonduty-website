<script setup>
// The single monthly plan as information (Coming soon, nothing to buy): "Starting
// at" price and the doors note from shared/plans.js, "What you get" and the billing note.
import { PLAN } from '@shared/plans.js'
import { useCopy } from '@/i18n/index.js'

defineProps({
  headingLevel: { type: Number, default: 3 },
})

const { t, tm } = useCopy()
</script>

<template>
  <div class="plans">
    <article class="card plans__card" aria-labelledby="plan-name">
      <component :is="`h${headingLevel}`" id="plan-name" class="plans__name">
        {{ t('shared.plans.name') }}
      </component>
      <p class="plans__summary">{{ t('shared.plans.summary') }}</p>
      <p class="plans__price">
        <span class="plans__from">{{ t('shared.plans.startingAt') }}</span>
        <span class="plans__currency">{{ t('shared.plans.currency') }}</span>
        <span class="plans__amount">{{ PLAN.priceUsd }}</span>
        <span class="plans__period">{{ t('shared.plans.perMonth') }}</span>
        <span class="plans__doors">{{ t('shared.plans.doors') }}</span>
      </p>
      <p class="plans__status">
        <span class="status-chip">{{ t('global.status') }}</span>
        <span>{{ t('shared.plans.status') }}</span>
      </p>
      <p class="plans__includes">{{ t('shared.plans.includesTitle') }}</p>
      <ul class="check-list">
        <li v-for="(item, index) in tm('shared.plans.includes')" :key="index">
          {{ item }}
        </li>
      </ul>
      <p class="plans__note">{{ t('shared.plans.note') }}</p>
    </article>
  </div>
</template>

<style scoped>
.plans__card {
  display: grid;
  gap: var(--space-4);
  align-content: start;
  max-width: 36rem;
  margin-inline: auto;
  border: 2px solid var(--color-primary);
}

.plans__summary {
  color: var(--color-text-muted);
}

.plans__price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1);
  color: var(--color-primary);
}

.plans__from {
  width: 100%;
  font-weight: 600;
  color: var(--color-text-muted);
}

.plans__currency {
  font-weight: 600;
}

.plans__amount {
  font-size: 2.5rem;
  font-weight: 800;
  line-height: 1;
}

.plans__period {
  color: var(--color-text-muted);
}

.plans__doors {
  width: 100%;
  font-weight: 600;
}

.plans__status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  font-size: var(--fs-14);
  color: var(--color-text-muted);
}

.plans__includes {
  font-weight: 700;
  color: var(--color-primary);
}

.plans__note {
  font-weight: 600;
  color: var(--color-primary);
}
</style>
