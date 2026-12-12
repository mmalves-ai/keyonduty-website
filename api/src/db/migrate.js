// Migration runner: `node src/db/migrate.js [latest|rollback|status]`.
import { loadConfig, loadDotEnv } from '../config.js';
import { createDb } from './knex.js';

loadDotEnv();
const command = process.argv[2] || 'latest';
const config = loadConfig();
const db = createDb(config.db);

try {
  if (command === 'latest') {
    const [batch, files] = await db.migrate.latest();
    console.log(
      files.length
        ? `Batch ${batch}: applied ${files.join(', ')}`
        : `Database ${config.db.database} is up to date.`,
    );
  } else if (command === 'rollback') {
    const [batch, files] = await db.migrate.rollback();
    console.log(files.length ? `Rolled back batch ${batch}: ${files.join(', ')}` : 'Nothing to roll back.');
  } else if (command === 'status') {
    const [done, pending] = await db.migrate.list();
    console.log(`Applied: ${done.map((m) => m.name).join(', ') || 'none'}`);
    console.log(`Pending: ${pending.map((m) => m.file).join(', ') || 'none'}`);
  } else {
    console.error(`Unknown command "${command}". Use latest, rollback or status.`);
    process.exitCode = 1;
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
