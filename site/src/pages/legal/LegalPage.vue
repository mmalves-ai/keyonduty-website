<script setup>
// Shared layout for the legal pages: every heading, paragraph and list of
// legal.<page> from the copy files, the "Last updated" line and, on the
// Spanish pages, the "English version prevails" notice. A section's
// "phoneParagraph" (help by e-mail or the U.S. support line) replaces its
// paragraphs when a support phone is configured; without one, the paragraphs show.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import { siteConfig } from '../../../site.config.js'
import RichText from '@/components/RichText.js'
import PageIntro from '@/components/PageIntro.vue'

const route = useRoute()
const { t, tm, lp, locale, langTag } = useCopy()
const key = `legal.${route.meta.legal}`
usePageHead()

/** Long date in the page language, e.g. "December 7, 2026". */
function formatDate(iso, tag) {
  const date = new Date(`${iso}T12:00:00Z`)
  return new Intl.DateTimeFormat(tag, { dateStyle: 'long', timeZone: 'UTC' }).format(date)
}

const updated = computed(() =>
  t('legal.updatedLabel', { date: formatDate(siteConfig.legalUpdated, langTag.value) }),
)

function slugify(text, index) {
  const slug = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || `section-${index + 1}`
}

const sections = computed(() => {
  const list = tm(`${key}.sections`)
  return (Array.isArray(list) ? list : []).map((section, index) => {
    const withPhone = section.phoneParagraph && siteConfig.supportPhone
    const paragraphs = withPhone ? [section.phoneParagraph] : [...(section.paragraphs || [])]
    return {
      id: slugify(section.h2, index),
      h2: section.h2,
      paragraphs,
      list: section.list || [],
    }
  })
})
</script>

<template>
  <article class="legal">
    <PageIntro :title="t(`${key}.title`)" :intro="updated" />

    <div class="section legal__body">
      <div class="container container--narrow">
        <p v-if="locale !== 'en'" class="alert alert--info legal__notice" role="note">
          {{ t('legal.translationNotice') }}
        </p>
        <div class="prose legal__prose">
          <RichText tag="p" class="legal__intro" :text="t(`${key}.intro`)" :localize="lp" />
          <section
            v-for="section in sections"
            :key="section.id"
            class="legal__section"
            :aria-labelledby="section.id"
          >
            <h2 :id="section.id">{{ section.h2 }}</h2>
            <RichText
              v-for="(paragraph, p) in section.paragraphs"
              :key="`p${p}`"
              tag="p"
              :text="paragraph"
              :localize="lp"
            />
            <ul v-if="section.list.length">
              <RichText
                v-for="(item, i) in section.list"
                :key="`l${i}`"
                tag="li"
                :text="item"
                :localize="lp"
              />
            </ul>
          </section>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.legal__notice {
  margin-bottom: var(--space-8);
}

.legal__prose {
  max-width: var(--measure);
  line-height: 1.65;
}

.legal__intro {
  font-size: var(--fs-18);
}

.legal__section > :deep(* + *) {
  margin-top: var(--space-4);
}

.legal__section h2 {
  margin-top: var(--space-10);
  padding-top: var(--space-8);
  border-top: 1px solid var(--color-border);
  font-size: var(--fs-h3);
}

.legal__prose :deep(a) {
  overflow-wrap: anywhere;
}
</style>
