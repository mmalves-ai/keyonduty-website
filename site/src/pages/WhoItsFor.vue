<script setup>
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import PageIntro from '@/components/PageIntro.vue'
import RequestCards from '@/components/RequestCards.vue'
import ContactCta from '@/components/ContactCta.vue'

const { t, tm } = useCopy()
usePageHead()
</script>

<template>
  <div>
    <PageIntro
      :eyebrow="t('whoItsFor.eyebrow')"
      :title="t('whoItsFor.h1')"
      :intro="t('whoItsFor.intro')"
    />

    <section class="section" aria-labelledby="handles-title">
      <div class="container">
        <h2 id="handles-title" class="section__title">{{ t('whoItsFor.handlesTitle') }}</h2>
        <p class="section__intro who__intro">{{ t('whoItsFor.handlesIntro') }}</p>
        <RequestCards :heading-level="3" />
        <aside class="who__safety" aria-labelledby="safety-title">
          <h3 id="safety-title">{{ t('whoItsFor.lifeSafety.title') }}</h3>
          <p>{{ t('whoItsFor.lifeSafety.text') }}</p>
        </aside>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="fit-title">
      <div class="container container--narrow">
        <h2 id="fit-title" class="who__title">{{ t('whoItsFor.fitTitle') }}</h2>
        <ul class="check-list">
          <li v-for="(item, index) in tm('whoItsFor.fit')" :key="index">{{ item }}</li>
        </ul>
      </div>
    </section>

    <ContactCta />
  </div>
</template>

<style scoped>
.who__intro {
  margin-bottom: var(--space-8);
}

.who__safety {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-8);
  padding: var(--space-5);
  border-left: 4px solid var(--color-alert);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: var(--color-bg-alt);
}

.who__title {
  margin-bottom: var(--space-6);
}
</style>
