#!/usr/bin/env bash
# Build the website (mgl_web) from main and publish it on the server.
#
#   deploy/deploy-site.sh                 test, build and publish origin/main
#   deploy/deploy-site.sh --check         test and build only; publish nothing
#   deploy/deploy-site.sh --skip-tests
#
# Steps, stopping at the first failure:
#  1. This checkout must be on main, clean, and the same as origin/main.
#  2. npm ci, the tests (vitest) and the build, with Node from .nvmrc or 22.23.4.
#  3. Upload into /var/www/releases/<UTC time>-site and switch the /var/www/mgl-site link to it.
#  4. Smoke-test the live site. If that fails, the link is switched back automatically.
#  5. Keep the 3 newest releases (and always the live and previous ones) and print the rollback.
set -euo pipefail
. "$(dirname "$0")/lib.sh"

mode=deploy
tests=1
for arg in "$@"; do
  case "$arg" in
    --check) mode=check ;;
    --skip-tests) tests=0 ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    *) die "Unknown option: $arg" ;;
  esac
done

cd "$REPO_ROOT"
say "Website: checking the checkout"
git fetch -q origin
branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$mode" = deploy ]; then
  [ "$branch" = main ] || die "Check out main first (on $branch)."
  [ -z "$(git status --porcelain)" ] || die "The checkout has uncommitted changes."
  [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || die "main isn't the same as origin/main. Pull or push first."
fi
sha=$(git rev-parse --short HEAD)
echo "Building $sha ($branch)"

say "Website: install, test and build"
node_version=22.23.4
[ -f mgl_web/.nvmrc ] && node_version=$(tr -d '[:space:]' < mgl_web/.nvmrc)
if [ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]; then
  set +u
  . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" >/dev/null
  nvm use -s "$node_version" >/dev/null || die "Install Node $node_version with: nvm install $node_version"
  set -u
fi
[ "$(node -v)" = "v$node_version" ] || die "Need Node $node_version, found $(node -v)."
(
  cd mgl_web
  npm ci --no-audit --no-fund --loglevel=error
  [ "$tests" = 0 ] || npm test --silent
  npm run build --silent
)
for f in index.html home.html; do
  [ -f "mgl_web/dist/$f" ] || die "The build has no $f."
done
printf '%s\n' "$sha" > mgl_web/dist/REVISION

if [ "$mode" = check ]; then
  echo "(--check: built $sha in mgl_web/dist; nothing published)"
  exit 0
fi

release="$(date -u +%Y%m%d-%H%M%S)-site"
tarball="$(mktemp -t mgl-site.XXXXXX.tgz)"
trap 'rm -f "$tarball"' EXIT
tar -C mgl_web/dist -czf "$tarball" .

say "Website: uploading release $release"
remote_put "$tarball" "/tmp/$release.tgz"

say "Website: publishing"
remote "$release" "$MGL_SITE_URL" <<'REMOTE'
set -euo pipefail
release=$1; site=$2
releases=/var/www/releases
link=/var/www/mgl-site
dir=$releases/$release

mkdir "$dir"
tar -xzf "/tmp/$release.tgz" -C "$dir"
rm -f "/tmp/$release.tgz"
chmod -R a+rX "$dir"
previous=$(readlink -f "$link")

switch_to() {  # atomic: a new link, then rename it over the old one
  sudo ln -sfn "$1" "$link.next"
  sudo mv -Tf "$link.next" "$link"
}
switch_to "$dir"
echo "Live: $dir (was $previous)"

failed=""
check() {  # check PATH EXPECTED_STATUS
  local got
  got=$(curl -s -o /dev/null -w '%{http_code}' "$site$1")
  echo "  $got $1"
  [ "$got" = "$2" ] || failed="$failed $1"
}
echo "Smoke tests"
check / 200
check /login 200
check /jobs 200
check /sitemap.xml 200
asset=$(grep -o '/assets/[^"]*\.js' "$dir/index.html" | head -1)
if [ -n "$asset" ]; then check "$asset" 200; else failed="$failed (no script in index.html)"; fi

if [ -n "$failed" ]; then
  switch_to "$previous"
  echo "Smoke tests failed:$failed. Switched back to $previous." >&2
  exit 1
fi

# Keep the 3 newest releases, plus the live and previous ones.
ls -1d "$releases"/*-site | sort -r | tail -n +4 | while read -r old; do
  [ "$old" = "$dir" ] || [ "$old" = "$previous" ] || sudo rm -rf -- "$old"
done

echo
echo "Published $release."
echo "Roll back with:  sudo ln -sfn $previous $link.next && sudo mv -Tf $link.next $link"
REMOTE
