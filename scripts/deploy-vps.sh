#!/usr/bin/env bash
set -euo pipefail

if [[ $(id -un) != d3crm ]]; then
  echo 'Run this script as d3crm.' >&2
  exit 1
fi

cd /var/www/d3crm-v3
export PM2_HOME=/var/lib/d3crm/.pm2
exec 9>/var/lib/d3crm/deploy.lock
flock -n 9

check_checkout() {
  local status
  status=$(git status --porcelain=v1 --untracked-files=all)
  if [[ -n $status ]]; then
    printf 'Deployment stopped. The production checkout has local changes.\n%s\n' "$status" >&2
    exit 1
  fi

  git ls-files --others --ignored --exclude-standard --directory -z |
    while IFS= read -r -d '' path; do
      case "$path" in
        .env|.env.local|.env.production.local|.next/|node_modules/) ;;
        *) printf 'Deployment stopped. Unexpected ignored path: %s\n' "$path" >&2; exit 1 ;;
      esac
    done
}

check_checkout
if [[ $(git symbolic-ref --short HEAD) != main ]]; then
  echo 'Deployment requires the main branch.' >&2
  exit 1
fi

git fetch origin main
revision=$(git rev-parse --verify FETCH_HEAD)
git merge --ff-only "$revision"
if [[ $(git rev-parse HEAD) != "$revision" ]]; then
  echo 'Deployment stopped. Local main includes commits outside fetched origin/main.' >&2
  exit 1
fi
check_checkout

rm -rf /var/lib/d3crm/next-backup
if [[ -d .next ]]; then
  cp -a .next /var/lib/d3crm/next-backup
fi
pnpm install --frozen-lockfile
pnpm build
pm2 reload d3crm --update-env
printf '%s\n' "$revision" > /var/lib/d3crm/deployed-revision
