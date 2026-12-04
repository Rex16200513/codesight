#!/usr/bin/env node
import { existsSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { startStdioMcpServer, startStreamableHttpMcpServer } from './server.ts';

export * from './server.ts';
export * from './uiCards.ts';

const entry = process.argv[1];
if (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href) {
  const isHttp = process.argv.includes('--http');
  if (isHttp) {
    const portIdx = process.argv.indexOf('--port');
    const port = portIdx >= 0 ? Number(process.argv[portIdx + 1]) || 4318 : 4318;
    startStreamableHttpMcpServer(port);
  } else {
    startStdioMcpServer();
  }
}
