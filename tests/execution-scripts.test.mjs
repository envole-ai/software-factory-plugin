import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

const scriptsRoot = resolve(import.meta.dirname, '../plugins/envole-sw-factory/skills/software-factory/execution/scripts');
const workItemDirectory = (root) => join(root, '.swe-factory', 'wi-1');

let workingDirectory;
const runScript = (name, ...args) =>
  spawnSync('bash', [join(scriptsRoot, name), ...args], { cwd: workingDirectory, encoding: 'utf8' });
const initialize = (title = 'Record refunds') =>
  runScript('init-work-item.sh', '--work-item-id', 'wi-1', '--work-item-title', title, '--spec-id', 'spec-1');
const readContext = () => readFileSync(join(workItemDirectory(workingDirectory), 'context.md'), 'utf8');
const sectionOf = (markdown, heading) => markdown.split(`## ${heading}\n`)[1].split('\n## ')[0];

beforeEach(() => { workingDirectory = mkdtempSync(join(tmpdir(), 'envole-scripts-')); });
afterEach(() => rmSync(workingDirectory, { recursive: true, force: true }));

describe('init-work-item.sh', () => {
  test('creates the four execution files with the work item filled in', () => {
    const result = initialize();
    assert.equal(result.status, 0, result.stderr);
    for (const name of ['checklist', 'context', 'implementation-plan', 'review-log']) {
      const content = readFileSync(join(workItemDirectory(workingDirectory), `${name}.md`), 'utf8');
      assert.match(content, /Record refunds/);
      assert.doesNotMatch(content, /\{\{[A-Z_]+\}\}/, `${name}.md still has a placeholder`);
    }
  });

  test('keeps special characters in the title literal', () => {
    assert.equal(initialize('Refunds & reversals / 50%').status, 0);
    assert.match(readContext(), /Refunds & reversals \/ 50%/);
  });

  test('refuses to overwrite an existing execution directory', () => {
    initialize();
    writeFileSync(join(workItemDirectory(workingDirectory), 'checklist.md'), 'work in progress');
    const result = initialize();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /refusing to overwrite/);
    assert.equal(readFileSync(join(workItemDirectory(workingDirectory), 'checklist.md'), 'utf8'), 'work in progress');
  });

  test('requires the work item ID, title and spec ID', () => {
    const result = runScript('init-work-item.sh', '--work-item-id', 'wi-1');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /required/);
  });
});

describe('update-context-index.sh', () => {
  beforeEach(() => initialize());

  test('adds entries to their sections, with checksums', () => {
    const result = runScript('update-context-index.sh', '--work-item-id', 'wi-1',
      '--requirement-document', 'Refunds|doc-1|sum-1',
      '--requirement', 'REF-1 Full refund|req-1',
      '--design', 'Payments API|design-1|sum-2',
      '--referenced-design', 'Ledger|design-2|sum-3',
      '--test', 'Full refund reverses ledger|test-1');
    assert.equal(result.status, 0, result.stderr);
    const context = readContext();
    assert.match(sectionOf(context, 'Requirement documents'), /- Refunds \(`doc-1`\), checksum `sum-1`/);
    assert.match(sectionOf(context, 'Requirements'), /- REF-1 Full refund \(`req-1`\)/);
    assert.match(sectionOf(context, 'Designs'), /- Payments API \(`design-1`\), checksum `sum-2`/);
    assert.match(sectionOf(context, 'Referenced designs'), /- Ledger \(`design-2`\), checksum `sum-3`/);
    assert.match(sectionOf(context, 'Envole tests'), /- Full refund reverses ledger \(`test-1`\)/);
  });

  test('replaces an entry with the same ID instead of duplicating it', () => {
    runScript('update-context-index.sh', '--work-item-id', 'wi-1', '--design', 'Payments API|design-1|old');
    runScript('update-context-index.sh', '--work-item-id', 'wi-1', '--design', 'Payments API|design-1|new');
    const designs = sectionOf(readContext(), 'Designs');
    assert.equal(designs.match(/design-1/g).length, 1);
    assert.match(designs, /checksum `new`/);
  });

  test('keeps the description line of the referenced designs section', () => {
    runScript('update-context-index.sh', '--work-item-id', 'wi-1', '--referenced-design', 'Ledger|design-2');
    assert.match(sectionOf(readContext(), 'Referenced designs'), /Designs reached through mentions/);
  });

  test('sets the status, branch and pull request', () => {
    runScript('update-context-index.sh', '--work-item-id', 'wi-1',
      '--status', 'IN_REVIEW', '--branch', 'feature/refunds', '--pull-request-url', 'https://example.com/pull/1');
    const context = readContext();
    assert.match(context, /\*\*Status:\*\* IN_REVIEW/);
    assert.match(context, /- Branch: feature\/refunds/);
    assert.match(context, /- Pull request: https:\/\/example\.com\/pull\/1/);
  });

  test('rejects a malformed entry', () => {
    const result = runScript('update-context-index.sh', '--work-item-id', 'wi-1', '--design', 'no id here');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /entries must look like/);
  });

  test('fails when the work item has not been initialized', () => {
    const result = runScript('update-context-index.sh', '--work-item-id', 'missing', '--status', 'IN_PROGRESS');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /init-work-item\.sh/);
  });
});
