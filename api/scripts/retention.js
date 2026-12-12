// Retention job (run from cron, e.g. daily): `npm run retention`.
import { loadConfig, loadDotEnv } from '../src/config.js';
import { createDb } from '../src/db/knex.js';
import { purgeContactMessages, purgeSmsConsents } from '../src/services/retention.js';

loadDotEnv();
const config = loadConfig();
const db = createDb(config.db);
try {
  const { contactMonths, smsConsentYears } = config.retention;
  const messages = await purgeContactMessages(db, { months: contactMonths });
  console.log(`Removed ${messages} contact message(s) older than ${contactMonths} months.`);
  const consents = await purgeSmsConsents(db, { years: smsConsentYears });
  console.log(`Removed ${consents} SMS consent record(s) revoked more than ${smsConsentYears} years ago.`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
