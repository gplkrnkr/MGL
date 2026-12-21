# Shared by deploy-backend.sh and deploy-site.sh. Source it; don't run it.
#
# Server details live in deploy/deploy.env (gitignored, copy deploy.env.example), so they stay out
# of this public repo. Any of them can also be set in the environment.

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$DEPLOY_DIR/.." && pwd)"

if [ -f "$DEPLOY_DIR/deploy.env" ]; then
  # shellcheck source=/dev/null
  . "$DEPLOY_DIR/deploy.env"
fi

: "${MGL_INSTANCE_ID:?Set MGL_INSTANCE_ID in deploy/deploy.env (see deploy.env.example)}"
: "${MGL_SSH_HOST:?Set MGL_SSH_HOST in deploy/deploy.env (see deploy.env.example)}"
MGL_REGION="${MGL_REGION:-ap-southeast-2}"
MGL_SSH_USER="${MGL_SSH_USER:-ubuntu}"
MGL_SSH_KEY="${MGL_SSH_KEY:-$HOME/.ssh/id_ed25519}"
MGL_SITE_URL="${MGL_SITE_URL:-https://mygrandlabour.com}"

say() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }
die() { printf '\033[31mError: %s\033[0m\n' "$*" >&2; exit 1; }

# EC2 Instance Connect: a pushed key is accepted for about 60 seconds, so push before each connection.
push_key() {
  aws ec2-instance-connect send-ssh-public-key \
    --region "$MGL_REGION" --instance-id "$MGL_INSTANCE_ID" \
    --instance-os-user "$MGL_SSH_USER" --ssh-public-key "file://$MGL_SSH_KEY.pub" \
    --query Success --output text >/dev/null || die "Couldn't push an SSH key (check your AWS login)."
}

# The server's SSH port isn't open to the internet. ssh goes through the EC2 Instance Connect Endpoint
# in its network, which checks the AWS login first. MGL_SSH_DIRECT=1 skips it, for the day the
# endpoint is broken and port 22 has been opened by hand (see README.md).
ssh_server() {
  local via=()
  if [ "${MGL_SSH_DIRECT:-0}" != 1 ]; then
    via=(-o "ProxyCommand=aws ec2-instance-connect open-tunnel --region $MGL_REGION --instance-id $MGL_INSTANCE_ID")
  fi
  ssh -o BatchMode=yes -o ConnectTimeout=20 ${via[@]+"${via[@]}"} -i "$MGL_SSH_KEY" "$MGL_SSH_USER@$MGL_SSH_HOST" "$@"
}

# remote ARG... < script: run the bash script on stdin on the server, with ARGs as $1, $2, ...
remote() {
  push_key
  local quoted=""
  for arg in "$@"; do quoted+=" $(printf '%q' "$arg")"; done
  ssh_server "bash -s --$quoted"
}

# remote_put LOCAL_FILE REMOTE_PATH
remote_put() {
  push_key
  ssh_server "cat > $(printf '%q' "$2")" < "$1"
}
