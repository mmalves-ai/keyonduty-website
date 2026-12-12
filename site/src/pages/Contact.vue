<script setup>
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import { formatAddress, siteConfig } from '../../site.config.js'
import PageIntro from '@/components/PageIntro.vue'
import ContactForm from '@/components/ContactForm.vue'
import RichText from '@/components/RichText.js'

const { t } = useCopy()
usePageHead()

const address = formatAddress()
const hasPhone = Boolean(siteConfig.supportPhone)
</script>

<template>
  <div>
    <PageIntro
      :eyebrow="t('contact.eyebrow')"
      :title="t('contact.h1')"
      :intro="t('contact.intro')"
    />

    <section class="section">
      <div class="container contact__grid">
        <ContactForm />
        <aside class="card contact__aside" aria-labelledby="contact-aside-title">
          <h2 id="contact-aside-title" class="contact__aside-title">
            {{ t('contact.aside.title') }}
          </h2>
          <ul>
            <RichText tag="li" :text="t('contact.aside.support')" />
            <RichText tag="li" :text="t('contact.aside.privacy')" />
            <li v-if="hasPhone">
              <a :href="`tel:${siteConfig.supportPhone}`">{{ t('contact.aside.phone') }}</a>
            </li>
          </ul>
          <h3 class="contact__address-title">{{ t('contact.aside.address') }}</h3>
          <address>
            <span>{{ siteConfig.legalName }}</span>
            <span>{{ address }}</span>
          </address>
          <p class="field__hint">{{ t('contact.aside.replyTime') }}</p>
        </aside>
      </div>
    </section>
  </div>
</template>

<style scoped>
.contact__grid {
  display: grid;
  gap: var(--space-8);
  align-items: start;
}

.contact__aside {
  display: grid;
  gap: var(--space-3);
}

.contact__aside ul {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-2);
  overflow-wrap: anywhere;
}

.contact__aside-title {
  font-size: var(--fs-h3);
}

.contact__address-title {
  margin-top: var(--space-3);
  font-size: var(--fs-16);
}

.contact__aside address {
  display: grid;
  font-style: normal;
  color: var(--color-text-muted);
}

@media (min-width: 900px) {
  .contact__grid {
    grid-template-columns: 2fr 1fr;
  }
}
</style>
