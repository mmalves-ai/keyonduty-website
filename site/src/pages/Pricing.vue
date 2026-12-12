<script setup>
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import { useProductJsonLd } from '@/composables/useProductJsonLd.js'
import PageIntro from '@/components/PageIntro.vue'
import PlansTable from '@/components/PlansTable.vue'
import ContactCta from '@/components/ContactCta.vue'
import RichText from '@/components/RichText.js'

const { t, tm, lp } = useCopy()
usePageHead({ jsonLd: useProductJsonLd() })
</script>

<template>
  <div>
    <PageIntro
      :eyebrow="t('pricing.eyebrow')"
      :title="t('pricing.h1')"
      :intro="t('pricing.intro')"
    />

    <section class="section" :aria-label="t('pricing.tableCaption')">
      <div class="container">
        <PlansTable :heading-level="2" />
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="billing-title">
      <div class="container container--narrow">
        <h2 id="billing-title" class="pricing__title">{{ t('pricing.detailsTitle') }}</h2>
        <ul class="check-list">
          <RichText
            v-for="(item, index) in tm('pricing.details')"
            :key="index"
            tag="li"
            :text="item"
            :localize="lp"
          />
        </ul>
      </div>
    </section>

    <ContactCta title-key="pricing.questions.title" text-key="pricing.questions.text" />
  </div>
</template>

<style scoped>
.pricing__title {
  margin-bottom: var(--space-6);
}
</style>
