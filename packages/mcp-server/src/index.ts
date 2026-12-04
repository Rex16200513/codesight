#!/usr/bin/env node
import { existsSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { startStdioMcpServer, startStreamableHttpMcpServer } from './server.ts';

export * from './server.ts';
export * from './uiCards.ts';

const entry = process.argv[1];
if (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href) {
  const workspaceFlag = process.argv.indexOf('--workspace', 2);
  const workspaceDir = workspaceFlag >= 0 ? process.argv[workspaceFlag + 1] : undefined;
  if (workspaceFlag >= 0 && (!workspaceDir?.trim() || workspaceDir.startsWith('--'))) {
    console.error('Usage: codesight-mcp --workspace <project-directory> [--http [--port <port>]]');
    process.exit(1);
  }

  const isHttp = process.argv.includes('--http');
  if (isHttp) {
    const portIdx = process.argv.indexOf('--port');
    const port = portIdx >= 0 ? Number(process.argv[portIdx + 1]) || 4318 : 4318;
    startStreamableHttpMcpServer(port, undefined, workspaceDir);
  } else {
    startStdioMcpServer(workspaceDir);
  }
}
