<script setup>
// Public SMS opt-in form (brief section 0c, A2P 10DLC):
// - consent text from GET /api/sms/consent-text?locale= (bundled identical
//   fallback, version "kod-sms-optin-v1"); the prerendered page shows the fallback;
// - checkbox UNCHECKED by default and not bundled with the Terms;
// - submit disabled until the box is checked;
// - POST /api/sms/opt-in with the exact text version and the page URL.
import { computed, nextTick, onMounted, reactive, ref, useId } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { apiRequest, failureKind, isValidEmail, serverFieldErrors, toUsE164 } from '@/lib/api.js'
import { fallbackConsent, fetchConsentText } from '@/lib/smsConsent.js'
import { formatUsPhone } from '../../site.config.js'
import RichText from './RichText.js'

const { t, has, lp, locale } = useCopy()
const uid = useId()
const id = (name) => `${uid}-${name}`

const form = reactive({ phone: '', email: '', consent: false, website: '' })
const errors = reactive({})
const status = ref('idle')
const formError = ref('')
const submittedPhone = ref('')
const successHeading = ref(null)
const consent = ref(fallbackConsent(locale.value))

const canSubmit = computed(() => form.consent === true && status.value !== 'sending')

onMounted(async () => {
  consent.value = await fetchConsentText(locale.value)
})

function validate() {
  const next = {}
  if (!toUsE164(form.phone)) next.phone = t('smsOptIn.states.errors.phone')
  if (form.email.trim() && !isValidEmail(form.email)) next.email = t('smsOptIn.states.errors.email')
  if (!form.consent) next.consent = t('smsOptIn.states.errors.consent')
  return next
}

function setErrors(next) {
  for (const key of Object.keys(errors)) delete errors[key]
  Object.assign(errors, next)
}

const ORDER = ['phone', 'email', 'consent']

async function focusFirstError() {
  await nextTick()
  const first = ORDER.find((k) => errors[k])
  if (first) document.getElementById(id(first))?.focus()
}

async function onSubmit() {
  if (!canSubmit.value) return
  formError.value = ''
  const clientErrors = validate()
  setErrors(clientErrors)
  if (Object.keys(clientErrors).length) {
    await focusFirstError()
    return
  }

  status.value = 'sending'
  const payload = {
    phone: toUsE164(form.phone),
    consent: true,
    consentTextVersion: consent.value.version,
    locale: locale.value,
    pageUrl: typeof window !== 'undefined' ? window.location.href : '',
    website: form.website,
  }
  if (form.email.trim()) payload.email = form.email.trim()

  const res = await apiRequest('/sms/opt-in', { method: 'POST', body: payload })
  if (res.ok) {
    submittedPhone.value = formatUsPhone(payload.phone)
    status.value = 'success'
    await nextTick()
    successHeading.value?.focus()
    return
  }
  status.value = 'error'
  formError.value = t(`smsOptIn.states.errors.${failureKind(res)}`)
  const serverErrors = serverFieldErrors(res, ORDER, (key, text) =>
    has(`smsOptIn.states.errors.${key}`) ? t(`smsOptIn.states.errors.${key}`) : text,
  )
  if (Object.keys(serverErrors).length) {
    setErrors(serverErrors)
    focusFirstError()
  }
}

defineExpose({ form, status, consent, canSubmit, onSubmit })
</script>

<template>
  <div class="sms-form">
    <p class="visually-hidden" aria-live="polite">
      {{ status === 'sending' ? t('smsOptIn.states.sending') : '' }}
    </p>

    <div
      v-if="status === 'success'"
      class="alert alert--success"
      role="status"
      data-state="success"
    >
      <h2 ref="successHeading" tabindex="-1">{{ t('smsOptIn.states.success.h2') }}</h2>
      <p>{{ t('smsOptIn.states.success.text', { phone: submittedPhone }) }}</p>
    </div>

    <form
      v-else
      class="sms-form__form card"
      novalidate
      :aria-busy="status === 'sending' ? 'true' : 'false'"
      @submit.prevent="onSubmit"
    >
      <div v-if="formError" class="alert" role="alert" data-state="error">
        <p>{{ formError }}</p>
      </div>

      <div class="field">
        <label class="field__label" :for="id('phone')">{{ t('smsOptIn.form.phone') }}</label>
        <input
          :id="id('phone')"
          v-model="form.phone"
          class="field__input"
          type="tel"
          name="phone"
          autocomplete="tel-national"
          inputmode="tel"
          maxlength="20"
          required
          :aria-invalid="errors.phone ? 'true' : undefined"
          :aria-describedby="
            [id('phone-hint'), errors.phone ? id('phone-error') : ''].join(' ').trim()
          "
        />
        <p :id="id('phone-hint')" class="field__hint">{{ t('smsOptIn.form.phoneHint') }}</p>
        <p v-if="errors.phone" :id="id('phone-error')" class="field__error">{{ errors.phone }}</p>
      </div>

      <div class="field">
        <label class="field__label" :for="id('email')">{{ t('smsOptIn.form.email') }}</label>
        <input
          :id="id('email')"
          v-model="form.email"
          class="field__input"
          type="email"
          name="email"
          autocomplete="email"
          inputmode="email"
          spellcheck="false"
          maxlength="254"
          :aria-invalid="errors.email ? 'true' : undefined"
          :aria-describedby="errors.email ? id('email-error') : undefined"
        />
        <p v-if="errors.email" :id="id('email-error')" class="field__error">{{ errors.email }}</p>
      </div>

      <div class="field">
        <div class="checkbox">
          <input
            :id="id('consent')"
            v-model="form.consent"
            type="checkbox"
            name="sms_consent"
            :aria-invalid="errors.consent ? 'true' : undefined"
            :aria-describedby="errors.consent ? id('consent-error') : undefined"
            data-test="sms-consent"
          />
          <label :for="id('consent')" :data-version="consent.version">{{ consent.text }}</label>
        </div>
        <p v-if="errors.consent" :id="id('consent-error')" class="field__error">
          {{ errors.consent }}
        </p>
      </div>

      <div class="sms-form__hp" aria-hidden="true">
        <label :for="id('website')">{{ t('contact.form.honeypot') }}</label>
        <input
          :id="id('website')"
          v-model="form.website"
          type="text"
          name="website"
          tabindex="-1"
          autocomplete="off"
        />
      </div>

      <button
        type="submit"
        class="btn btn--primary btn--block"
        :disabled="!canSubmit"
        :aria-describedby="form.consent ? undefined : id('submit-hint')"
        data-test="sms-submit"
      >
        {{ status === 'sending' ? t('smsOptIn.states.sending') : t('smsOptIn.form.submit') }}
      </button>
      <p v-if="!form.consent" :id="id('submit-hint')" class="field__hint">
        {{ t('smsOptIn.form.submitHint') }}
      </p>

      <RichText tag="p" class="field__hint" :text="t('smsOptIn.form.links')" :localize="lp" />
    </form>
  </div>
</template>

<style scoped>
.sms-form__hp {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.sms-form__form {
  display: grid;
  gap: var(--space-5);
}

.sms-form .alert h2 {
  font-size: var(--fs-h3);
  margin-bottom: var(--space-2);
}
</style>
