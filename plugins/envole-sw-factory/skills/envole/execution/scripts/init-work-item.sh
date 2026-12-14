#!/usr/bin/env bash
# Create the execution directory for one Envole work item from the templates next to this script.
set -euo pipefail

print_usage() {
  cat <<'USAGE'
Usage:
  bash init-work-item.sh --work-item-number <n> --work-item-id <id> --work-item-title "<title>" \
    --spec-id <id> [--spec-slug <slug>] [--output-root <dir>]

Creates <output-root>/<spec-slug>/WI-<n>/ (default output root: .swe-factory) holding:
  checklist.md  context.md  implementation-plan.md  review-log.md

Work item numbers restart in each spec, so the spec's folder keeps two specs' WI-<n> apart. Without
--spec-slug, the spec ID names that folder.

Refuses to overwrite: it exits with an error if any of those files already exists.
USAGE
}

WORK_ITEM_NUMBER=""
WORK_ITEM_ID=""
WORK_ITEM_TITLE=""
SPEC_ID=""
SPEC_SLUG=""
OUTPUT_ROOT=".swe-factory"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --work-item-number) WORK_ITEM_NUMBER="${2:-}"; shift 2 ;;
    --work-item-id) WORK_ITEM_ID="${2:-}"; shift 2 ;;
    --work-item-title) WORK_ITEM_TITLE="${2:-}"; shift 2 ;;
    --spec-id) SPEC_ID="${2:-}"; shift 2 ;;
    --spec-slug) SPEC_SLUG="${2:-}"; shift 2 ;;
    --output-root) OUTPUT_ROOT="${2:-}"; shift 2 ;;
    -h|--help) print_usage; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; print_usage >&2; exit 1 ;;
  esac
done

if [[ -z "$WORK_ITEM_NUMBER" || -z "$WORK_ITEM_ID" || -z "$WORK_ITEM_TITLE" || -z "$SPEC_ID" ]]; then
  echo "Error: --work-item-number, --work-item-id, --work-item-title and --spec-id are required." >&2
  print_usage >&2
  exit 1
fi
if [[ ! "$WORK_ITEM_NUMBER" =~ ^[0-9]+$ ]]; then
  echo "Error: --work-item-number must be the work item's number, for example 3 for WI-3." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEMPLATE_NAMES=(checklist context implementation-plan review-log)

for name in "${TEMPLATE_NAMES[@]}"; do
  if [[ ! -f "$SCRIPT_DIR/$name-template.md" ]]; then
    echo "Error: template not found: $SCRIPT_DIR/$name-template.md" >&2
    exit 1
  fi
done

WORK_ITEM_REF="WI-$WORK_ITEM_NUMBER"
SPEC_FOLDER="$(printf '%s' "${SPEC_SLUG:-$SPEC_ID}" | tr -c 'A-Za-z0-9._-' '-')"
OUTPUT_DIR="$OUTPUT_ROOT/$SPEC_FOLDER/$WORK_ITEM_REF"

for name in "${TEMPLATE_NAMES[@]}"; do
  if [[ -e "$OUTPUT_DIR/$name.md" ]]; then
    echo "Error: $OUTPUT_DIR/$name.md already exists; refusing to overwrite execution files." >&2
    echo "Resume from the existing files instead." >&2
    exit 1
  fi
done

mkdir -p "$OUTPUT_DIR"
INITIALIZED_AT="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

# Bash 5.2 treats '&' in a substitution's replacement as the match; turn that off so titles stay literal.
shopt -u patsub_replacement 2>/dev/null || true

for name in "${TEMPLATE_NAMES[@]}"; do
  content="$(cat "$SCRIPT_DIR/$name-template.md")"
  content="${content//\{\{WORK_ITEM_ID\}\}/$WORK_ITEM_ID}"
  content="${content//\{\{WORK_ITEM_REF\}\}/$WORK_ITEM_REF}"
  content="${content//\{\{WORK_ITEM_TITLE\}\}/$WORK_ITEM_TITLE}"
  content="${content//\{\{SPEC_ID\}\}/$SPEC_ID}"
  content="${content//\{\{INITIALIZED_AT\}\}/$INITIALIZED_AT}"
  printf '%s\n' "$content" > "$OUTPUT_DIR/$name.md"
done

echo "Initialized $OUTPUT_DIR/"
for name in "${TEMPLATE_NAMES[@]}"; do
  echo "  - $name.md"
done
