<script setup>
// Contact form -> POST /api/contact (ARCHITECTURE section 4).
// States: idle | sending | success | error (invalid, rate limited, server).
// Hidden honeypot field "website": people never see or fill it.
import { nextTick, reactive, ref, useId } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { apiRequest, failureKind, isValidEmail, serverFieldErrors, toUsE164 } from '@/lib/api.js'
import { marketingAllowed } from '@/lib/consent.js'
import { siteConfig } from '../../site.config.js'
import RichText from './RichText.js'

const TOPICS = ['sales', 'support', 'privacy', 'partnership', 'other']
const LIMITS = { name: [2, 80], company: 120, message: [10, 3000] }

const { t, has, lp, locale } = useCopy()
const uid = useId()
const id = (name) => `${uid}-${name}`

const form = reactive({
  name: '',
  email: '',
  company: '',
  phone: '',
  topic: 'sales',
  message: '',
  website: '',
})
const errors = reactive({})
const status = ref('idle')
const formError = ref('')
const submittedEmail = ref('')
const successHeading = ref(null)

function validate() {
  const next = {}
  const name = form.name.trim()
  if (name.length < LIMITS.name[0] || name.length > LIMITS.name[1]) {
    next.name = t('contact.states.errors.name')
  }
  if (!isValidEmail(form.email)) next.email = t('contact.states.errors.email')
  if (form.phone.trim() && !toUsE164(form.phone)) next.phone = t('contact.states.errors.phone')
  if (form.message.trim().length < LIMITS.message[0]) {
    next.message = t('contact.states.errors.message')
  }
  return next
}

function setErrors(next) {
  for (const key of Object.keys(errors)) delete errors[key]
  Object.assign(errors, next)
}

const ORDER = ['name', 'email', 'company', 'phone', 'topic', 'message']

async function focusFirstError() {
  await nextTick()
  const first = ORDER.find((key) => errors[key])
  if (first) document.getElementById(id(first))?.focus()
}

function describedBy(field, hint) {
  return (
    [errors[field] ? id(`${field}-error`) : '', hint || ''].filter(Boolean).join(' ') || undefined
  )
}

// Only the fact that the form was sent: never the name, email, phone or message.
function reportLead(eventId) {
  if (!eventId || !siteConfig.metaPixelId || !marketingAllowed()) return
  import('@/lib/pixel.js').then((m) => m.trackLead(eventId, 'contact')).catch(() => {})
}

async function onSubmit() {
  if (status.value === 'sending') return
  formError.value = ''
  const clientErrors = validate()
  setErrors(clientErrors)
  if (Object.keys(clientErrors).length) {
    focusFirstError()
    return
  }

  status.value = 'sending'
  const phone = form.phone.trim()
  const payload = {
    name: form.name.trim(),
    email: form.email.trim(),
    topic: form.topic,
    message: form.message.trim(),
    locale: locale.value,
    website: form.website,
  }
  if (form.company.trim()) payload.company = form.company.trim()
  if (phone) payload.phone = toUsE164(phone)

  const res = await apiRequest('/contact', { method: 'POST', body: payload })
  if (res.ok) {
    submittedEmail.value = payload.email
    status.value = 'success'
    reportLead(res.data?.eventId)
    await nextTick()
    successHeading.value?.focus()
    return
  }
  status.value = 'error'
  formError.value = t(`contact.states.errors.${failureKind(res)}`)
  const serverErrors = serverFieldErrors(res, ORDER, (key, text) =>
    has(`contact.states.errors.${key}`) ? t(`contact.states.errors.${key}`) : text,
  )
  if (Object.keys(serverErrors).length) {
    setErrors(serverErrors)
    focusFirstError()
  }
}

defineExpose({ form, status, formError, onSubmit })
</script>

<template>
  <div class="contact-form">
    <p class="visually-hidden" aria-live="polite">
      {{ status === 'sending' ? t('contact.states.sending') : '' }}
    </p>

    <div
      v-if="status === 'success'"
      class="alert alert--success"
      role="status"
      data-state="success"
    >
      <h2 ref="successHeading" tabindex="-1">{{ t('contact.states.success.h2') }}</h2>
      <p>{{ t('contact.states.success.text', { email: submittedEmail }) }}</p>
    </div>

    <form
      v-else
      class="contact-form__form"
      novalidate
      :aria-busy="status === 'sending' ? 'true' : 'false'"
      @submit.prevent="onSubmit"
    >
      <div v-if="formError" class="alert" role="alert" data-state="error">
        <p>{{ formError }}</p>
      </div>

      <div class="contact-form__row">
        <div class="field">
          <label class="field__label" :for="id('name')">{{ t('contact.form.name') }}</label>
          <input
            :id="id('name')"
            v-model="form.name"
            class="field__input"
            type="text"
            name="name"
            autocomplete="name"
            required
            :maxlength="LIMITS.name[1]"
            :aria-invalid="errors.name ? 'true' : undefined"
            :aria-describedby="describedBy('name')"
          />
          <p v-if="errors.name" :id="id('name-error')" class="field__error">{{ errors.name }}</p>
        </div>

        <div class="field">
          <label class="field__label" :for="id('email')">{{ t('contact.form.email') }}</label>
          <input
            :id="id('email')"
            v-model="form.email"
            class="field__input"
            type="email"
            name="email"
            autocomplete="email"
            inputmode="email"
            spellcheck="false"
            required
            maxlength="254"
            :aria-invalid="errors.email ? 'true' : undefined"
            :aria-describedby="describedBy('email')"
          />
          <p v-if="errors.email" :id="id('email-error')" class="field__error">
            {{ errors.email }}
          </p>
        </div>
      </div>

      <div class="contact-form__row">
        <div class="field">
          <label class="field__label" :for="id('company')">{{ t('contact.form.company') }}</label>
          <input
            :id="id('company')"
            v-model="form.company"
            class="field__input"
            type="text"
            name="company"
            autocomplete="organization"
            :maxlength="LIMITS.company"
            :aria-invalid="errors.company ? 'true' : undefined"
            :aria-describedby="describedBy('company')"
          />
          <p v-if="errors.company" :id="id('company-error')" class="field__error">
            {{ errors.company }}
          </p>
        </div>

        <div class="field">
          <label class="field__label" :for="id('phone')">{{ t('contact.form.phone') }}</label>
          <input
            :id="id('phone')"
            v-model="form.phone"
            class="field__input"
            type="tel"
            name="phone"
            autocomplete="tel-national"
            inputmode="tel"
            maxlength="20"
            :aria-invalid="errors.phone ? 'true' : undefined"
            :aria-describedby="describedBy('phone', id('phone-hint'))"
          />
          <p :id="id('phone-hint')" class="field__hint">{{ t('contact.form.phoneHint') }}</p>
          <p v-if="errors.phone" :id="id('phone-error')" class="field__error">
            {{ errors.phone }}
          </p>
        </div>
      </div>

      <div class="field">
        <label class="field__label" :for="id('topic')">{{ t('contact.form.topic') }}</label>
        <select
          :id="id('topic')"
          v-model="form.topic"
          class="field__input"
          name="topic"
          required
          :aria-invalid="errors.topic ? 'true' : undefined"
          :aria-describedby="describedBy('topic')"
        >
          <option v-for="key in TOPICS" :key="key" :value="key">
            {{ t(`contact.form.topics.${key}`) }}
          </option>
        </select>
        <p v-if="errors.topic" :id="id('topic-error')" class="field__error">{{ errors.topic }}</p>
      </div>

      <div class="field">
        <label class="field__label" :for="id('message')">{{ t('contact.form.message') }}</label>
        <textarea
          :id="id('message')"
          v-model="form.message"
          class="field__input"
          name="message"
          rows="6"
          required
          :maxlength="LIMITS.message[1]"
          :placeholder="t('contact.form.messagePlaceholder')"
          :aria-invalid="errors.message ? 'true' : undefined"
          :aria-describedby="describedBy('message')"
        />
        <p v-if="errors.message" :id="id('message-error')" class="field__error">
          {{ errors.message }}
        </p>
      </div>

      <div class="contact-form__hp" aria-hidden="true">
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

      <RichText tag="p" class="field__hint" :text="t('contact.form.privacyNote')" :localize="lp" />

      <button type="submit" class="btn btn--primary" :disabled="status === 'sending'">
        {{ status === 'sending' ? t('contact.states.sending') : t('contact.form.submit') }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.contact-form__form {
  display: grid;
  gap: var(--space-5);
}

.contact-form__row {
  display: grid;
  gap: var(--space-5);
}

.contact-form__form textarea {
  min-height: 9rem;
  resize: vertical;
}

.contact-form__hp {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.contact-form .alert h2 {
  font-size: var(--fs-h3);
  margin-bottom: var(--space-2);
}

@media (min-width: 640px) {
  .contact-form__row {
    grid-template-columns: 1fr 1fr;
  }

  .contact-form__form .btn {
    justify-self: start;
  }
}
</style>
