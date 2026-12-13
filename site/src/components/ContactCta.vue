<script setup>
// Closing call to action: "Get started" (product app signup) and "Contact us",
// plus the "Try the live demo" link (product landing).
import { useCopy } from '@/i18n/index.js'
import AppLink from './AppLink.vue'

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
        <AppLink kind="signup" />
        <RouterLink :to="lp('/contact')" class="btn btn--secondary">
          {{ t('global.cta.contact') }}
        </RouterLink>
        <AppLink kind="demo" variant="" class="contact-cta__demo" />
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
  align-items: center;
  gap: var(--space-3);
}

.contact-cta__demo {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-weight: 600;
}

@media (min-width: 768px) {
  .contact-cta__inner {
    grid-template-columns: 1fr auto;
  }
}
</style>
