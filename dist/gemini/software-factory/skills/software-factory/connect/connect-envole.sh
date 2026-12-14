#!/usr/bin/env bash
# Makes sure the coding tool has exactly one working connection to the Envole MCP.
#
# Usage: connect-envole.sh --client <claude-code|cursor|codex|gemini|kiro>
#
# - An "envole" server is already configured: it is used as is, with the key it already has.
# - None is configured and ENVOLE_API_KEY is set: the connection is created (or, where the plugin
#   bundles the server, the bundled one is used), reading the key from ENVOLE_API_KEY.
# - Neither: nothing changes, and the output says how to get a key.
#
# The key's value is never printed. The endpoint is ENVOLE_MCP_URL, or the hosted Envole MCP when
# that is unset.
#
# Output: a "STATUS: <state>" line, then "URL:" and "NEXT:" lines for the user. States:
#   existing     an envole server is configured; the plugin uses it
#   added        this script added the envole server
#   bundled      the plugin's bundled server is used, with ENVOLE_API_KEY
#   url-mismatch an envole server exists at another address, so the bundled one also loads
#   needs-key    no server, and ENVOLE_API_KEY is not set
set -euo pipefail

readonly DEFAULT_URL="https://api.envole.ai/v1/team/mcp"
readonly SERVER_NAME="envole"
URL="${ENVOLE_MCP_URL:-$DEFAULT_URL}"
CLIENT=""

while [ $# -gt 0 ]; do
  case "$1" in
    --client) CLIENT="${2:-}"; shift 2 ;;
    -h|--help) sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

has_key() { [ -n "${ENVOLE_API_KEY:-}" ]; }

report() {
  echo "STATUS: $1"
  echo "URL: $URL"
  shift
  for line in "$@"; do echo "NEXT: $line"; done
}

needs_key() {
  report needs-key \
    "Get an MCP key from Envole: open any spec, then MCP Setup. Either paste the connection snippet it shows for this tool," \
    "or set ENVOLE_API_KEY to the key in your shell profile, restart this tool, and run this setup again."
}

# Does a JSON MCP config file define the envole server?
json_defines_server() {
  [ -f "$1" ] && grep -q "\"$SERVER_NAME\"[[:space:]]*:" "$1"
}

# Add the envole server to a JSON MCP config file, keeping every other entry.
add_to_json_config() {
  local path="$1" key_reference="$2"
  mkdir -p "$(dirname "$path")"
  if ! command -v python3 >/dev/null 2>&1; then
    echo "python3 is needed to edit $path" >&2
    return 1
  fi
  python3 - "$path" "$URL" "$key_reference" "$SERVER_NAME" <<'PYTHON'
import json, os, sys
path, url, key_reference, name = sys.argv[1:5]
config = {}
if os.path.exists(path) and os.path.getsize(path) > 0:
    with open(path) as handle:
        config = json.load(handle)
config.setdefault("mcpServers", {})[name] = {
    "url": url,
    "headers": {"Authorization": f"Bearer {key_reference}"},
}
with open(path, "w") as handle:
    json.dump(config, handle, indent=2)
    handle.write("\n")
PYTHON
}

connect_claude_code() {
  local configured
  if configured="$(claude mcp get "$SERVER_NAME" 2>/dev/null)"; then
    local configured_url
    configured_url="$(printf '%s\n' "$configured" | sed -n 's/^[[:space:]]*URL:[[:space:]]*//p' | head -1)"
    # A URL still holding ${...} comes from a config Claude Code expands later, so it can't be compared.
    if [ -n "$configured_url" ] && [ "$configured_url" != "$URL" ] && [[ "$configured_url" != *'${'* ]]; then
      report url-mismatch \
        "Your envole server points at $configured_url, so the plugin's own server loads beside it." \
        "Set ENVOLE_MCP_URL=$configured_url in your shell profile and restart Claude Code, so only yours is used."
    else
      report existing "The plugin uses your envole server. If its tools are missing, run /mcp and reconnect envole."
    fi
  elif has_key; then
    report bundled "The plugin's envole server uses ENVOLE_API_KEY. Run /reload-plugins, or /mcp and reconnect it."
  else
    needs_key
  fi
}

connect_codex() {
  if codex mcp get "$SERVER_NAME" >/dev/null 2>&1; then
    report existing "Codex already has an envole server. If its tools are missing, restart Codex."
  elif has_key; then
    codex mcp add "$SERVER_NAME" --url "$URL" --bearer-token-env-var ENVOLE_API_KEY >/dev/null
    report added "Added envole to ~/.codex/config.toml, reading the key from ENVOLE_API_KEY. Restart Codex."
  else
    needs_key
  fi
}

connect_gemini() {
  if gemini mcp list 2>/dev/null | grep -Eq "(^|[^[:alnum:]_-])$SERVER_NAME([^[:alnum:]_-]|$)"; then
    report existing "Gemini CLI already has an envole server. If its tools are missing, restart Gemini CLI."
  elif has_key; then
    # Gemini CLI stores the header as given, so the key is written into ~/.gemini/settings.json.
    gemini mcp add --scope user --transport http "$SERVER_NAME" "$URL" \
      --header "Authorization: Bearer $ENVOLE_API_KEY" >/dev/null
    report added "Added envole to ~/.gemini/settings.json. Restart Gemini CLI."
  else
    needs_key
  fi
}

connect_cursor() {
  local global_config="$HOME/.cursor/mcp.json"
  if json_defines_server ".cursor/mcp.json" || json_defines_server "$global_config"; then
    report existing "Cursor already has an envole server. If its tools are missing, open Cursor Settings, MCP, and turn envole off and on."
  elif has_key; then
    add_to_json_config "$global_config" '${env:ENVOLE_API_KEY}'
    report added \
      "Added envole to ~/.cursor/mcp.json, reading the key from ENVOLE_API_KEY. Restart Cursor from a shell where it is set." \
      "If envole then fails to authenticate, use Install in Cursor in Envole's MCP Setup instead."
  else
    needs_key
  fi
}

connect_kiro() {
  if json_defines_server ".kiro/settings/mcp.json" || json_defines_server "$HOME/.kiro/settings/mcp.json"; then
    report existing "Kiro already has an envole server. If its tools are missing, reconnect it from Kiro's MCP panel."
  elif has_key; then
    report bundled "The power's envole server uses ENVOLE_API_KEY. Add ENVOLE_API_KEY to Kiro's Mcp Approved Env Vars setting, then reconnect it."
  else
    needs_key
  fi
}

case "$CLIENT" in
  claude-code) connect_claude_code ;;
  codex) connect_codex ;;
  gemini) connect_gemini ;;
  cursor) connect_cursor ;;
  kiro) connect_kiro ;;
  *) echo "Usage: connect-envole.sh --client <claude-code|cursor|codex|gemini|kiro>" >&2; exit 2 ;;
esac
