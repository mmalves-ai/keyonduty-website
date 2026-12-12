# Source this file before any command for keyonduty.com on the shared server.
# It isolates the project from the server's other sites (leadtocall60.com: L2C_*, folder
# /var/www/html/leadtocall; vinci-intelligence.com: VI_*, /var/www/html/vinciintelligence): its own Node 24, PM2
# daemon, MariaDB and logs, all under one folder. The system Node and the global pm2 (used by
# other sites, PM2_HOME=/root/.pm2) are never used.
export KOD_BASE=/var/www/html/keyonduty
export PATH="$KOD_BASE/runtime/node/bin:$KOD_BASE/runtime/pm2/node_modules/.bin:$KOD_BASE/runtime/mariadb/bin:/usr/local/sbin:/usr/sbin:/usr/bin:/sbin:/bin"
export PM2_HOME="$KOD_BASE/run/pm2"
export LOG_DIR="$KOD_BASE/logs"
export KOD_MYCNF="$KOD_BASE/etc/my.cnf"
# Caches, data and temp files stay in the project folder too (never ~/.npm, ~/.local, /tmp).
export npm_config_cache="$KOD_BASE/runtime/npm-cache"
export npm_config_update_notifier=false
export XDG_CACHE_HOME="$KOD_BASE/runtime/cache"
export XDG_CONFIG_HOME="$KOD_BASE/runtime/config"
export XDG_DATA_HOME="$KOD_BASE/runtime/share"      # vitest writes a token here
export XDG_STATE_HOME="$KOD_BASE/runtime/state"
export TMPDIR="$KOD_BASE/tmp"
alias kod-sql='mariadb --defaults-file="$KOD_MYCNF"'   # unix_socket auth as OS user vinci
