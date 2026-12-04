import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const zip = process.argv[2];
if (!zip) throw new Error('Usage: node scripts/test-openai-package.mjs <release-zip>');

const tempDir = mkdtempSync(path.join(tmpdir(), 'codesight-openai-package-'));
try {
  execFileSync('unzip', ['-q', path.resolve(zip), '-d', tempDir]);
  const release = path.join(tempDir, 'CodeSight-OpenAI-Desktop');
  const plugin = path.join(release, 'plugins', 'codesight');
  const workspace = path.join(tempDir, 'Sample Project');
  mkdirSync(workspace);
  writeFileSync(path.join(workspace, 'entry.ts'), 'export const entry = "CodeSight";');
  assert.match(readFileSync(path.join(release, 'INSTALL.txt'), 'utf8'), /Secure MCP Tunnel/);
  const { codesight } = JSON.parse(readFileSync(path.join(plugin, 'mcp.json'), 'utf8')).mcpServers;
  const launchArgs = codesight.args.map(arg => arg.replace('${PLUGIN_ROOT}', plugin));
  const board = 'ui://codesight/board.html';
  const requests = [
    { method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {} } },
    { method: 'tools/list' },
    { method: 'resources/read', params: { uri: board } },
    { method: 'tools/call', params: { name: 'codesight_map' } },
  ];

  function checkPackage(scoped) {
    const calls = [...requests];
    if (scoped) {
      calls.push(
        { method: 'tools/call', params: { name: 'codesight_map', arguments: { repoDir: tempDir } } },
        { method: 'tools/call', params: { name: 'codesight_settings', arguments: { action: 'set' } } },
      );
    }
    const input = calls.map((call, index) => JSON.stringify({ jsonrpc: '2.0', id: index, ...call })).join('\n');
    const run = spawnSync(codesight.command, [...launchArgs, ...(scoped ? ['--workspace', workspace] : [])], {
      cwd: scoped ? tempDir : workspace,
      input: input + '\n',
      encoding: 'utf8',
      timeout: 15000,
    });
    if (run.error) throw run.error;
    assert.equal(run.status, 0, run.stderr);
    const replies = new Map(run.stdout.trim().split('\n').map(line => {
      const reply = JSON.parse(line);
      return [reply.id, reply];
    }));
    assert.equal(replies.get(0).result.serverInfo.name, 'codesight');
    const tools = replies.get(1).result.tools;
    assert.equal(tools.some(tool => tool.name === 'codesight_settings'), !scoped);
    const map = tools.find(tool => tool.name === 'codesight_map');
    assert.equal(map._meta.ui.resourceUri, board);
    assert.equal(map._meta['openai/outputTemplate'], board);
    assert.equal(Object.hasOwn(map.inputSchema.properties, 'repoDir'), !scoped);
    const [ui] = replies.get(2).result.contents;
    assert.equal(ui.mimeType, 'text/html;profile=mcp-app');
    assert.match(ui.text, /id="cs-stage"/);
    assert.match(ui.text, /id="cs-sheet"/);
    const { visualMap } = replies.get(3).result._meta.codesightBoard;
    assert.ok(visualMap.nodes.some(node => node.id === 'entry.ts'));
    if (scoped) {
      assert.match(replies.get(4).error.message, /configured workspace/);
      assert.match(replies.get(5).error.message, /unavailable/);
    }
    return ui.text;
  }

  const mcpCard = checkPackage(false);
  assert.equal(mcpCard, checkPackage(true));

  const workSkill = path.join(plugin, 'skills', 'codesight-work');
  assert.match(readFileSync(path.join(workSkill, 'SKILL.md'), 'utf8'), /render-board\.mjs/);
  const workView = path.join(tempDir, 'codesight-architecture.html');
  const reference = execFileSync(
    process.execPath,
    [path.join(workSkill, 'scripts', 'render-board.mjs'), workspace, workView],
    { encoding: 'utf8', cwd: tempDir, timeout: 15000 },
  ).trim();
  assert.equal(JSON.parse(reference.match(/^visualize(.*)$/)?.[1] ?? '{}').path, workView);
  const inline = readFileSync(workView, 'utf8');
  assert.equal(inline.match(/<style>[\s\S]*?<\/style>/)?.[0], mcpCard.match(/<style>[\s\S]*?<\/style>/)?.[0]);
  assert.match(inline, /id="cs-sheet"/);
  assert.match(inline, /"id":"entry\.ts"/);
  assert.doesNotMatch(inline, /<!doctype|<body>|\bfetch\(/i);
  console.log('The extracted ZIP renders the original CodeSight board for local Codex, local Work, and workspace-bound MCP.');
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
