#!/bin/sh
# Resets the demo database with the sample-data scripts of the webBudget monorepo.
# The scripts are downloaded on every run, from the latest release or from SAMPLE_DATA_REF.
set -eu

: "${DATABASE_URL:?DATABASE_URL is required}"

repo="web-budget/monorepo"
files="reset-demo-data.sql registrations.sql demo-data.sql"
ref="${SAMPLE_DATA_REF:-}"

if [ -z "$ref" ]; then
  location=$(curl -fsSI -o /dev/null -w '%{redirect_url}' "https://github.com/$repo/releases/latest")
  case "$location" in
    */releases/tag/*) ref="${location##*/releases/tag/}" ;;
    *) echo "no published release found in $repo, set SAMPLE_DATA_REF" >&2; exit 1 ;;
  esac
fi

case "$ref" in
  '' | *[!A-Za-z0-9._/-]*) echo "invalid ref: '$ref'" >&2; exit 1 ;;
esac

workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT

for file in $files; do
  curl -fsSL "https://raw.githubusercontent.com/$repo/$ref/sample-data/$file" -o "$workdir/$file"
done

echo "resetting demo data with $repo@$ref"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$workdir/reset-demo-data.sql"
