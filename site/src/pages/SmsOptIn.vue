<script setup>
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import PageIntro from '@/components/PageIntro.vue'
import SmsOptInForm from '@/components/SmsOptInForm.vue'
import RichText from '@/components/RichText.js'

const { t, tm, lp } = useCopy()
usePageHead()
</script>

<template>
  <div>
    <PageIntro
      :eyebrow="t('smsOptIn.eyebrow')"
      :title="t('smsOptIn.h1')"
      :intro="t('smsOptIn.intro')"
    />

    <section class="section">
      <div class="container sms__grid">
        <SmsOptInForm />
        <section class="sms__program" aria-labelledby="sms-program-title">
          <h2 id="sms-program-title" class="sms__program-title">
            {{ t('smsOptIn.programTitle') }}
          </h2>
          <ul class="check-list">
            <RichText
              v-for="(item, index) in tm('smsOptIn.program')"
              :key="index"
              tag="li"
              :text="item"
              :localize="lp"
            />
          </ul>
          <h3 class="sms__samples-title">{{ t('smsOptIn.samplesTitle') }}</h3>
          <ul class="sms__samples">
            <li v-for="(item, index) in tm('smsOptIn.samples')" :key="index">{{ item }}</li>
          </ul>
          <p class="sms__samples-note">{{ t('smsOptIn.samplesNote') }}</p>
        </section>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sms__grid {
  display: grid;
  gap: var(--space-8);
  align-items: start;
}

.sms__program-title {
  margin-bottom: var(--space-4);
  font-size: var(--fs-h3);
}

.sms__samples-title {
  margin-top: var(--space-6);
  margin-bottom: var(--space-3);
  font-size: var(--fs-16);
}

.sms__samples {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-2);
  font-size: var(--fs-14);
}

.sms__samples-note {
  margin-top: var(--space-3);
  font-size: var(--fs-14);
  color: var(--color-text-muted);
}

.sms__samples li {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-bg-alt);
}

@media (min-width: 900px) {
  .sms__grid {
    grid-template-columns: 3fr 2fr;
  }
}
</style>
