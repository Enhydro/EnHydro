#!/usr/bin/env bash
set -euo pipefail
# An explicit dispatch override wins; otherwise use this Core commit's Pro source.
# Pro ships in-tree on GitHub now (pro/ is a regular tree in this repository, not
# a submodule), so the pin is this commit itself. A legacy submodule gitlink at
# pro/, if one is ever restored, still wins over the in-tree copy.
ref=${PRO_BUILD_REF:-}
if [[ -z "$ref" ]]; then
  entry=$(git ls-tree HEAD pro)
  ref=$(printf '%s\n' "$entry" | awk '$1 == "160000" { print $3 }')
  if [[ -z "$ref" ]]; then
    tree=$(printf '%s\n' "$entry" | awk '$1 == "040000" { print $3 }')
    [[ -n "$tree" ]] || { echo 'Core has no Pro source at pro/; supply pro_ref.' >&2; exit 1; }
    ref=$(git rev-parse HEAD)
  fi
fi
[[ "$ref" != *$'\n'* && "$ref" != *$'\r'* ]] || { echo 'Invalid Pro ref' >&2; exit 1; }
printf 'ref=%s\n' "$ref" >> "$GITHUB_OUTPUT"
