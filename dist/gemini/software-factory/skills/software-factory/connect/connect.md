# Connect to the Envole MCP

Make sure this coding tool has exactly one working connection to the Envole MCP, then confirm it with a real call. An existing `envole` server is always reused with the key it already has. A new one is only created when none exists and `ENVOLE_API_KEY` is set.

`<skill>` below means this skill's directory, the one that holds `SKILL.md`.

## 1. Try the connection

If Envole tools such as `list_specs` are available, call `list_specs`.
- **It returns specs, or an empty list:** the connection works. Stop here.
- **It fails with 401 or 403:** the key was revoked or replaced. Go to *Replace the key*.
- **Any other error:** show it to the user, then continue with step 2.

**Done when** `list_specs` succeeded, or you know why it can't.

## 2. Detect and connect

Run the script with the tool you are running in (`claude-code`, `cursor`, `codex`, `gemini` or `kiro`):

```bash
bash <skill>/connect/connect-envole.sh --client <tool>
```

Pass its `NEXT:` lines on to the user word for word. They depend on the `STATUS:` line:

| Status | Meaning |
|--------|---------|
| `existing` | An `envole` server is already configured, and the plugin uses it. |
| `added` | The script added the `envole` server, reading the key from `ENVOLE_API_KEY`. |
| `bundled` | The plugin's own `envole` server is used, with `ENVOLE_API_KEY`. |
| `url-mismatch` | An `envole` server exists at another address, so the plugin's own server loads beside it. |
| `needs-key` | No server exists and `ENVOLE_API_KEY` isn't set. |

The key stays out of the conversation. Never ask the user to paste it into chat, never print `ENVOLE_API_KEY`, and never write it into a file inside the repository.

**Done when** the script reported a status and the user has its next steps.

## 3. Reconnect and confirm

New and changed connections load only when the tool reconnects. You can't do that yourself: ask the user to do what the `NEXT:` lines say, then wait. Once they say it's done, call `list_specs` again.

**Done when** `list_specs` succeeds. If it still fails, show the user the exact error and stop.

## Replace the key

A 401 or 403 means the key no longer works. The user creates a new one in Envole: any spec, **MCP Setup**, **Revoke & regenerate**. Then:
- **The server reads `ENVOLE_API_KEY`** (statuses `added` and `bundled`, except Gemini CLI): they update the variable and restart the tool.
- **The key is written into the server's config** (a snippet pasted from MCP Setup, or Gemini CLI): they paste the new snippet from MCP Setup, which replaces the old one, then reconnect.

Then go back to step 3.
