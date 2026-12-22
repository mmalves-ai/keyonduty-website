<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCopy } from '@/i18n/index.js'
import { LOCALES, localizePath, splitLocalePath } from '@/router/paths.js'
import BrandLogo from './BrandLogo.vue'
import AppLink from './AppLink.vue'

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
          <li v-for="item in NAV" :key="item.key" :class="`site-header__nav-${item.key}`">
            <RouterLink :to="lp(item.path)">{{ t(`global.nav.${item.key}`) }}</RouterLink>
          </li>
          <li class="site-header__login">
            <!-- Narrow phones: the short label keeps "Log in" on the nav row (Spanish
                 "Iniciar sesión" wrapped to a third row of its own). -->
            <AppLink kind="login" variant="">
              <span class="site-header__login-long">{{ t('global.cta.login') }}</span>
              <span class="site-header__login-short">{{ t('global.cta.loginShort') }}</span>
            </AppLink>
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
              <!-- Inline SVG flags (U.S., Spain, Brazil): Windows does not draw emoji flags. -->
              <svg
                class="site-header__flag"
                viewBox="0 0 20 14"
                width="20"
                height="14"
                aria-hidden="true"
                focusable="false"
              >
                <template v-if="lang.code === 'en'">
                  <rect width="20" height="14" fill="#fff" />
                  <path fill="#B22234" d="M0 0h20v2H0zM0 4h20v2H0zM0 8h20v2H0zM0 12h20v2H0z" />
                  <rect width="9" height="8" fill="#3C3B6E" />
                  <g fill="#fff">
                    <circle cx="2" cy="1.8" r=".6" />
                    <circle cx="4.5" cy="1.8" r=".6" />
                    <circle cx="7" cy="1.8" r=".6" />
                    <circle cx="3.25" cy="4" r=".6" />
                    <circle cx="5.75" cy="4" r=".6" />
                    <circle cx="2" cy="6.2" r=".6" />
                    <circle cx="4.5" cy="6.2" r=".6" />
                    <circle cx="7" cy="6.2" r=".6" />
                  </g>
                </template>
                <template v-else-if="lang.code === 'es'">
                  <rect width="20" height="14" fill="#AA151B" />
                  <rect y="3.5" width="20" height="7" fill="#F1BF00" />
                </template>
                <template v-else>
                  <rect width="20" height="14" fill="#009C3B" />
                  <path fill="#FFDF00" d="M10 1.6 18.2 7 10 12.4 1.8 7z" />
                  <circle cx="10" cy="7" r="3.1" fill="#002776" />
                </template>
              </svg>
              <span class="site-header__lang-code">{{ lang.code.toUpperCase() }}</span>
            </RouterLink>
          </li>
        </ul>
        <AppLink kind="signup" class="site-header__cta" />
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

/* Small screens: the links (incl. "Log in" to the app) share one full row
   (Spanish labels are longer) and wrap instead of hiding off-screen on very
   narrow phones. */
.site-header__nav ul {
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--space-3);
}

.site-header__nav a {
  padding-inline: 0;
  font-size: var(--fs-14);
}

.site-header__login-short {
  display: none;
}

/* Narrow phones: the nav must stay on one row under the logo row. Spanish and
   Portuguese labels are longer, so there the FAQ link is left to the footer and the
   home page's "Lea todas las preguntas" / "Ler todas as perguntas" (every page still ends with the Contact us button). */
@media (max-width: 479px) {
  .site-header__nav ul {
    gap: 0 var(--space-2);
  }

  .site-header__nav-faq:lang(es),
  .site-header__nav-faq:lang(pt) {
    display: none;
  }

  .site-header__login-long {
    display: none;
  }

  .site-header__login-short {
    display: inline;
  }
}

.site-header__nav a:hover,
.site-header__lang a:hover {
  text-decoration: underline;
}

/* Current page: navy text with an amber underline (amber text on white fails contrast). */
.site-header__nav a.router-link-exact-active {
  color: var(--color-accent-text);
  text-decoration: underline;
  text-decoration-color: var(--color-accent);
  text-decoration-thickness: 3px;
  text-underline-offset: 6px;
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

.site-header__lang a {
  gap: 6px;
}

.site-header__flag {
  display: block;
  flex: none;
  border-radius: 2px;
  box-shadow: 0 0 0 1px rgba(15, 28, 41, 0.18);
}

/* Narrow phones: the flag alone keeps the logo row on one line; the code stays
   readable to screen readers (visually hidden, not removed). */
@media (max-width: 479px) {
  .site-header__lang a {
    padding-inline: 6px;
  }

  .site-header__lang-code {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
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
  white-space: nowrap;
}

/* "Log in" goes to the product app: set apart from the site's own pages on
   wide screens (one header row from 1100px: five links plus the button need
   the room, the Spanish labels are longer). */
@media (min-width: 1100px) {
  .site-header__login {
    margin-left: var(--space-2);
    padding-left: var(--space-2);
    border-left: 1px solid var(--color-border);
  }
}

/* Very narrow phones (up to 359px): the "Get started" button would push the
   logo row past the screen edge; the hero and the closing band still have it. */
@media (max-width: 359px) {
  .site-header__cta {
    display: none;
  }
}

@media (min-width: 1100px) {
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
