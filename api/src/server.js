// Entry point for PM2 ("kod-site-api") and `npm start`.
import { loadConfig, loadDotEnv } from './config.js';
import { buildApp } from './app.js';

loadDotEnv();
const config = loadConfig();
const app = await buildApp(config);

let closing = false;
async function shutdown(signal) {
  if (closing) return;
  closing = true;
  app.log.info({ signal }, 'shutting down');
  try {
    await app.close();
    process.exit(0);
  } catch (err) {
    app.log.error({ err }, 'shutdown failed');
    process.exit(1);
  }
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

try {
  await app.listen({ host: config.host, port: config.port });
  app.log.info({ emailProvider: app.ctx.emailProvider.name, env: config.env }, 'kod-site-api ready');
} catch (err) {
  app.log.error({ err }, 'failed to start');
  process.exit(1);
}
