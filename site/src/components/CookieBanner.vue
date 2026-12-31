<script setup>
// Cookie notice: accept or decline, with equal weight (lib/consent.js). Mounted client-side only, after hydration.
import { onMounted } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { consentState, initConsent, setChoice } from '@/lib/consent.js'

const { t, lp } = useCopy()

onMounted(() => initConsent())
</script>

<template>
  <section
    v-if="consentState.bannerOpen"
    class="cookie-banner"
    role="region"
    :aria-label="t('global.cookie.label')"
  >
    <div class="cookie-banner__inner">
      <p>
        {{ t('global.cookie.text') }}
        <RouterLink :to="lp('/privacy')">{{ t('global.cookie.more') }}</RouterLink>
      </p>
      <p v-if="consentState.gpc" class="cookie-banner__gpc">{{ t('global.cookie.gpc') }}</p>
      <div class="cookie-banner__actions">
        <button type="button" class="btn btn--navy" @click="setChoice('ok')">
          {{ t('global.cookie.ok') }}
        </button>
        <button type="button" class="btn btn--navy" @click="setChoice('optout')">
          {{ t('global.cookie.optOut') }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cookie-banner {
  position: fixed;
  inset: auto var(--space-3) var(--space-3) var(--space-3);
  z-index: var(--z-banner);
  max-width: 40rem;
  margin-inline: auto;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-white);
  box-shadow: var(--shadow-card);
  font-size: var(--fs-14);
}

.cookie-banner__gpc {
  margin-top: var(--space-2);
  font-weight: 600;
}

.cookie-banner__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.cookie-banner__actions .btn {
  flex: 1 1 9rem;
  min-height: 44px;
  font-size: var(--fs-14);
}
</style>
