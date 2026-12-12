// Product JSON-LD (one monthly Offer, information only) for the current locale. The
// description is the product summary (meta.home.description).
import { computed } from 'vue'
import { useCopy } from '../i18n/index.js'
import { absoluteUrl } from './usePageHead.js'
import { productJsonLd } from '../seo/jsonld.js'

export function useProductJsonLd() {
  const { t, lp } = useCopy()
  return computed(() =>
    productJsonLd({
      description: t('meta.home.description'),
      url: absoluteUrl(lp('/')),
      pricingUrl: absoluteUrl(lp('/pricing')),
    }),
  )
}
