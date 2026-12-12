<script setup>
// The website's calls to action (Coming soon): "Contact us" and the secondary
// "Get launch alerts" (the parent site's launch-alert form, KeyOnDuty preselected).
import { useCopy } from '@/i18n/index.js'
import LaunchAlertsLink from './LaunchAlertsLink.vue'

defineProps({
  titleKey: { type: String, default: 'home.contactCta.title' },
  textKey: { type: String, default: 'home.contactCta.text' },
})

const { t, lp } = useCopy()
</script>

<template>
  <section class="section section--warm contact-cta" aria-labelledby="contact-cta-title">
    <div class="container contact-cta__inner">
      <div>
        <h2 id="contact-cta-title">{{ t(titleKey) }}</h2>
        <p class="section__intro">{{ t(textKey) }}</p>
      </div>
      <div class="contact-cta__actions">
        <RouterLink :to="lp('/contact')" class="btn btn--primary">
          {{ t('global.cta.contact') }}
        </RouterLink>
        <LaunchAlertsLink />
      </div>
    </div>
  </section>
</template>

<style scoped>
.contact-cta__inner {
  display: grid;
  gap: var(--space-6);
  align-items: center;
}

.contact-cta__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

@media (min-width: 768px) {
  .contact-cta__inner {
    grid-template-columns: 1fr auto;
  }
}
</style>
