import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

const script = resolve(import.meta.dirname, '../plugins/envole-sw-factory/skills/software-factory/connect/connect-envole.sh');
const defaultUrl = 'https://api.envole.ai/v1/team/mcp';
const secret = 'sk-test-secret-value';

let root;
let home;
let bin;
let callLog;

// A stand-in for a tool's CLI: logs its arguments, prints `output`, exits with `status`.
const fakeCli = (name, { output = '', status = 0 } = {}) => {
  const path = join(bin, name);
  const outputFile = join(root, `${name}.out`);
  writeFileSync(outputFile, `${output}\n`);
  writeFileSync(path, `#!/usr/bin/env bash\necho "${name} $*" >> "${callLog}"\ncat "${outputFile}"\nexit ${status}\n`);
  chmodSync(path, 0o755);
};

const run = (client, environment = {}) => {
  const result = spawnSync('bash', [script, '--client', client], {
    cwd: root,
    encoding: 'utf8',
    env: { PATH: `${bin}:/usr/bin:/bin`, HOME: home, ...environment },
  });
  const status = result.stdout.match(/^STATUS: (.+)$/m)?.[1];
  return { ...result, status };
};

const calls = () => (existsSync(callLog) ? readFileSync(callLog, 'utf8') : '');

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'envole-connect-'));
  home = join(root, 'home');
  bin = join(root, 'bin');
  callLog = join(root, 'calls.log');
  mkdirSync(home);
  mkdirSync(bin);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('connect-envole.sh', () => {
  test('reports needs-key when nothing is configured and no key is set, for every client', () => {
    fakeCli('claude', { status: 1 });
    fakeCli('codex', { status: 1 });
    fakeCli('gemini', { output: 'No MCP servers configured.' });
    for (const client of ['claude-code', 'codex', 'gemini', 'cursor', 'kiro']) {
      const result = run(client);
      assert.equal(result.status, 'needs-key', `${client}: ${result.stdout}${result.stderr}`);
    }
    assert.doesNotMatch(calls(), / add /);
  });

  test('never prints the key', () => {
    fakeCli('claude', { status: 1 });
    fakeCli('codex', { status: 1 });
    for (const client of ['claude-code', 'codex', 'cursor', 'kiro']) {
      const result = run(client, { ENVOLE_API_KEY: secret });
      assert.doesNotMatch(result.stdout + result.stderr, new RegExp(secret));
    }
  });

  test('uses the hosted endpoint unless ENVOLE_MCP_URL is set', () => {
    fakeCli('claude', { status: 1 });
    assert.match(run('claude-code').stdout, new RegExp(`^URL: ${defaultUrl}$`, 'm'));
    assert.match(run('claude-code', { ENVOLE_MCP_URL: 'http://localhost:8083/mcp' }).stdout, /^URL: http:\/\/localhost:8083\/mcp$/m);
  });

  describe('claude-code', () => {
    test('reuses an existing envole server at the same address', () => {
      fakeCli('claude', { output: `envole:\n  Type: http\n  URL: ${defaultUrl}` });
      assert.equal(run('claude-code').status, 'existing');
    });

    test('flags an existing envole server at another address', () => {
      fakeCli('claude', { output: 'envole:\n  URL: http://localhost:8083/mcp' });
      const result = run('claude-code');
      assert.equal(result.status, 'url-mismatch');
      assert.match(result.stdout, /ENVOLE_MCP_URL=http:\/\/localhost:8083\/mcp/);
    });

    test('uses the bundled server when none is configured and the key is set', () => {
      fakeCli('claude', { status: 1 });
      assert.equal(run('claude-code', { ENVOLE_API_KEY: secret }).status, 'bundled');
    });
  });

  describe('codex', () => {
    test('reuses an existing envole server without adding one', () => {
      fakeCli('codex');
      assert.equal(run('codex', { ENVOLE_API_KEY: secret }).status, 'existing');
      assert.doesNotMatch(calls(), /codex mcp add/);
    });

    test('adds a server that reads the key from ENVOLE_API_KEY', () => {
      fakeCli('codex', { status: 1 });
      // The fake codex fails on every call, so give `mcp add` its own success path.
      writeFileSync(join(bin, 'codex'), `#!/usr/bin/env bash\necho "codex $*" >> "${callLog}"\n[ "$2" = add ] && exit 0\nexit 1\n`);
      assert.equal(run('codex', { ENVOLE_API_KEY: secret }).status, 'added');
      assert.match(calls(), new RegExp(`codex mcp add envole --url ${defaultUrl} --bearer-token-env-var ENVOLE_API_KEY`));
      assert.doesNotMatch(calls(), new RegExp(secret));
    });
  });

  describe('gemini', () => {
    test('reuses an existing envole server', () => {
      fakeCli('gemini', { output: `✓ envole: ${defaultUrl} (http) - Connected` });
      assert.equal(run('gemini', { ENVOLE_API_KEY: secret }).status, 'existing');
    });

    test('does not mistake a similarly named server for envole', () => {
      fakeCli('gemini', { output: '✓ envole-staging: https://example.com (http) - Connected' });
      assert.equal(run('gemini').status, 'needs-key');
    });

    test('adds a user-scoped server when none exists and the key is set', () => {
      writeFileSync(join(bin, 'gemini'), `#!/usr/bin/env bash\necho "gemini $1 $2 $3 $4 $5 $6 $7 $8" >> "${callLog}"\nexit 0\n`);
      chmodSync(join(bin, 'gemini'), 0o755);
      assert.equal(run('gemini', { ENVOLE_API_KEY: secret }).status, 'added');
      assert.match(calls(), new RegExp(`gemini mcp add --scope user --transport http envole ${defaultUrl}`));
    });
  });

  describe('cursor', () => {
    const globalConfig = () => join(home, '.cursor', 'mcp.json');

    test('reuses an envole server from the project or global config', () => {
      mkdirSync(join(root, '.cursor'));
      writeFileSync(join(root, '.cursor', 'mcp.json'), JSON.stringify({ mcpServers: { envole: { url: defaultUrl } } }));
      assert.equal(run('cursor', { ENVOLE_API_KEY: secret }).status, 'existing');
      assert.equal(existsSync(globalConfig()), false);
    });

    test('adds envole to the global config, keeping other servers and referencing the key by name', () => {
      mkdirSync(join(home, '.cursor'));
      writeFileSync(globalConfig(), JSON.stringify({ mcpServers: { other: { url: 'https://other.example/mcp' } } }));
      assert.equal(run('cursor', { ENVOLE_API_KEY: secret }).status, 'added');
      const servers = JSON.parse(readFileSync(globalConfig(), 'utf8')).mcpServers;
      assert.deepEqual(Object.keys(servers).sort(), ['envole', 'other']);
      assert.equal(servers.envole.url, defaultUrl);
      assert.equal(servers.envole.headers.Authorization, 'Bearer ${env:ENVOLE_API_KEY}');
      assert.doesNotMatch(readFileSync(globalConfig(), 'utf8'), new RegExp(secret));
    });
  });

  describe('kiro', () => {
    test('uses the bundled server when the key is set', () => {
      assert.equal(run('kiro', { ENVOLE_API_KEY: secret }).status, 'bundled');
    });

    test('reuses an envole server from Kiro settings', () => {
      mkdirSync(join(home, '.kiro', 'settings'), { recursive: true });
      writeFileSync(join(home, '.kiro', 'settings', 'mcp.json'), JSON.stringify({ mcpServers: { envole: {} } }));
      assert.equal(run('kiro').status, 'existing');
    });
  });

  test('rejects an unknown client', () => {
    const result = run('vim');
    assert.equal(result.status, undefined);
    assert.notEqual(spawnSync('bash', [script, '--client', 'vim']).status, 0);
  });
});
