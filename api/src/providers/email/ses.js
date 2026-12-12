// Amazon SES v2 adapter (SendEmail with Simple content).
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

export function createSesProvider({ aws }) {
  const clientConfig = { region: aws.region };
  if (aws.accessKeyId && aws.secretAccessKey) {
    clientConfig.credentials = { accessKeyId: aws.accessKeyId, secretAccessKey: aws.secretAccessKey };
  }
  const client = new SESv2Client(clientConfig);

  return {
    name: 'ses',
    client,
    async send({ from, to, replyTo, subject, text, html, headers = {} }) {
      const command = new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: Array.isArray(to) ? to : [to] },
        ReplyToAddresses: replyTo ? [replyTo] : undefined,
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: 'UTF-8' },
            Body: {
              Text: { Data: text, Charset: 'UTF-8' },
              ...(html ? { Html: { Data: html, Charset: 'UTF-8' } } : {}),
            },
            Headers: Object.entries(headers).map(([Name, Value]) => ({ Name, Value })),
          },
        },
      });
      const res = await client.send(command);
      return { messageId: res.MessageId };
    },
  };
}
