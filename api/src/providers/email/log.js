// "log" adapter: records messages in memory (tests, local runs). Sends nothing.
import { randomUUID } from 'node:crypto';

const MAX_KEPT = 100;

export function createLogProvider({ logger } = {}) {
  const messages = [];
  return {
    name: 'log',
    messages,
    clear() {
      messages.length = 0;
    },
    async send(message) {
      const messageId = `log-${randomUUID()}`;
      messages.push({ ...message, messageId });
      if (messages.length > MAX_KEPT) messages.shift();
      logger?.info({ to: message.to, template: message.template }, 'email recorded (log provider)');
      return { messageId };
    },
  };
}
