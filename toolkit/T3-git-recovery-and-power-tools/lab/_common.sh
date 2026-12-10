# Shared setup for the T3 scenario scripts. Sourced, not run directly.
# Creates a fresh repository at $1 with a generic identity and fixed timestamps,
# so every student gets the same commit hashes.
set -euo pipefail

target="${1:?usage: $(basename "$0") <new-directory-outside-any-repo>}"
if [ -e "$target" ]; then
  echo "error: $target already exists; pick a new directory name" >&2
  exit 1
fi
parent="$(cd "$(dirname "$target")" && pwd)"
if git -C "$parent" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "error: $parent is inside a git repository." >&2
  echo "Create scenarios outside any repo, e.g.: $(basename "$0") /tmp/t3-scenario" >&2
  exit 1
fi

# Ignore personal git config while building the scenario; use a generic identity.
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME="Student" GIT_AUTHOR_EMAIL="student@example.com"
export GIT_COMMITTER_NAME="Student" GIT_COMMITTER_EMAIL="student@example.com"
_t=0
tick() { _t=$((_t + 1)); export GIT_AUTHOR_DATE="@$((1767268800 + _t * 3600)) +0000" GIT_COMMITTER_DATE="@$((1767268800 + _t * 3600)) +0000"; }
commit() { tick; git add -A; git commit -q -m "$1"; }

mkdir -p "$target"
cd "$target"
git init -q -b main
