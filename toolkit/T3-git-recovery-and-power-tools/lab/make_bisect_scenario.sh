#!/usr/bin/env bash
# Scenario: 20 commits; somewhere a "harmless" change broke the discount math.
# Find it with `git bisect run python3 check.py`.
#
#   ./make_bisect_scenario.sh /tmp/t3-bisect
source "$(dirname "$0")/_common.sh"

cat > shop.py <<'PY'
def apply_discount(cents, percent):
    return cents - cents * percent // 100
PY
cat > check.py <<'PY'
# Exit 0 = good commit, 1 = bad commit (what `git bisect run` expects).
import sys
from shop import apply_discount
sys.exit(0 if apply_discount(1999, 15) == 1700 else 1)
PY
commit "Add apply_discount and its check"

for i in $(seq 1 19); do
  echo "# changelog entry $i" >> CHANGELOG.md
  if [ "$i" -eq 13 ]; then
    cat > shop.py <<'PY'
def apply_discount(cents, percent):
    # simplified
    return int(cents * (1 - percent / 100))
PY
    commit "Simplify discount arithmetic"
  else
    commit "Update changelog ($i)"
  fi
done

echo "Scenario ready in $(pwd)"
echo "HEAD is broken: python3 check.py; echo \$?  ->  1"
