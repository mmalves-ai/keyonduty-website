// SMS opt-in consent text: the single source of truth (A2P 10DLC, docs/ARCHITECTURE.md §4).
// The site shows it next to an UNCHECKED checkbox (GET /api/sms/consent-text) and the API
// stores the exact text and version with every opt-in (POST /api/sms/opt-in).
//
// Changing the wording means a NEW version id (never edit a published version in place):
// stored consent records must keep pointing at the text the person actually saw.

export const SMS_PROGRAM_NAME = 'KeyOnDuty Alerts';

export const SMS_CONSENT_VERSION = 'kod-sms-optin-v1';

export const SMS_CONSENT_TEXTS = {
  // kod-sms-optin-v1 (Dec 12, 2026): first KeyOnDuty text. Alerts for landlords and property
  // managers (ARCHITECTURE §4). Spanish in the formal "usted" register, like the rest of the site.
  'kod-sms-optin-v1': {
    en: 'I expressly agree to receive KeyOnDuty Alerts text messages from Vinci Intelligence LLC (KeyOnDuty) at the mobile number above: account alerts for landlords and property managers, such as new maintenance request, emergency request, vendor update and daily summary notifications. Message frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our SMS Terms and Privacy Policy.',
    es: 'Acepto expresamente recibir mensajes de texto de KeyOnDuty Alerts de Vinci Intelligence LLC (KeyOnDuty) en el número de celular indicado arriba: alertas de cuenta para propietarios y administradores de propiedades, como avisos de nuevas solicitudes de mantenimiento, solicitudes de emergencia, novedades del proveedor y resúmenes diarios. La frecuencia de los mensajes varía. Pueden aplicarse tarifas de mensajes y datos. Responda HELP para obtener ayuda o STOP para darse de baja. El consentimiento no es una condición de compra. Consulte nuestros Términos de SMS y nuestra Política de Privacidad.',
  },
};

/** Current consent text for a locale ("en" | "es"; anything else falls back to English). */
export function consentText(locale = 'en', version = SMS_CONSENT_VERSION) {
  const texts = SMS_CONSENT_TEXTS[version];
  if (!texts) return null;
  return texts[locale] || texts.en;
}
