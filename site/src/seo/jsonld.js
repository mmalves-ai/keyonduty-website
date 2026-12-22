// JSON-LD builders. Organization is added on every page (App.vue); Product
// with its one monthly Offer (starting price = the app's Standard plan) on the home
// and pricing pages. The product is on sale through the app's signup, so the Offer
// is InStock. No ratings or reviews anywhere (brief rule: no invented ratings).
import { CURRENCY, PLAN } from '@shared/plans.js'
import { siteConfig } from '../../site.config.js'

export function organizationJsonLd(config = siteConfig) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: config.legalName,
    url: config.vinciUrl,
    // No logo here: this Organization is Vinci Intelligence LLC, and the shield is the KeyOnDuty
    // mark (it sits on the Product's Brand below), so search engines do not pin it on Vinci.
    email: config.supportEmail,
    address: {
      '@type': 'PostalAddress',
      streetAddress: config.address.street,
      addressLocality: config.address.city,
      addressRegion: config.address.region,
      postalCode: config.address.postalCode,
      addressCountry: config.address.country,
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: config.supportEmail,
        ...(config.supportPhone ? { telephone: config.supportPhone } : {}),
        areaServed: 'US',
        availableLanguage: ['English', 'Spanish', 'Portuguese'],
      },
    ],
  }
}

/**
 * Product with one monthly Offer (starting price from shared/plans.js).
 * @param {{ description: string, url: string, pricingUrl: string, category?: string, config?: object }} opts
 */
export function productJsonLd({
  description,
  url,
  pricingUrl,
  category = '24/7 maintenance line',
  config = siteConfig,
}) {
  const price = String(PLAN.priceUsd)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: config.siteName,
    description,
    url,
    image: `${config.siteUrl}/og/og-default-v2.jpg`,
    brand: {
      '@type': 'Brand',
      name: config.siteName,
      logo: `${config.siteUrl}/brand/logo-mark-v2.png`,
    },
    manufacturer: { '@type': 'Organization', name: config.legalName, url: config.vinciUrl },
    category,
    offers: [
      {
        '@type': 'Offer',
        name: config.siteName,
        price,
        priceCurrency: CURRENCY,
        availability: 'https://schema.org/InStock',
        url: pricingUrl,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price,
          minPrice: price,
          priceCurrency: CURRENCY,
          unitCode: 'MON',
          referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
        },
      },
    ],
  }
}
