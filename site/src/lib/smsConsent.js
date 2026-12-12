// SMS opt-in consent text (docs/ARCHITECTURE.md §4). The single source of truth is
// GET /api/sms/consent-text; this bundled copy (same text, same version) is
// shown only when the API cannot be reached.
import { apiRequest } from './api.js'

export const SMS_CONSENT_VERSION = 'kod-sms-optin-v1'

export const FALLBACK_CONSENT_TEXT = {
  en: 'I expressly agree to receive KeyOnDuty Alerts text messages from Vinci Intelligence LLC (KeyOnDuty) at the mobile number above: account alerts for landlords and property managers, such as new maintenance request, emergency request, vendor update and daily summary notifications. Message frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our SMS Terms and Privacy Policy.',
  es: 'Acepto expresamente recibir mensajes de texto de KeyOnDuty Alerts de Vinci Intelligence LLC (KeyOnDuty) en el número de celular indicado arriba: alertas de cuenta para propietarios y administradores de propiedades, como avisos de nuevas solicitudes de mantenimiento, solicitudes de emergencia, novedades del proveedor y resúmenes diarios. La frecuencia de los mensajes varía. Pueden aplicarse tarifas de mensajes y datos. Responda HELP para obtener ayuda o STOP para darse de baja. El consentimiento no es una condición de compra. Consulte nuestros Términos de SMS y nuestra Política de Privacidad.',
}

/** Bundled consent text for a locale. */
export function fallbackConsent(locale = 'en') {
  return {
    version: SMS_CONSENT_VERSION,
    text: FALLBACK_CONSENT_TEXT[locale] || FALLBACK_CONSENT_TEXT.en,
    source: 'bundled',
  }
}

/** Fetch the consent text; falls back to the bundled copy on any failure. */
export async function fetchConsentText(locale = 'en', { fetchImpl } = {}) {
  const res = await apiRequest(`/sms/consent-text?locale=${encodeURIComponent(locale)}`, {
    fetchImpl,
  })
  const data = res.data
  if (res.ok && data && typeof data.text === 'string' && data.text && data.version) {
    return { version: String(data.version), text: data.text, source: 'api' }
  }
  return fallbackConsent(locale)
}
