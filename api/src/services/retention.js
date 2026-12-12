// Retention (Privacy Policy, "How long we keep data"):
// - contact messages: RETENTION_CONTACT_MONTHS (default 24) months after they were received;
// - SMS consent records: kept while the consent is active (evidence of consent) and deleted
//   RETENTION_SMS_CONSENT_YEARS (default 5) years after it ends (revoked_at).

function monthsBefore(now, months) {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return cutoff;
}

/** Deletes contact messages older than `months`. Returns the number of rows removed. */
export async function purgeContactMessages(db, { months, now = new Date() }) {
  return db('contact_messages').where('created_at', '<', monthsBefore(now, months)).del();
}

/**
 * Deletes SMS consent records revoked more than `years` ago. Active consents (revoked_at NULL)
 * are never deleted here. Returns the number of rows removed.
 */
export async function purgeSmsConsents(db, { years, now = new Date() }) {
  return db('sms_consents')
    .whereNotNull('revoked_at')
    .where('revoked_at', '<', monthsBefore(now, years * 12))
    .del();
}
