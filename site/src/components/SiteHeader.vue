<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCopy } from '@/i18n/index.js'
import { LOCALES, localizePath, splitLocalePath } from '@/router/paths.js'
import BrandLogo from './BrandLogo.vue'

const route = useRoute()
const { t, lp, locale } = useCopy()

const NAV = [
  { key: 'howItWorks', path: '/how-it-works' },
  { key: 'pricing', path: '/pricing' },
  { key: 'faq', path: '/faq' },
  { key: 'contact', path: '/contact' },
]

// The 404 page exists in English only; switching from it goes to the home page.
const basePath = computed(() => {
  const path = route.meta?.basePath || splitLocalePath(route.path).path
  return path === '/404' ? '/' : path
})
const languages = computed(() =>
  LOCALES.map((l) => ({
    code: l,
    href: localizePath(basePath.value, l),
    label: t(`global.language.${l}`),
  })),
)
</script>

<template>
  <header class="site-header">
    <div class="container site-header__inner">
      <RouterLink :to="lp('/')" class="site-header__logo" :aria-label="t('global.homeLabel')">
        <BrandLogo :height="40" />
      </RouterLink>

      <nav class="site-header__nav" :aria-label="t('global.navLabel')">
        <ul>
          <li v-for="item in NAV" :key="item.key">
            <RouterLink :to="lp(item.path)">{{ t(`global.nav.${item.key}`) }}</RouterLink>
          </li>
        </ul>
      </nav>

      <div class="site-header__actions">
        <ul class="site-header__lang" :aria-label="t('global.language.label')">
          <li v-for="lang in languages" :key="lang.code">
            <RouterLink
              :to="lang.href"
              :hreflang="lang.code"
              :lang="lang.code"
              :aria-current="lang.code === locale ? 'true' : undefined"
              :title="lang.label"
            >
              {{ lang.code.toUpperCase() }}
            </RouterLink>
          </li>
        </ul>
        <RouterLink :to="lp('/contact')" class="btn btn--primary site-header__cta">
          {{ t('global.cta.contact') }}
        </RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  background: rgba(255, 255, 255, 0.97);
  border-bottom: 1px solid var(--color-border);
}

.site-header__inner {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'logo actions'
    'nav nav';
  align-items: center;
  gap: var(--space-2) var(--space-4);
  padding-block: var(--space-2);
}

.site-header__logo {
  grid-area: logo;
  display: inline-flex;
}

.site-header__logo :deep(img) {
  height: 32px;
}

.site-header__nav {
  grid-area: nav;
}

.site-header__nav ul,
.site-header__lang {
  display: flex;
  gap: var(--space-1);
  list-style: none;
  margin: 0;
  padding: 0;
}

.site-header__nav a,
.site-header__lang a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding-inline: var(--space-3);
  border-radius: var(--radius-sm);
  font-weight: 600;
  color: var(--color-primary);
  text-decoration: none;
  white-space: nowrap;
}

.site-header__nav li:first-child a {
  padding-left: 0;
}

/* Small screens: the four links share one full row (Spanish labels are
   longer) and wrap instead of hiding off-screen on very narrow phones. */
.site-header__nav ul {
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--space-3);
}

.site-header__nav a {
  padding-inline: 0;
  font-size: var(--fs-14);
}

.site-header__nav a:hover,
.site-header__lang a:hover {
  text-decoration: underline;
}

.site-header__nav a.router-link-exact-active {
  color: var(--color-accent-text);
}

.site-header__actions {
  grid-area: actions;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-2);
  min-width: 0;
}

.site-header__lang a {
  padding-inline: var(--space-2);
  font-size: var(--fs-14);
  color: var(--color-text-muted);
}

.site-header__lang a[aria-current='true'] {
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.site-header__cta {
  min-height: 44px;
  padding: 0.5rem 0.9rem;
  font-size: var(--fs-14);
}

/* Narrow phones (up to 399px, which covers the common 360-390px widths):
   "Contact" stays in the nav row; the duplicate header button ("Contáctenos"
   is one unbreakable word) would push the row past the screen edge. */
@media (max-width: 399px) {
  .site-header__cta {
    display: none;
  }
}

@media (min-width: 900px) {
  .site-header__inner {
    grid-template-columns: auto 1fr auto;
    grid-template-areas: 'logo nav actions';
    min-height: var(--header-height);
  }

  .site-header__logo :deep(img) {
    height: 40px;
  }

  .site-header__nav ul {
    flex-wrap: nowrap;
    justify-content: center;
    gap: var(--space-1);
  }

  .site-header__nav a,
  .site-header__nav li:first-child a {
    padding-inline: var(--space-3);
    font-size: var(--fs-16);
  }

  .site-header__cta {
    font-size: var(--fs-16);
  }
}
</style>
