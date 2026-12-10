#!/usr/bin/env bash
# Build the site and publish it to the gh-pages branch (served by GitHub Pages).
#   site/publish.sh
set -euo pipefail
cd "$(dirname "$0")"
npm ci --silent
node build.mjs
cd ../_site
rev=$(git -C .. rev-parse --short HEAD)
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "Publish site from $rev"
git push -q -f "$(git -C .. remote get-url origin)" gh-pages
rm -rf .git
echo "Published $rev to gh-pages"
