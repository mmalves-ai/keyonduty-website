// Product JSON-LD (one monthly Offer, information only) for the current locale. The
// description is the product summary (meta.home.description) and the category
// comes from meta.home.category, both in the page's language.
import { computed } from 'vue'
import { useCopy } from '../i18n/index.js'
import { absoluteUrl } from './usePageHead.js'
import { productJsonLd } from '../seo/jsonld.js'

export function useProductJsonLd() {
  const { t, lp } = useCopy()
  return computed(() =>
    productJsonLd({
      description: t('meta.home.description'),
      category: t('meta.home.category'),
      url: absoluteUrl(lp('/')),
      pricingUrl: absoluteUrl(lp('/pricing')),
    }),
  )
}
