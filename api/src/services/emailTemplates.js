// Contact emails: internal notification + acknowledgement to the sender (en/es/pt),
// as plain text + simple branded HTML (inline styles only, no external assets).
import { escapeHtml } from '../lib/html.js';

export const PRODUCT_NAME = 'KeyOnDuty';
export const LEGAL_NAME = 'Vinci Intelligence LLC';
export const LEGAL_ADDRESS = '8 The Green, Suite A, Dover, DE 19901, United States';

// KeyOnDuty palette (ARCHITECTURE.md section 5, shield identity): navy-900, amber-500 accent on
// dark, navy links (amber text on white fails contrast).
const BRAND = { primary: '#12304a', accent: '#f5a524', link: '#12304a', gray: '#4a5568' };

/**
 * Topic keys and their labels per locale. The labels are the contact form's own labels
 * (site/src/content/{en,es,pt}.json, contact.form.topics), so the acknowledgement names the topic
 * exactly as the visitor chose it; a test keeps them in step. `short` tags the inbox subject.
 */
export const TOPICS = {
  sales: { en: 'Pricing and plans', es: 'Precios y planes', pt: 'Preços e planos', short: 'Pricing' },
  support: {
    en: 'Questions about the product',
    es: 'Preguntas sobre el producto',
    pt: 'Dúvidas sobre o produto',
    short: 'Product',
  },
  privacy: {
    en: 'Privacy or data request',
    es: 'Privacidad o solicitud de datos',
    pt: 'Privacidade ou pedido sobre dados',
    short: 'Privacy',
  },
  partnership: { en: 'Partnership', es: 'Alianza comercial', pt: 'Parceria', short: 'Partnership' },
  other: { en: 'Something else', es: 'Otro tema', pt: 'Outro assunto', short: 'Other' },
};

const ACK = {
  en: {
    subject: 'We received your message',
    greeting: 'Hello,',
    body: (topic) =>
      `Thanks for contacting ${PRODUCT_NAME}. We received your message about "${topic}" and will reply by email as soon as we can.`,
    ignore: "If you didn't send this message, you can ignore this email.",
    team: `The ${PRODUCT_NAME} team`,
    tagline: 'a Vinci Intelligence product',
  },
  es: {
    subject: 'Recibimos su mensaje',
    greeting: 'Hola:',
    body: (topic) =>
      `Gracias por comunicarse con ${PRODUCT_NAME}. Recibimos su mensaje sobre "${topic}" y le responderemos por correo electrónico lo antes posible.`,
    ignore: 'Si usted no envió este mensaje, puede ignorar este correo.',
    team: `El equipo de ${PRODUCT_NAME}`,
    tagline: 'un producto de Vinci Intelligence',
  },
  pt: {
    subject: 'Recebemos a sua mensagem',
    greeting: 'Olá,',
    body: (topic) =>
      `Obrigado por entrar em contato com o ${PRODUCT_NAME}. Recebemos a sua mensagem sobre "${topic}" e responderemos por e-mail assim que possível.`,
    ignore: 'Se você não enviou esta mensagem, pode ignorar este e-mail.',
    team: `Equipe ${PRODUCT_NAME}`,
    tagline: 'um produto Vinci Intelligence',
  },
};

function siteLabel(siteUrl) {
  try {
    return new URL(siteUrl).host;
  } catch {
    return siteUrl;
  }
}

function footerText() {
  return `${LEGAL_NAME} · ${LEGAL_ADDRESS}`;
}

function layout({ lang, bodyHtml, footerHtml }) {
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f6f8">
<div style="max-width:560px;margin:0 auto;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:${BRAND.primary}">
<div style="padding:16px 24px;background:${BRAND.primary};border-bottom:4px solid ${BRAND.accent};color:#ffffff;font-weight:700;font-size:18px">${escapeHtml(PRODUCT_NAME)}</div>
<div style="padding:24px">
${bodyHtml}
<hr style="border:none;border-top:1px solid #e3e6eb;margin:24px 0">
<p style="font-size:12px;color:${BRAND.gray};margin:0">${footerHtml}</p>
</div>
</div>
</body></html>`;
}

/**
 * Acknowledgement to the person who wrote (Reply-To = the support inbox). The address is not
 * verified, so the email carries no visitor-supplied text (not even the name): only our own
 * wording and the topic label chosen from a fixed list.
 */
export function contactAcknowledgement({ topic, locale = 'en', siteUrl }) {
  const t = ACK[locale] || ACK.en;
  const lang = ACK[locale] ? locale : 'en';
  const topicLabel = TOPICS[topic]?.[lang] || topic;
  const site = siteLabel(siteUrl);

  const text = `${t.greeting}

${t.body(topicLabel)}

${t.ignore}

${t.team}
${site}

--
${PRODUCT_NAME}, ${t.tagline}
${footerText()}
`;
  const html = layout({
    lang,
    footerHtml: `${escapeHtml(PRODUCT_NAME)}, ${escapeHtml(t.tagline)}<br>${escapeHtml(footerText())}`,
    bodyHtml: `<p>${escapeHtml(t.greeting)}</p>
<p>${escapeHtml(t.body(topicLabel))}</p>
<p style="color:${BRAND.gray}">${escapeHtml(t.ignore)}</p>
<p>${escapeHtml(t.team)}<br><a href="${escapeHtml(siteUrl)}" style="color:${BRAND.link}">${escapeHtml(site)}</a></p>`,
  });
  return { template: 'contact.acknowledgement', subject: t.subject, text, html };
}

/** Collapses control characters (CR, LF, tab, NUL...) to single spaces, for header values. */
export function oneLine(value) {
  return (
    String(value ?? '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .trim()
  );
}

/** Internal notification to the inbox (Reply-To = the sender, so "Reply" answers them). */
export function contactNotification({ id, data }) {
  const topic = TOPICS[data.topic];
  const subject = `[${PRODUCT_NAME} contact] ${topic?.short || data.topic}: ${oneLine(data.name)}`;
  const rows = [
    ['Message id', String(id)],
    ['Topic', topic?.en || data.topic],
    ['Name', data.name],
    ['Email', data.email],
    ['Company', data.company || ''],
    ['Phone', data.phone || ''],
    ['Locale', data.locale],
    ['Page', data.pageUrl || ''],
  ];
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nMessage:\n${data.message}\n`;
  const html = layout({
    lang: 'en',
    footerHtml: escapeHtml(`${PRODUCT_NAME} website API`),
    bodyHtml: `<table style="border-collapse:collapse;font-size:14px">${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:2px 12px 2px 0;color:${BRAND.gray};vertical-align:top">${escapeHtml(k)}</td><td style="padding:2px 0">${escapeHtml(v)}</td></tr>`,
      )
      .join('')}</table>
<p style="white-space:pre-wrap">${escapeHtml(data.message)}</p>`,
  });
  return { template: 'contact.notification', subject, text, html };
}
