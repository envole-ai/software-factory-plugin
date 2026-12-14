import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { test } from 'node:test';

const buildScript = resolve(import.meta.dirname, '../scripts/build.mjs');

test('the plugin validates and dist/ matches a fresh build', () => {
  const result = spawnSync(process.execPath, [buildScript, '--check'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});
