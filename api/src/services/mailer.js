// Thin wrapper adding the sender address to every message.
// Logs a template id, never the subject: notification subjects carry the visitor's name.
export function createMailer({ provider, from, logger }) {
  return {
    provider,
    async send(message) {
      const res = await provider.send({ from, ...message });
      logger?.info(
        { to: message.to, template: message.template || 'unknown', messageId: res.messageId },
        'email sent',
      );
      return res;
    },
  };
}
