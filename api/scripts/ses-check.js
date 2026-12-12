// SES diagnostics. Read-only by default (SES v2 GetAccount).
//   npm run ses:check                              account status (sandbox, quota)
//   node scripts/ses-check.js --send-test TO       also sends ONE test email to TO
import { GetAccountCommand } from '@aws-sdk/client-sesv2';
import { loadConfig, loadDotEnv } from '../src/config.js';
import { createSesProvider } from '../src/providers/email/ses.js';

loadDotEnv();
const config = loadConfig();
if (!config.aws.region) {
  console.error('AWS_REGION is not set.');
  process.exit(1);
}
const ses = createSesProvider(config);

const account = await ses.client.send(new GetAccountCommand({}));
console.log(
  JSON.stringify(
    {
      region: config.aws.region,
      productionAccessEnabled: account.ProductionAccessEnabled,
      sandbox: !account.ProductionAccessEnabled,
      sendingEnabled: account.SendingEnabled,
      enforcementStatus: account.EnforcementStatus,
      sendQuota: account.SendQuota,
      details: account.Details?.ReviewDetails
        ? { reviewStatus: account.Details.ReviewDetails.Status }
        : undefined,
    },
    null,
    2,
  ),
);

const i = process.argv.indexOf('--send-test');
if (i !== -1) {
  const to = process.argv[i + 1];
  if (!to) throw new Error('--send-test needs a recipient');
  const res = await ses.send({
    from: config.mailFrom,
    to,
    subject: '[kod-site-api] SES test',
    text: 'Test message from kod-site-api (ses adapter). No action needed.\n',
    html: '<p>Test message from kod-site-api (ses adapter). No action needed.</p>',
  });
  console.log(`Test email sent. MessageId: ${res.messageId}`);
}
