import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CodeSightMcpHandler, renderWorkProjectMapHtml } from '../../../server/index.js';

async function run() {
  const [projectDir, output, blueprintFile] = process.argv.slice(2);
  if (!projectDir || !output || path.extname(output).toLowerCase() !== '.html') {
    throw new Error('Usage: node render-board.mjs <project-directory> <output.html> [blueprint.json]');
  }
  const workspace = new CodeSightMcpHandler(projectDir);
  const architectureOverride = blueprintFile
    ? JSON.parse(await readFile(blueprintFile, 'utf8'))
    : undefined;
  const response = await workspace.handleMessage({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'codesight_map', arguments: { architectureOverride } },
  });
  const board = response?.result?._meta?.codesightBoard;
  if (!board?.visualMap) {
    throw new Error(response?.error?.message ?? 'CodeSight did not return an architecture map.');
  }

  const html = renderWorkProjectMapHtml(board.visualMap, board.preferences, board.openFile);
  if (Buffer.byteLength(html) >= 1_000_000) {
    throw new Error('This graph exceeds the inline display limit. Select a project subdirectory.');
  }

  const destination = path.resolve(output);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, html, 'utf8');
  console.log('visualize' + JSON.stringify({ path: destination, title: 'CodeSight · ' + board.visualMap.repoName }) + '');
}

run().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
