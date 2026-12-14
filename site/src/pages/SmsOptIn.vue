<script setup>
// SMS opt-in page (A2P 10DLC). Landlords and property managers opt in only in the KeyOnDuty app,
// with a checkbox unchecked by default (owner decision of 14 Dec 2026: no website form, no
// confirmation text). The checkbox label and text shown here are copied verbatim from
// keyonduty-app shared/i18n en/es "consent.smsLabel" / "consent.smsText" / "consent.version"
// (SMS_CONSENT_TEXT_VERSION) and the two links under it: keep them in sync with the app.
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import PageIntro from '@/components/PageIntro.vue'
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
        <section class="sms__how" aria-labelledby="sms-how-title">
          <h2 id="sms-how-title" class="sms__program-title">{{ t('smsOptIn.howTitle') }}</h2>
          <ol class="sms__steps">
            <li v-for="(step, index) in tm('smsOptIn.steps')" :key="index">{{ step }}</li>
          </ol>
          <figure class="sms__checkbox card" data-test="sms-app-checkbox">
            <figcaption class="sms__checkbox-caption">
              {{ t('smsOptIn.checkbox.caption') }}
            </figcaption>
            <div class="sms__checkbox-row">
              <span class="sms__checkbox-box" aria-hidden="true"></span>
              <div>
                <p class="sms__checkbox-label">{{ t('smsOptIn.checkbox.label') }}</p>
                <p class="sms__checkbox-text">{{ t('smsOptIn.checkbox.text') }}</p>
                <RichText
                  tag="p"
                  class="sms__checkbox-text"
                  :text="t('smsOptIn.checkbox.links')"
                  :localize="lp"
                />
              </div>
            </div>
          </figure>
          <p class="sms__note">{{ t('smsOptIn.checkbox.note') }}</p>
        </section>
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

.sms__steps {
  padding-left: var(--space-6);
  display: grid;
  gap: var(--space-2);
}

.sms__checkbox {
  margin: var(--space-6) 0 var(--space-4);
}

.sms__checkbox-caption {
  margin-bottom: var(--space-4);
  font-size: var(--fs-14);
  color: var(--color-text-muted);
}

.sms__checkbox-row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-3);
  align-items: start;
}

/* Drawn, not an <input>: a picture of the app's unchecked box, not a form control. */
.sms__checkbox-box {
  width: 1.35rem;
  height: 1.35rem;
  margin-top: 0.1rem;
  border: 2px solid var(--color-text-muted);
  border-radius: 4px;
  background: var(--color-white);
}

.sms__checkbox-label {
  font-weight: 600;
}

.sms__checkbox-text {
  margin-top: var(--space-1);
  font-size: var(--fs-14);
  line-height: 1.5;
  color: var(--color-text-muted);
}

.sms__note {
  margin-top: var(--space-3);
  font-size: var(--fs-14);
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
