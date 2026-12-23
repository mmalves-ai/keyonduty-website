<script setup>
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import PageIntro from '@/components/PageIntro.vue'
import HowSteps from '@/components/HowSteps.vue'
import ManageSection from '@/components/ManageSection.vue'
import ComplianceList from '@/components/ComplianceList.vue'
import ContactCta from '@/components/ContactCta.vue'

const { t, tm } = useCopy()
usePageHead()
</script>

<template>
  <div>
    <PageIntro
      :eyebrow="t('howItWorks.eyebrow')"
      :title="t('howItWorks.h1')"
      :intro="t('howItWorks.intro')"
    />

    <section class="section" aria-labelledby="hiw-steps">
      <div class="container">
        <h2 id="hiw-steps" class="section__title hiw__title">{{ t('howItWorks.stepsTitle') }}</h2>
        <HowSteps />
      </div>
    </section>

    <section class="section section--alt">
      <div class="container hiw__details">
        <section
          v-for="(block, index) in tm('howItWorks.details')"
          :key="index"
          class="card"
          :aria-labelledby="`hiw-detail-${index}`"
        >
          <h2 :id="`hiw-detail-${index}`" class="hiw__detail-title">{{ block.title }}</h2>
          <ul class="check-list">
            <li v-for="(item, i) in block.items" :key="i">{{ item }}</li>
          </ul>
        </section>
      </div>
    </section>

    <ManageSection />

    <section class="section section--dark" aria-labelledby="hiw-compliance">
      <div class="container">
        <p class="eyebrow">{{ t('home.compliance.eyebrow') }}</p>
        <h2 id="hiw-compliance" class="section__title hiw__title">
          {{ t('home.compliance.title') }}
        </h2>
        <ComplianceList />
      </div>
    </section>

    <ContactCta />
  </div>
</template>

<style scoped>
.hiw__title {
  margin-bottom: var(--space-8);
}

.hiw__details {
  display: grid;
  gap: var(--space-5);
}

.hiw__detail-title {
  margin-bottom: var(--space-4);
  font-size: var(--fs-h3);
}

@media (min-width: 900px) {
  .hiw__details {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
