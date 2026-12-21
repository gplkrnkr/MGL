#!/usr/bin/env bash
# Deploy the backend (sajinaa-pk/mgl_backend, main) to the server.
#
#   deploy/deploy-backend.sh            back up the database, then deploy origin/main
#   deploy/deploy-backend.sh --check    show what would be deployed; change nothing
#   deploy/deploy-backend.sh --no-backup
#
# Steps, stopping at the first failure:
#  1. The server's checkout must have no local changes and origin/main must be ahead of it.
#  2. pg_dump to ~/backups (skipped with --no-backup, unless migrations changed: the dry run needs it).
#  3. Tag the running image as mgl-backend:rollback-<old commit>.
#  4. Fast-forward to origin/main and build. If the build fails, the checkout goes back.
#  5. If migrations changed: check there's one head, and run them on a copy of the dump first.
#  6. Restart the API (its entrypoint runs the migrations) and smoke-test it.
#  7. Keep the 3 newest rollback images and print the rollback command.
set -Eeuo pipefail
. "$(dirname "$0")/lib.sh"

mode=deploy
backup=1
for arg in "$@"; do
  case "$arg" in
    --check) mode=check ;;
    --no-backup) backup=0 ;;
    -h|--help) sed -n '2,16p' "$0"; exit 0 ;;
    *) die "Unknown option: $arg" ;;
  esac
done

say "Backend: $mode on $MGL_SSH_HOST"
remote "$mode" "$backup" "$MGL_SITE_URL" <<'REMOTE'
set -Eeuo pipefail
# This script reaches the server on stdin, and `docker compose exec` and `run` read stdin too: they
# would swallow the lines after them, and the deploy would stop early and still report success.
# So it's one function, read in full before it runs, with nothing on its stdin.
main() {
mode=$1; backup=$2; site=$3
cd ~/be/mgl_backend

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  git status --short --untracked-files=no
  echo "The server's checkout has local changes to tracked files. Stopping." >&2
  exit 1
fi
git fetch -q origin
old=$(git rev-parse --short HEAD)
new=$(git rev-parse --short origin/main)
if [ "$old" = "$new" ]; then
  echo "The server already runs origin/main ($old). Nothing to deploy."
  exit 0
fi
git merge-base --is-ancestor HEAD origin/main || {
  echo "origin/main ($new) doesn't contain the server's commit ($old), so it can't fast-forward." >&2
  exit 1
}
migrations=$(git diff --name-only HEAD origin/main -- migrations/ | wc -l)
echo "Server runs $old; origin/main is $new. Changed migration files: $migrations"
git log --oneline HEAD..origin/main
if [ "$mode" = check ]; then
  echo "(--check: nothing changed)"
  exit 0
fi

ts=$(date -u +%Y%m%d-%H%M%S)
dump=""
if [ "$backup" = 1 ] || [ "$migrations" -gt 0 ]; then
  [ "$backup" = 1 ] || echo "Migrations changed, so a dump is taken anyway for the dry run."
  mkdir -p ~/backups
  dump=~/backups/mgl-$ts-pre-$new.dump
  (umask 077 && docker compose exec -T db pg_dump -U mgl -Fc mgl > "$dump.part")
  mv "$dump.part" "$dump"
  echo "Database dump: $dump ($(du -h "$dump" | cut -f1))"
fi

rollback_image=mgl-backend:rollback-$old
docker tag mgl_backend-api:latest "$rollback_image"
echo "Running image saved as $rollback_image"

# Until the new API is up, a failure puts the checkout back; the old container keeps running.
restore_checkout() { git reset -q --hard "$old"; echo "Checkout put back to $old. The running API is unchanged." >&2; }
trap restore_checkout ERR
git merge -q --ff-only origin/main
docker compose build -q api
echo "Built $new"

if [ "$migrations" -gt 0 ]; then
  heads=$(docker compose run --rm --no-deps --entrypoint "" api alembic heads | grep -c '(head)' || true)
  [ "$heads" = 1 ] || { echo "Expected one migration head, found $heads." >&2; false; }
  echo "Dry run of the migrations on a copy of the dump (mgl_migtest)"
  drop_migtest() { docker compose exec -T db dropdb -U mgl --if-exists mgl_migtest; }
  drop_migtest
  docker compose exec -T db createdb -U mgl mgl_migtest
  docker compose exec -T db pg_restore -U mgl -d mgl_migtest --no-owner < "$dump"
  docker compose run --rm --no-deps --entrypoint "" \
    -e DATABASE_URL=postgresql://mgl:mgl@db:5432/mgl_migtest api alembic upgrade head || { drop_migtest; false; }
  drop_migtest
  echo "Dry run OK"
fi
trap - ERR

rollback="cd ~/be/mgl_backend && git reset --hard $old && docker tag $rollback_image mgl_backend-api:latest && docker compose up -d api"
fail() {
  echo "$1" >&2
  echo "Roll back with:  $rollback" >&2
  [ -z "$dump" ] || echo "Database dump from before this deploy: $dump" >&2
  exit 1
}

docker compose up -d api
for _ in $(seq 1 45); do
  curl -fsS http://127.0.0.1:8000/health >/dev/null 2>&1 && break
  sleep 2
done
curl -fsS http://127.0.0.1:8000/health >/dev/null || fail "The API didn't come up. Logs: docker compose logs api --tail 50"

check() {  # check URL EXPECTED_STATUS [curl options]
  local url=$1 want=$2; shift 2
  local got
  got=$(curl -s -o /dev/null -w '%{http_code}' "$@" "$url")
  [ "$got" = "$want" ] || fail "Smoke test: $url gave $got, expected $want"
  echo "  $got $url"
}
echo "Smoke tests"
check "$site/health" 200
check "$site/api/jobs" 200
check "$site/api/profile/me" 401
check "$site/api/auth/otp/request" 404 -X POST -H 'Content-Type: application/json' -d '{"phone":"+910000000000"}'
echo "  migrations: $(docker compose exec -T api alembic current 2>/dev/null | tail -1)"

# Keep the 3 newest rollback images (mgl-backend:*); untag the rest and drop dangling layers.
docker images mgl-backend --format '{{.CreatedAt}}|{{.Repository}}:{{.Tag}}' | sort -r | tail -n +4 \
  | cut -d'|' -f2 | xargs -r docker rmi >/dev/null
docker image prune -f >/dev/null

# Keep the 10 newest dumps made by deploys. Dumps made by hand (any other name) are left alone.
# The names start with a UTC time, so sorting by name sorts by age.
find ~/backups -maxdepth 1 -type f -name 'mgl-[0-9]*-pre-*.dump' | sort -r | tail -n +11 \
  | while read -r old_dump; do rm -f -- "$old_dump"; echo "Removed old dump $(basename "$old_dump")"; done

echo
echo "Deployed $new (was $old)."
echo "Roll back with:  $rollback"
[ -z "$dump" ] || echo "Database dump from before this deploy: $dump"
[ "$migrations" = 0 ] || echo "Migrations ran: rolling back the code doesn't undo them (alembic downgrade, or restore the dump)."
}
main "$@" </dev/null
REMOTE
