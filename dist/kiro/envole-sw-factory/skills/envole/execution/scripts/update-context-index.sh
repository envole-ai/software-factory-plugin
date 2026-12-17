#!/usr/bin/env bash
# Add or update entries in a work item's context.md. An entry is keyed by its ID: recording an ID
# that is already in the section replaces its line, so a changed checksum updates in place.
set -euo pipefail

print_usage() {
  cat <<'USAGE'
Usage:
  bash update-context-index.sh --spec-slug <slug> --work-item-number <n> [--output-root <dir>]
  bash update-context-index.sh --context-path <file>
    [--requirement-document "<title>|<id>|<checksum>"]...
    [--requirement "<display-id> <title>|<id>"]...
    [--design "<title>|<id>|<checksum>"]...
    [--referenced-design "<title>|<id>|<checksum>"]...
    [--test "<title>|<id>"]...
    [--comment-thread "<document> · <section>: <what it asks>|<thread-id>"]...
    [--status <status>] [--branch <branch>] [--pull-request-url <url>]

Every entry flag can be repeated. The checksum part is optional. Pass the same --spec-slug (or the
spec ID, if there is no slug) that init-work-item.sh was given.
context.md must already exist: create it with init-work-item.sh.
USAGE
}

SPEC_SLUG=""
WORK_ITEM_NUMBER=""
OUTPUT_ROOT=".swe-factory"
CONTEXT_PATH=""
STATUS=""
BRANCH=""
PULL_REQUEST_URL=""
ENTRIES=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --spec-slug) SPEC_SLUG="${2:-}"; shift 2 ;;
    --work-item-number) WORK_ITEM_NUMBER="${2:-}"; shift 2 ;;
    --output-root) OUTPUT_ROOT="${2:-}"; shift 2 ;;
    --context-path) CONTEXT_PATH="${2:-}"; shift 2 ;;
    --requirement-document) ENTRIES+=("Requirement documents"$'\t'"${2:-}"); shift 2 ;;
    --requirement) ENTRIES+=("Requirements"$'\t'"${2:-}"); shift 2 ;;
    --design) ENTRIES+=("Designs"$'\t'"${2:-}"); shift 2 ;;
    --referenced-design) ENTRIES+=("Referenced designs"$'\t'"${2:-}"); shift 2 ;;
    --test) ENTRIES+=("Envole tests"$'\t'"${2:-}"); shift 2 ;;
    --comment-thread) ENTRIES+=("Comment threads"$'\t'"${2:-}"); shift 2 ;;
    --status) STATUS="${2:-}"; shift 2 ;;
    --branch) BRANCH="${2:-}"; shift 2 ;;
    --pull-request-url) PULL_REQUEST_URL="${2:-}"; shift 2 ;;
    -h|--help) print_usage; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; print_usage >&2; exit 1 ;;
  esac
done

if [[ -z "$CONTEXT_PATH" ]]; then
  if [[ -z "$SPEC_SLUG" || -z "$WORK_ITEM_NUMBER" ]]; then
    echo "Error: --spec-slug and --work-item-number (or --context-path) are required." >&2
    exit 1
  fi
  SPEC_FOLDER="$(printf '%s' "$SPEC_SLUG" | tr -c 'A-Za-z0-9._-' '-')"
  CONTEXT_PATH="$OUTPUT_ROOT/$SPEC_FOLDER/WI-$WORK_ITEM_NUMBER/context.md"
fi

if [[ ! -f "$CONTEXT_PATH" ]]; then
  echo "Error: $CONTEXT_PATH does not exist. Run init-work-item.sh first." >&2
  exit 1
fi

rewrite_context() {
  local temporary_file
  temporary_file="$(mktemp)"
  awk "$1" "$CONTEXT_PATH" > "$temporary_file"
  mv "$temporary_file" "$CONTEXT_PATH"
}

# Replace the line that starts with PREFIX, keeping the prefix and setting the rest to VALUE.
replace_prefixed_line() {
  PREFIX="$1" VALUE="$2" rewrite_context '
    index($0, ENVIRON["PREFIX"]) == 1 { print ENVIRON["PREFIX"] " " ENVIRON["VALUE"]; next }
    { print }'
}

# Remove any line in SECTION carrying ENTRY_ID, then append LINE at the end of SECTION's list.
upsert_entry() {
  SECTION="## $1" ENTRY_ID="$2" LINE="$3" rewrite_context '
    function flush() { if (in_section && !written) { print ENVIRON["LINE"]; written = 1 } }
    $0 == ENVIRON["SECTION"] { print; print ""; in_section = 1; written = 0; next }
    in_section && /^## / { flush(); print ""; in_section = 0; print; next }
    in_section && index($0, "(`" ENVIRON["ENTRY_ID"] "`)") > 0 { next }
    in_section && /^- / { print; next }
    in_section && /^$/ { next }
    in_section { print; print ""; next }
    { print }
    END { flush() }'
}

for entry in ${ENTRIES[@]+"${ENTRIES[@]}"}; do
  section="${entry%%$'\t'*}"
  value="${entry#*$'\t'}"
  IFS='|' read -r title entry_id checksum extra <<< "$value"
  if [[ -z "$title" || -z "$entry_id" || -n "${extra:-}" ]]; then
    echo "Error: entries must look like \"<title>|<id>\" or \"<title>|<id>|<checksum>\": $value" >&2
    exit 1
  fi
  line="- $title (\`$entry_id\`)"
  if [[ -n "${checksum:-}" ]]; then
    line="$line, checksum \`$checksum\`"
  fi
  upsert_entry "$section" "$entry_id" "$line"
done

[[ -n "$STATUS" ]] && replace_prefixed_line "**Status:**" "$STATUS"
[[ -n "$BRANCH" ]] && replace_prefixed_line "- Branch:" "$BRANCH"
[[ -n "$PULL_REQUEST_URL" ]] && replace_prefixed_line "- Pull request:" "$PULL_REQUEST_URL"

echo "Updated $CONTEXT_PATH"
