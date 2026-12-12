<script setup>
import { computed } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import PageIntro from '@/components/PageIntro.vue'
import FaqList from '@/components/FaqList.vue'
import ContactCta from '@/components/ContactCta.vue'

const { t, tm } = useCopy()

const items = computed(() => [...(tm('shared.faq') || []), ...(tm('faq.more') || [])])

// FAQPage structured data (questions and plain-text answers).
const jsonLd = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.value.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, ''),
    },
  })),
}))

usePageHead({ jsonLd })
</script>

<template>
  <div>
    <PageIntro :eyebrow="t('faq.eyebrow')" :title="t('faq.h1')" :intro="t('faq.intro')" />

    <section class="section" :aria-label="t('faq.h1')">
      <div class="container container--narrow">
        <FaqList :items="items" />
      </div>
    </section>

    <ContactCta />
  </div>
</template>
