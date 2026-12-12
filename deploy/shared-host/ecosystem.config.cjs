// PM2 apps of keyonduty.com on the shared server. Run with the project's own PM2
// (source bin/env.sh first: PM2_HOME=/var/www/html/keyonduty/run/pm2). Never with the global
// pm2 or root's PM2, and never next to the other sites' apps (l2c-*, vi-mariadb, corporate-api).
const BASE = '/var/www/html/keyonduty';
const LOGS = `${BASE}/logs`;

module.exports = {
  apps: [
    {
      name: 'kod-mariadb',
      script: `${BASE}/runtime/mariadb/bin/mariadbd`,
      args: `--defaults-file=${BASE}/etc/my.cnf`,
      interpreter: 'none',
      cwd: BASE,
      autorestart: true,
      kill_signal: 'SIGTERM',
      kill_timeout: 60000,
      out_file: `${LOGS}/kod-mariadb.out.log`,
      error_file: `${LOGS}/kod-mariadb.pm2.err.log`,
      merge_logs: true,
    },
    {
      // Website API: contact form and SMS opt-in records only (api/.env is read by the API).
      name: 'kod-site-api',
      script: 'src/server.js',
      cwd: `${BASE}/api`,
      interpreter: `${BASE}/runtime/node/bin/node`,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      env: { NODE_ENV: 'production', PORT: 3032, HOST: '127.0.0.1' },
      max_memory_restart: '200M',
      restart_delay: 3000,
      out_file: `${LOGS}/kod-site-api.out.log`,
      error_file: `${LOGS}/kod-site-api.err.log`,
      merge_logs: true,
      time: false,
      kill_timeout: 10000,
    },
  ],
};
