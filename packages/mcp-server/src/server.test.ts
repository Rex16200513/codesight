import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { VisualProjectMapPayload } from '@codesight/core/engine';
import { BOARD_RESOURCE_URI, MCP_APP_MIME_TYPE } from './protocol.ts';
import { CodeSightMcpHandler, startStreamableHttpMcpServer } from './server.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
const SERVER_ENTRY = path.resolve(import.meta.dirname, './index.ts');

test('MCP Apps hosts can prefetch the CodeSight board and receive data for each tool call', async () => {
  const handler = new CodeSightMcpHandler();
  const init = await handler.handleMessage({ jsonrpc: '2.0', id: 0, method: 'initialize' });
  assert.match((init?.result as { instructions: string }).instructions, /call codesight_map first/);
  const list = await handler.handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  type ToolMetadata = { ui: { resourceUri: string }; 'openai/ui': { preferredModelDisplayMode: string } };
  const tools = (list?.result as { tools: Array<{ name: string; _meta?: ToolMetadata }> }).tools;
  for (const name of ['codesight_map', 'codesight_ask', 'codesight_trace', 'codesight_diagnose']) {
    const metadata = tools.find(tool => tool.name === name)?._meta;
    assert.equal(metadata?.ui.resourceUri, BOARD_RESOURCE_URI);
    assert.equal(metadata?.['openai/ui'].preferredModelDisplayMode, 'inline');
  }

  const resourceRequest = { jsonrpc: '2.0' as const, id: 2, method: 'resources/read', params: { uri: BOARD_RESOURCE_URI } };
  const prefetch = await handler.handleMessage(resourceRequest);
  const { mimeType, text } = (prefetch?.result as { contents: Array<{ mimeType: string; text: string }> }).contents[0];
  assert.equal(mimeType, MCP_APP_MIME_TYPE);
  assert.match(text, /<dialog[^>]+aria-labelledby="cs-sheet-title"/);
  assert.match(text, /ui\/initialize/);
  assert.match(text, /ui\/notifications\/tool-result/);

  const map = await handler.handleMessage({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'codesight_map', arguments: { repoDir: REPO_ROOT } },
  });
  type BoardResult = { _meta: { codesightBoard: {
    focusedFile?: string;
    visualMap: { nodes: Array<{ id: string }>; activeDiagnosis?: unknown };
  } } };
  const mapData = (map?.result as BoardResult)._meta.codesightBoard.visualMap;
  assert.ok(mapData.nodes.length > 0);
  assert.equal(mapData.activeDiagnosis, undefined);

  const diagnosis = await handler.handleMessage({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: {
      name: 'codesight_diagnose',
      arguments: { repoDir: REPO_ROOT, rawError: 'packages/core/src/schema.ts(104,3): error TS2322: Type mismatch.' },
    },
  });
  assert.ok((diagnosis?.result as BoardResult)._meta.codesightBoard.visualMap.activeDiagnosis);

  for (const [name, args] of [
    ['codesight_ask', { question: 'CodeSightMcpHandler' }],
    ['codesight_trace', { symbol: 'renderVisualProjectMapHtml' }],
  ] as const) {
    const response = await handler.handleMessage({
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name, arguments: { repoDir: REPO_ROOT, ...args } },
    });
    const { visualMap, focusedFile } = (response?.result as BoardResult)._meta.codesightBoard;
    assert.ok(focusedFile);
    assert.ok(visualMap.nodes.some(node => node.id === focusedFile));
    if (name === 'codesight_trace') assert.equal(focusedFile, 'packages/mcp-server/src/uiCards.ts');
  }
  assert.deepEqual(await handler.handleMessage(resourceRequest), prefetch);
});

test('The host can submit a selected component wireframe without replacing the board', async t => {
  const repoDir = mkdtempSync(path.join(tmpdir(), 'codesight-ui-'));
  t.after(() => rmSync(repoDir, { recursive: true, force: true }));
  const file = 'MentalModelCard.tsx';
  const other = 'AnotherCard.tsx';
  writeFileSync(path.join(repoDir, file), 'export const MentalModelCard = () => <h2>上下文地图</h2>;');
  writeFileSync(path.join(repoDir, other), 'export const AnotherCard = () => <h2>另一张卡片</h2>;');
  const handler = new CodeSightMcpHandler();
  const rpc = async (args: Record<string, unknown>, name = 'codesight_map') => {
    const reply = await handler.handleMessage({
      jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: { repoDir, ...args } },
    });
    assert.equal(reply?.error, undefined);
    return reply?.result as {
      content: Array<{ text?: string }>;
      _meta: { codesightBoard: { visualMap: VisualProjectMapPayload; openFile?: string } };
    };
  };

  const source = await rpc({ prototypeFiles: [file, '../outside.tsx'] });
  assert.match(source.content[1].text!, /<h2>上下文地图<\/h2>/);
  assert.doesNotMatch(source.content.map(item => item.text).join('\n'), /<h2>另一张卡片<\/h2>/);
  assert.match(source.content[2].text!, /unavailable/);

  const prototype = { kind: 'ui-card', visualSummary: '展示上下文地图。', blocks: [{ type: 'header', label: '上下文地图' }] };
  const generated = await rpc({ architectureOverride: { prototypes: { [file]: prototype } } });
  const { openFile, visualMap } = generated._meta.codesightBoard;
  assert.equal(openFile, file);
  assert.deepEqual(visualMap.nodes.find(node => node.id === file)?.prototypeSpec?.blocks, prototype.blocks);
  assert.deepEqual(visualMap.zones, source._meta.codesightBoard.visualMap.zones);

  await rpc({ architectureOverride: { prototypes: { [other]: { ...prototype, kind: 'ui-card' } } } });
  const reloaded = await rpc({ question: 'MentalModelCard' }, 'codesight_ask');
  assert.equal(reloaded._meta.codesightBoard.visualMap.nodes.filter(node => node.prototypeSpec).length, 2);
});

test('Stdio MCP Server handles initialize, tools/list, tools/call (trace & diagnose), and ui:// resource read', async () => {
  const child = spawn(process.execPath, ['--experimental-strip-types', SERVER_ENTRY], {
    cwd: REPO_ROOT,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const pending = new Map<number, (msg: Record<string, unknown>) => void>();
  let buf = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk: string) => {
    buf += chunk;
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const parsed = JSON.parse(line) as Record<string, unknown>;
      const id = parsed.id as number;
      if (pending.has(id)) {
        pending.get(id)!(parsed);
        pending.delete(id);
      }
    }
  });

  let nextId = 1;
  const rpc = (method: string, params: Record<string, unknown>) =>
    new Promise<Record<string, unknown>>((resolve) => {
      const id = nextId++;
      pending.set(id, resolve);
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });

  try {
    const init = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {} });
    assert.equal((init.result as { serverInfo: { name: string } }).serverInfo.name, 'codesight');

    const listed = await rpc('tools/list', {});
    const toolNames = ((listed.result as { tools: Array<{ name: string }> }).tools).map((t) => t.name);
    assert.deepEqual(toolNames, [
      'codesight_map',
      'codesight_ask',
      'codesight_trace',
      'codesight_diagnose',
      'codesight_settings',
    ]);

    const traceRes = await rpc('tools/call', {
      name: 'codesight_trace',
      arguments: { symbol: 'buildSurgicalFixPrompt', repoDir: REPO_ROOT },
    });
    const traceContent = (traceRes.result as { content: Array<{ type: string; text?: string }> }).content;
    assert.match(traceContent[0].text ?? '', /CodeSightHUD/);

    const diagRes = await rpc('tools/call', {
      name: 'codesight_diagnose',
      arguments: {
        repoDir: REPO_ROOT,
        rawError: `packages/core/src/schema.ts(104,3): error TS2322: Type 'string' is not assignable to type 'number'.`,
      },
    });
    const diagContent = (diagRes.result as { content: Array<{ type: string; text?: string }> }).content;
    assert.match(diagContent[0].text ?? '', /high-hub/);

    const uiRead = await rpc('resources/read', { uri: 'ui://codesight/diagnose/latest' });
    const html = ((uiRead.result as { contents: Array<{ text: string }> }).contents)[0].text;
    assert.match(html, /cs-cols/);
    assert.match(html, /cs-backdrop/);
    assert.match(html, /cs-open-settings/);
    assert.match(html, /renderPrototypeSvg/);

    const settingsRes = await rpc('tools/call', {
      name: 'codesight_settings',
      arguments: { action: 'get' },
    });
    const settingsText = ((settingsRes.result as { content: Array<{ text?: string }> }).content)[0].text ?? '';
    assert.match(settingsText, /CodeSight Settings/);
  } finally {
    child.kill('SIGTERM');
  }
});

test('Streamable HTTP MCP Server (/mcp) serves ChatGPT & Antigravity remote requests cleanly', async () => {
  const server = startStreamableHttpMcpServer(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 4318;

  try {
    const get = await fetch(`http://127.0.0.1:${port}/mcp`);
    assert.equal(get.status, 405);

    const resp = await fetch(`http://127.0.0.1:${port}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'codesight_map', arguments: { repoDir: REPO_ROOT } },
      }),
    });
    assert.equal(resp.status, 200);
    const json = (await resp.json()) as { result: { content: Array<{ text?: string }> } };
    assert.match(json.result.content[0].text ?? '', /CodeSight Map/);
  } finally {
    server.close();
  }
});
