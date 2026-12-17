#!/usr/bin/env node
// Validates the plugin's manifests and markdown links, then generates the standalone Gemini CLI and
// Kiro bundles under dist/.
//   node scripts/build.mjs             validate, then regenerate dist/
//   node scripts/build.mjs --validate  validate only
//   node scripts/build.mjs --check     validate, and fail if dist/ differs from a fresh build
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pluginName = 'envole-sw-factory';
const pluginRoot = join(repositoryRoot, 'plugins', pluginName);
const distributionRoot = join(repositoryRoot, 'dist');
const defaultMcpUrl = 'https://api.envole.ai/v1/team/mcp';

const problems = [];
const report = (message) => problems.push(message);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    report(`${relative(repositoryRoot, path)}: ${error.message}`);
    return null;
  }
}

function listFiles(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

function readFrontmatter(path) {
  const match = readFileSync(path, 'utf8').match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  return Object.fromEntries(
    match[1].split('\n')
      .map((line) => line.match(/^([A-Za-z-]+):\s*(.*)$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/^"(.*)"$/, '$1')]),
  );
}

function validateManifests() {
  const pluginManifests = [
    '.claude-plugin/plugin.json',
    '.cursor-plugin/plugin.json',
    '.codex-plugin/plugin.json',
    'gemini-extension.json',
  ].map((path) => [path, readJson(join(pluginRoot, path))]);

  const claudeManifest = pluginManifests[0][1];
  for (const [path, manifest] of pluginManifests) {
    if (!manifest) continue;
    if (manifest.name !== pluginName) report(`${path}: name must be "${pluginName}"`);
    if (manifest.version !== claudeManifest?.version) report(`${path}: version ${manifest.version} differs from ${claudeManifest?.version}`);
    if (!manifest.description) report(`${path}: description is missing`);
  }

  for (const path of ['.claude-plugin/marketplace.json', '.cursor-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    const marketplace = readJson(join(repositoryRoot, path));
    const entry = marketplace?.plugins?.find((plugin) => plugin.name === pluginName);
    if (!entry) {
      report(`${path}: no "${pluginName}" entry`);
      continue;
    }
    const source = typeof entry.source === 'string' ? entry.source : entry.source?.path;
    if (!source || !existsSync(join(repositoryRoot, source))) report(`${path}: source ${source} does not exist`);
  }

  // Claude Code and Kiro bundle the server; Cursor, Codex and Gemini get it from the connect step,
  // because they don't drop a bundled server that duplicates one the user already connected.
  for (const path of ['.mcp.json', 'mcp.json']) {
    const server = readJson(join(pluginRoot, path))?.mcpServers?.envole;
    if (!server) report(`${path}: must register the "envole" MCP server`);
    else if (!server.url?.includes(defaultMcpUrl)) report(`${path}: the envole server must default to ${defaultMcpUrl}`);
  }
  for (const path of ['.codex-plugin/plugin.json', '.cursor-plugin/plugin.json', 'gemini-extension.json']) {
    if (readJson(join(pluginRoot, path))?.mcpServers) report(`${path}: must not bundle an MCP server; the connect step adds it`);
  }
  const connectScript = readFileSync(join(pluginRoot, 'skills/envole/connect/connect-envole.sh'), 'utf8');
  if (!connectScript.includes(`DEFAULT_URL="${defaultMcpUrl}"`)) report(`connect-envole.sh: DEFAULT_URL must be ${defaultMcpUrl}`);

  const power = readFrontmatter(join(pluginRoot, 'POWER.md'));
  if (power?.version !== claudeManifest?.version) report(`POWER.md: version ${power?.version} differs from ${claudeManifest?.version}`);
}

function validateSkillsAndAgents() {
  const skillsRoot = join(pluginRoot, 'skills');
  for (const skill of readdirSync(skillsRoot)) {
    const frontmatter = readFrontmatter(join(skillsRoot, skill, 'SKILL.md'));
    if (!frontmatter?.name || !frontmatter?.description) report(`skills/${skill}/SKILL.md: frontmatter needs name and description`);
    else if (frontmatter.name !== skill) report(`skills/${skill}/SKILL.md: name "${frontmatter.name}" must match its directory`);
  }
  for (const agent of readdirSync(join(pluginRoot, 'agents')).filter((name) => name.endsWith('.md'))) {
    const frontmatter = readFrontmatter(join(pluginRoot, 'agents', agent));
    if (!frontmatter?.name || !frontmatter?.description) report(`agents/${agent}: frontmatter needs name and description`);
  }
}

function validateLinks() {
  const markdownFiles = listFiles(pluginRoot).filter((path) => path.endsWith('.md'));
  for (const path of markdownFiles) {
    const text = readFileSync(path, 'utf8');
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/.test(target) || target.startsWith('#')) continue;
      if (!existsSync(resolve(dirname(path), target.split('#')[0]))) {
        report(`${relative(repositoryRoot, path)}: broken link ${target}`);
      }
    }
  }
}

// Each bundle lists the plugin files it contains; directories are copied whole.
const bundles = {
  gemini: ['gemini-extension.json', 'GEMINI.md', 'README.md', 'LICENSE', 'skills', 'agents', 'commands/implement.toml', 'commands/connect.toml', 'commands/feedback.toml'],
  kiro: ['POWER.md', 'mcp.json', 'README.md', 'LICENSE', 'skills', 'agents'],
};

function buildBundles(outputRoot) {
  rmSync(outputRoot, { recursive: true, force: true });
  for (const [platform, entries] of Object.entries(bundles)) {
    const bundleRoot = join(outputRoot, platform, pluginName);
    for (const entry of entries) {
      const destination = join(bundleRoot, entry);
      mkdirSync(dirname(destination), { recursive: true });
      cpSync(join(pluginRoot, entry), destination, { recursive: true });
    }
  }
  writeFileSync(join(outputRoot, 'README.md'), '# dist\n\nGenerated by `npm run build` from `plugins/envole-sw-factory/`. Do not edit by hand.\n');
}

function compareTrees(expectedRoot, actualRoot) {
  const relativeFiles = (root) => (existsSync(root) ? listFiles(root).map((path) => relative(root, path)).sort() : []);
  const expected = relativeFiles(expectedRoot);
  const actual = relativeFiles(actualRoot);
  for (const path of expected.filter((path) => !actual.includes(path))) report(`dist/${path} is missing`);
  for (const path of actual.filter((path) => !expected.includes(path))) report(`dist/${path} is not generated by the build`);
  for (const path of expected.filter((path) => actual.includes(path))) {
    if (!readFileSync(join(expectedRoot, path)).equals(readFileSync(join(actualRoot, path)))) report(`dist/${path} is out of date`);
  }
}

const mode = process.argv[2] ?? '--build';
validateManifests();
validateSkillsAndAgents();
validateLinks();

if (problems.length === 0 && mode === '--check') {
  const freshRoot = mkdtempSync(join(tmpdir(), 'envole-plugin-dist-'));
  buildBundles(freshRoot);
  compareTrees(freshRoot, distributionRoot);
  rmSync(freshRoot, { recursive: true, force: true });
  if (problems.length > 0) report('Run "npm run build" and commit dist/.');
}

if (problems.length > 0) {
  console.error(problems.map((problem) => `✗ ${problem}`).join('\n'));
  process.exit(1);
}

if (mode === '--build') {
  buildBundles(distributionRoot);
  console.log('✓ Validated, and regenerated dist/');
} else {
  console.log(mode === '--check' ? '✓ Validated; dist/ is current' : '✓ Validated');
}
