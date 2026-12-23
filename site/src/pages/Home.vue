<script setup>
import { computed } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { usePageHead } from '@/composables/usePageHead.js'
import { useProductJsonLd } from '@/composables/useProductJsonLd.js'
import ResponsiveImage from '@/components/ResponsiveImage.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import HowSteps from '@/components/HowSteps.vue'
import RequestCards from '@/components/RequestCards.vue'
import SampleCall from '@/components/SampleCall.vue'
import PlansTable from '@/components/PlansTable.vue'
import ComplianceList from '@/components/ComplianceList.vue'
import FaqList from '@/components/FaqList.vue'
import ContactCta from '@/components/ContactCta.vue'
import AppLink from '@/components/AppLink.vue'
import RichText from '@/components/RichText.js'

const { t, tm, lp } = useCopy()
usePageHead({ jsonLd: useProductJsonLd() })

const faqItems = computed(() => tm('shared.faq') || [])
</script>

<template>
  <div>
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero__inner">
        <div class="hero__copy">
          <p class="eyebrow">{{ t('home.hero.eyebrow') }}</p>
          <h1 id="hero-title" class="hero__title">{{ t('home.hero.h1') }}</h1>
          <p class="hero__sub">{{ t('home.hero.sub') }}</p>
          <div class="hero__actions">
            <AppLink kind="signup" />
            <AppLink kind="demo" variant="secondary" />
          </div>
          <p class="hero__account">
            {{ t('home.hero.haveAccount') }}
            <AppLink kind="login" variant="" />
          </p>
          <ul class="hero__trust">
            <li v-for="(item, index) in tm('home.hero.trust')" :key="index">{{ item }}</li>
          </ul>
        </div>
        <div class="hero__visual">
          <ResponsiveImage
            class="hero__image"
            name="hero-night-v2"
            :alt="t('home.hero.imageAlt')"
            eager
            sizes="(min-width: 1024px) 560px, 100vw"
          />
          <figure class="hero__sample card">
            <figcaption class="hero__sample-head">
              <span class="badge-sample">{{ t('global.sampleBadge') }}</span>
              <span class="visually-hidden">{{ t('home.hero.sampleCard.label') }}</span>
            </figcaption>
            <ol class="hero__sample-lines">
              <li v-for="(line, index) in tm('home.hero.sampleCard.lines')" :key="index">
                <strong>{{ line.title }}</strong>
                <span>
                  {{ line.detail }}
                  <span v-if="line.tag" class="tag tag--urgent">{{ line.tag }}</span>
                </span>
              </li>
            </ol>
          </figure>
        </div>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="product-title">
      <div class="container container--narrow prose">
        <SectionHeading
          id="product-title"
          :eyebrow="t('home.product.eyebrow')"
          :title="t('home.product.title')"
        />
        <p v-for="(p, index) in tm('home.product.paragraphs')" :key="index" class="lead-text">
          {{ p }}
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="steps-title">
      <div class="container">
        <SectionHeading
          id="steps-title"
          :eyebrow="t('home.steps.eyebrow')"
          :title="t('home.steps.title')"
        />
        <HowSteps />
        <p class="section__more">
          <RouterLink :to="lp('/how-it-works')">{{ t('global.cta.howItWorks') }}</RouterLink>
        </p>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="get-title">
      <div class="container container--narrow">
        <SectionHeading
          id="get-title"
          :eyebrow="t('home.whatYouGet.eyebrow')"
          :title="t('home.whatYouGet.title')"
        />
        <ul class="check-list">
          <li v-for="(item, index) in tm('home.whatYouGet.items')" :key="index">{{ item }}</li>
        </ul>
      </div>
    </section>

    <section id="manage" class="section section--warm" aria-labelledby="manage-title">
      <div class="container">
        <SectionHeading
          id="manage-title"
          :eyebrow="t('home.manage.eyebrow')"
          :title="t('home.manage.title')"
          :intro="t('home.manage.intro')"
        />
        <ul class="manage">
          <li
            v-for="(item, index) in tm('home.manage.items')"
            :key="index"
            class="card manage__item"
          >
            <h3 class="manage__title">{{ item.title }}</h3>
            <p>{{ item.body }}</p>
          </li>
        </ul>
      </div>
    </section>

    <section class="section" aria-labelledby="handles-title">
      <div class="container">
        <SectionHeading
          id="handles-title"
          :eyebrow="t('home.handles.eyebrow')"
          :title="t('home.handles.title')"
          :intro="t('home.handles.intro')"
        />
        <RequestCards :with-text="false" />
        <p class="section__more">
          <RouterLink :to="lp('/who-its-for')">{{ t('global.cta.whoItsFor') }}</RouterLink>
        </p>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="sample-title">
      <div class="container container--narrow">
        <SectionHeading
          id="sample-title"
          :eyebrow="t('home.sample.eyebrow')"
          :title="t('home.sample.title')"
          :intro="t('home.sample.intro')"
        />
        <SampleCall />
      </div>
    </section>

    <section class="section" aria-labelledby="plans-title">
      <div class="container">
        <SectionHeading
          id="plans-title"
          :eyebrow="t('home.plans.eyebrow')"
          :title="t('home.plans.title')"
          :intro="t('home.plans.intro')"
        />
        <PlansTable />
        <p class="section__more">
          <RouterLink :to="lp('/pricing')">{{ t('global.cta.pricing') }}</RouterLink>
        </p>
      </div>
    </section>

    <section class="section section--warm" aria-labelledby="guarantee-title">
      <div class="container container--narrow">
        <SectionHeading
          id="guarantee-title"
          :eyebrow="t('home.guarantee.eyebrow')"
          :title="t('home.guarantee.title')"
        />
        <RichText tag="p" class="lead-text" :text="t('home.guarantee.text')" :localize="lp" />
      </div>
    </section>

    <section class="section section--dark" aria-labelledby="compliance-title">
      <div class="container">
        <SectionHeading
          id="compliance-title"
          :eyebrow="t('home.compliance.eyebrow')"
          :title="t('home.compliance.title')"
          :intro="t('home.compliance.intro')"
        />
        <ComplianceList />
        <p class="section__more">
          <RouterLink :to="`${lp('/faq')}#disclosure`">{{ t('home.compliance.link') }}</RouterLink>
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="faq-title">
      <div class="container container--narrow">
        <SectionHeading
          id="faq-title"
          :eyebrow="t('home.faq.eyebrow')"
          :title="t('home.faq.title')"
        />
        <FaqList :items="faqItems" />
        <p class="section__more">
          <RouterLink :to="lp('/faq')">{{ t('global.cta.faq') }}</RouterLink>
        </p>
      </div>
    </section>

    <ContactCta />
  </div>
</template>

<style scoped>
.hero {
  padding-block: var(--space-8) var(--section-pad);
  background: linear-gradient(180deg, var(--color-bg-warm) 0%, var(--color-white) 100%);
}

.hero__inner {
  display: grid;
  gap: var(--space-8);
  align-items: center;
}

.hero__title {
  font-size: var(--fs-display);
}

.hero__sub {
  margin-top: var(--space-4);
  max-width: 38rem;
  font-size: var(--fs-18);
  color: var(--color-text-muted);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.hero__trust {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  margin-top: var(--space-6);
  padding: 0;
  list-style: none;
  font-size: var(--fs-14);
  font-weight: 600;
  color: var(--color-primary);
}

.hero__trust li::before {
  content: '✓ ';
  color: var(--color-accent-dark);
}

.hero__account {
  margin-top: var(--space-4);
  font-size: var(--fs-14);
  color: var(--color-text-muted);
}

.hero__account a {
  font-weight: 600;
}

.hero__visual {
  display: grid;
  gap: var(--space-4);
}

.hero__sample {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
}

.hero__sample-lines {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-2);
  font-size: var(--fs-14);
}

.hero__sample-lines li {
  display: grid;
  padding-left: var(--space-3);
  border-left: 3px solid var(--color-accent);
}

.hero__sample-lines strong {
  color: var(--color-primary);
}

.lead-text {
  font-size: var(--fs-18);
}

.section__more {
  margin-top: var(--space-6);
  font-weight: 600;
}

.section--dark .section__more a {
  color: var(--color-accent-on-dark);
}

@media (min-width: 1024px) {
  .hero {
    padding-top: var(--space-12);
  }

  .hero__inner {
    grid-template-columns: 1.1fr 1fr;
    gap: var(--space-12);
  }

  /* Desktop: the sample card sits under the photo and only tucks over its bottom
     edge, so the photo's subject (the phone and the keys) stays visible; it stays
     inside the container's right edge. */
  .hero__visual {
    gap: 0;
  }

  .hero__sample {
    position: relative;
    margin: calc(-1 * var(--space-10)) 0 0 var(--space-12);
  }
}
.manage {
  display: grid;
  gap: var(--space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.manage__item {
  border-top: 4px solid var(--color-accent);
}

.manage__title {
  margin-bottom: var(--space-2);
  font-size: var(--fs-18);
  color: var(--color-primary);
}

.manage__item p {
  color: var(--color-text-muted);
}

@media (min-width: 768px) {
  .manage {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1100px) {
  .manage {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
