#!/usr/bin/env bash
# Puts the built site (dist/) on the `built` branch as one commit, which the server watches and serves. Run by
# .github/workflows/publish.yml after a build that passed its checks.
#   tools/publish.sh <commit the site was built from>
set -euo pipefail

source_commit=$1
branch=built

test -s dist/index.html
index=$(mktemp -d)
trap 'rm -rf "$index"' EXIT
export GIT_INDEX_FILE=$index/index
# -f: dist/ is in .gitignore.
git --work-tree=dist add -A -f .
tree=$(git write-tree)

if git fetch --quiet --depth 1 origin "$branch" 2>/dev/null &&
  [ "$(git rev-parse 'FETCH_HEAD^{tree}')" = "$tree" ]; then
  echo "The site did not change."
  exit 0
fi

# No parent: the branch holds the newest build only, so the repository does not grow with each one.
commit=$(git commit-tree "$tree" -m "Site built from $source_commit")
git push --force origin "$commit:refs/heads/$branch"
