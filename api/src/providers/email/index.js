// Email provider selection by EMAIL_PROVIDER: ses | log.
import { createLogProvider } from './log.js';
import { createSesProvider } from './ses.js';

export function createEmailProvider(config, logger) {
  switch (config.emailProvider) {
    case 'ses':
      return createSesProvider(config);
    case 'log':
      return createLogProvider({ logger });
    default:
      throw new Error(`Unknown EMAIL_PROVIDER "${config.emailProvider}" (use ses or log)`);
  }
}
