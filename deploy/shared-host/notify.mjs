// Owner notification for autodeploy.sh: node bin/notify.mjs "<subject>" "<body>".
// Sends one plain-text e-mail to CONTACT_INBOX with the API's own SES settings (api/.env), using
// the API's installed AWS SDK. Best effort: exits 1 when SES is not configured (EMAIL_PROVIDER is
// still "log" until the domain is verified) or refuses the message.
import { createRequire } from 'node:module';

const BASE = '/var/www/html/keyonduty';
const [subject = 'autodeploy', body = ''] = process.argv.slice(2);

try {
  process.loadEnvFile(`${BASE}/api/.env`);
} catch (err) {
  console.error(`notify: cannot read api/.env (${err.code || err.message})`);
  process.exit(1);
}
const { MAIL_FROM, CONTACT_INBOX, AWS_REGION, EMAIL_PROVIDER } = process.env;
if (EMAIL_PROVIDER !== 'ses' || !MAIL_FROM || !CONTACT_INBOX || !AWS_REGION) {
  console.error('notify: SES not configured in api/.env (EMAIL_PROVIDER=ses, MAIL_FROM, CONTACT_INBOX, AWS_REGION)');
  process.exit(1);
}

let SESv2Client;
let SendEmailCommand;
try {
  const require = createRequire(`${BASE}/api/package.json`);
  ({ SESv2Client, SendEmailCommand } = require('@aws-sdk/client-sesv2'));
} catch {
  console.error('notify: @aws-sdk/client-sesv2 is not installed in api/node_modules');
  process.exit(1);
}

try {
  await new SESv2Client({ region: AWS_REGION }).send(
    new SendEmailCommand({
      FromEmailAddress: MAIL_FROM,
      Destination: { ToAddresses: [CONTACT_INBOX] },
      Content: {
        Simple: {
          Subject: { Data: `[keyonduty.com deploy] ${subject}`.slice(0, 200), Charset: 'UTF-8' },
          Body: { Text: { Data: body.slice(0, 100000), Charset: 'UTF-8' } },
        },
      },
    }),
  );
  console.log('notify: sent');
} catch (err) {
  console.error(`notify: ${err.name}: ${err.message}`);
  process.exit(1);
}
