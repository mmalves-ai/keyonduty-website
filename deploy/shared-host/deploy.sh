#!/bin/bash
# Manual trigger for the server's autodeploy (run on your machine). Deploys what is on GitHub
# main, with the same tests, build, rollback and lock as the every-minute cron run. Uploading
# from a local working tree is intentionally not possible: main is the only source. The server
# reads the public repository anonymously over HTTPS (https://github.com/mmalves-ai/keyonduty-website.git;
# etc/repo-url on the server overrides it, e.g. SSH + Deploy Key if the repository goes private).
#   deploy/shared-host/deploy.sh          deploy main now (everything, even if already deployed)
#   deploy/shared-host/deploy.sh status   last result, log tail, this project's PM2 apps
# Overrides: KOD_SSH_KEY (default ~/.ssh/vinci_deploy_ed25519), KOD_SSH_HOST (default vinci@147.93.15.35).
set -euo pipefail
KEY="${KOD_SSH_KEY:-$HOME/.ssh/vinci_deploy_ed25519}"
HOST="${KOD_SSH_HOST:-vinci@147.93.15.35}"
BASE=/var/www/html/keyonduty
SSH=(ssh -o IdentitiesOnly=yes -i "$KEY" "$HOST")

case "${1:-}" in
  status)
    "${SSH[@]}" "echo \"repository: \$(cat $BASE/etc/repo-url 2>/dev/null || echo 'https://github.com/mmalves-ai/keyonduty-website.git (default)')\"; \
      cat $BASE/run/deploy/status.json 2>/dev/null || echo 'no deploy yet'; tail -n 30 $BASE/logs/autodeploy.log 2>/dev/null; \
      . $BASE/bin/env.sh && pm2 ls"
    ;;
  '')
    # --force waits for a cron run in progress instead of skipping.
    "${SSH[@]}" "$BASE/bin/autodeploy.sh --force; rc=\$?; cat $BASE/run/deploy/status.json; tail -n 15 $BASE/logs/autodeploy.log; exit \$rc"
    ;;
  *)
    echo "usage: $0 [status]" >&2
    exit 2
    ;;
esac
