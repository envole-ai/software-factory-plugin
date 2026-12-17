import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

const scriptsRoot = resolve(import.meta.dirname, '../plugins/envole-sw-factory/skills/envole/execution/scripts');
const workItemDirectory = (root) => join(root, '.swe-factory', 'refunds', 'WI-3');

let workingDirectory;
const runScript = (name, ...args) =>
  spawnSync('bash', [join(scriptsRoot, name), ...args], { cwd: workingDirectory, encoding: 'utf8' });
const initialize = (title = 'Record refunds') =>
  runScript('init-work-item.sh', '--work-item-number', '3', '--work-item-id', 'wi-1', '--work-item-title', title,
    '--spec-id', 'spec-1', '--spec-slug', 'refunds');
const workItem = ['--spec-slug', 'refunds', '--work-item-number', '3'];
const readContext = () => readFileSync(join(workItemDirectory(workingDirectory), 'context.md'), 'utf8');
const sectionOf = (markdown, heading) => markdown.split(`## ${heading}\n`)[1].split('\n## ')[0];

beforeEach(() => { workingDirectory = mkdtempSync(join(tmpdir(), 'envole-scripts-')); });
afterEach(() => rmSync(workingDirectory, { recursive: true, force: true }));

describe('init-work-item.sh', () => {
  test('names the directory WI-<number> inside the spec\'s folder, and puts WI-<number> in the headings', () => {
    assert.equal(initialize().status, 0);
    assert.match(readContext(), /^# Context index: WI-3 Record refunds/m);
  });

  test('keeps two specs\' work items with the same number apart', () => {
    initialize();
    const other = runScript('init-work-item.sh', '--work-item-number', '3', '--work-item-id', 'wi-9',
      '--work-item-title', 'Onboard merchants', '--spec-id', 'spec-2', '--spec-slug', 'onboarding');
    assert.equal(other.status, 0, other.stderr);
    assert.match(readFileSync(join(workingDirectory, '.swe-factory', 'onboarding', 'WI-3', 'context.md'), 'utf8'), /Onboard merchants/);
    assert.match(readContext(), /Record refunds/);
  });

  test('uses the spec ID for the folder when the spec has no slug', () => {
    const result = runScript('init-work-item.sh', '--work-item-number', '4', '--work-item-id', 'wi-4',
      '--work-item-title', 'Ledger', '--spec-id', 'spec-1');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\.swe-factory\/spec-1\/WI-4\//);
  });

  test('rejects a work item number that is not a number', () => {
    const result = runScript('init-work-item.sh', '--work-item-number', 'WI-3', '--work-item-id', 'wi-1',
      '--work-item-title', 'x', '--spec-id', 'spec-1');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /must be the work item's number/);
  });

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
    const result = runScript('update-context-index.sh', ...workItem,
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
    runScript('update-context-index.sh', ...workItem, '--design', 'Payments API|design-1|old');
    runScript('update-context-index.sh', ...workItem, '--design', 'Payments API|design-1|new');
    const designs = sectionOf(readContext(), 'Designs');
    assert.equal(designs.match(/design-1/g).length, 1);
    assert.match(designs, /checksum `new`/);
  });

  test('keeps the description line of the referenced designs section', () => {
    runScript('update-context-index.sh', ...workItem, '--referenced-design', 'Ledger|design-2');
    assert.match(sectionOf(readContext(), 'Referenced designs'), /Designs reached through mentions/);
  });

  test('records comment threads in their own section, replacing a thread recorded again', () => {
    runScript('update-context-index.sh', ...workItem,
      '--comment-thread', 'Payments API · Refund flow: should refunds be async?|thread-1');
    runScript('update-context-index.sh', ...workItem,
      '--comment-thread', 'Payments API · Refund flow: async refunds, agreed sync|thread-1');
    const threads = sectionOf(readContext(), 'Comment threads');
    assert.match(threads, /Open threads on the documents above/);
    assert.match(threads, /- Payments API · Refund flow: async refunds, agreed sync \(`thread-1`\)/);
    assert.doesNotMatch(threads, /should refunds be async/);
  });

  test('sets the status, branch and pull request', () => {
    runScript('update-context-index.sh', ...workItem,
      '--status', 'IN_REVIEW', '--branch', 'feature/refunds', '--pull-request-url', 'https://example.com/pull/1');
    const context = readContext();
    assert.match(context, /\*\*Status:\*\* IN_REVIEW/);
    assert.match(context, /- Branch: feature\/refunds/);
    assert.match(context, /- Pull request: https:\/\/example\.com\/pull\/1/);
  });

  test('rejects a malformed entry', () => {
    const result = runScript('update-context-index.sh', ...workItem, '--design', 'no id here');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /entries must look like/);
  });

  test('fails when the work item has not been initialized', () => {
    const result = runScript('update-context-index.sh', '--spec-slug', 'refunds', '--work-item-number', '99', '--status', 'IN_PROGRESS');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /init-work-item\.sh/);
  });
});
