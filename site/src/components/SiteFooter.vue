<script setup>
import { useCopy } from '@/i18n/index.js'
import { formatAddress, formatUsPhone, siteConfig } from '../../site.config.js'
import { openPrivacyChoices } from '@/lib/consent.js'
import BrandLogo from './BrandLogo.vue'
import AppLink from './AppLink.vue'

const { t, lp } = useCopy()

const LEGAL = [
  { key: 'terms', path: '/terms' },
  { key: 'privacy', path: '/privacy' },
  { key: 'smsTerms', path: '/sms-terms' },
  { key: 'acceptableUse', path: '/acceptable-use' },
  { key: 'smsOptIn', path: '/sms-opt-in' },
  { key: 'dataDeletion', path: '/data-deletion' },
]
const PRODUCT = [
  { key: 'howItWorks', path: '/how-it-works' },
  { key: 'pricing', path: '/pricing' },
  { key: 'whoItsFor', path: '/who-its-for' },
  { key: 'faq', path: '/faq' },
  { key: 'contact', path: '/contact' },
]

const address = formatAddress()
const phone = siteConfig.supportPhone
const phoneLabel = phone ? formatUsPhone(phone) : ''
// Build-time constant (vite.config.js define): same value at prerender and hydration.
const year = __BUILD_YEAR__
</script>

<template>
  <footer class="site-footer section--dark">
    <div class="container site-footer__grid">
      <div class="site-footer__brand">
        <BrandLogo variant="dark" :height="48" />
        <p class="site-footer__tagline">{{ t('global.footer.tagline') }}</p>
        <p>
          <a :href="siteConfig.vinciUrl" rel="noopener">{{ t('global.footer.productOf') }}</a>
        </p>
      </div>

      <nav :aria-label="t('global.footer.companyHeading')">
        <h2 class="site-footer__heading">{{ t('global.footer.companyHeading') }}</h2>
        <ul>
          <li v-for="item in PRODUCT" :key="item.key">
            <RouterLink :to="lp(item.path)">{{ t(`global.footer.links.${item.key}`) }}</RouterLink>
          </li>
          <li><AppLink kind="signup" variant="" /></li>
          <li><AppLink kind="login" variant="" /></li>
          <li><AppLink kind="demo" variant="" /></li>
        </ul>
      </nav>

      <nav :aria-label="t('global.footer.legalHeading')">
        <h2 class="site-footer__heading">{{ t('global.footer.legalHeading') }}</h2>
        <ul>
          <li v-for="item in LEGAL" :key="item.key">
            <RouterLink :to="lp(item.path)">{{ t(`global.footer.links.${item.key}`) }}</RouterLink>
          </li>
          <li>
            <button type="button" class="site-footer__link-button" @click="openPrivacyChoices">
              {{ t('global.footer.privacyChoices') }}
            </button>
          </li>
        </ul>
      </nav>

      <div>
        <h2 class="site-footer__heading">{{ t('global.footer.contactHeading') }}</h2>
        <address class="site-footer__address">
          <span>{{ siteConfig.legalName }}</span>
          <span>{{ address }}</span>
          <span>
            {{ t('global.footer.support') }}:
            <a :href="`mailto:${siteConfig.supportEmail}`">{{ siteConfig.supportEmail }}</a>
          </span>
          <span v-if="phone">
            {{ t('global.footer.phone') }}:
            <a :href="`tel:${phone}`">{{ phoneLabel }}</a>
          </span>
        </address>
      </div>
    </div>
    <div class="container">
      <p class="site-footer__bottom">{{ t('global.footer.copyright', { year }) }}</p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  padding-block: var(--space-12) var(--space-8);
  font-size: var(--fs-14);
}

.site-footer__grid {
  display: grid;
  gap: var(--space-8);
}

.site-footer__brand :deep(img) {
  height: 40px;
}

.site-footer__tagline {
  margin-top: var(--space-4);
  max-width: 28rem;
  color: var(--color-on-dark-muted);
}

.site-footer__brand p + p {
  margin-top: var(--space-2);
}

.site-footer__heading {
  margin-bottom: var(--space-3);
  font-size: var(--fs-14);
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-on-dark);
}

.site-footer ul {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-1);
}

.site-footer a,
.site-footer__link-button {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  color: var(--color-on-dark);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  text-decoration-color: rgba(255, 255, 255, 0.4);
}

.site-footer a:hover,
.site-footer__link-button:hover {
  text-decoration-color: var(--color-accent-on-dark);
}

.site-footer__link-button {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  font-size: inherit;
}

.site-footer__address {
  display: grid;
  gap: var(--space-1);
  font-style: normal;
  color: var(--color-on-dark-muted);
}

.site-footer__bottom {
  margin-top: var(--space-10);
  padding-top: var(--space-6);
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  color: var(--color-on-dark-muted);
}

@media (min-width: 768px) {
  .site-footer__grid {
    grid-template-columns: 1.4fr 1fr 1fr 1.4fr;
  }
}
</style>
