#!/bin/bash
# Started by user vinci's crontab (@reboot). Starts this project's PM2 apps (kod-mariadb,
# kod-site-api) from bin/ecosystem.config.cjs (the source of truth, kept current by autodeploy)
# in a clean environment. No `pm2 save` needed; pm2-logrotate comes back with the daemon.
# Touches nothing of the other projects on the server.
exec env -i HOME="${HOME:-/home/vinci}" LANG=C.UTF-8 /bin/bash -c '
  . /var/www/html/keyonduty/bin/env.sh
  rm -f "$KOD_BASE/run/mariadb.sock" "$KOD_BASE/run/mariadb.pid"
  exec pm2 start "$KOD_BASE/bin/ecosystem.config.cjs" >>"$LOG_DIR/boot.log" 2>&1'
