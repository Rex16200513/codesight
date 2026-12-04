import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import {
  BOARD_RESOURCE_URI,
  MCP_APP_MIME_TYPE,
  SERVER_INFO,
  SERVER_INSTRUCTIONS,
  TOOL_DEFINITIONS,
  type JsonRpcRequest,
  type JsonRpcResponse,
  type UiResourceEntry,
} from './protocol.ts';
import { executeCodeSightTool } from './toolHandlers.ts';
import { startStdioTransport, startStreamableHttpTransport } from './transports.ts';
import { renderVisualProjectMapHtml } from './uiCards.ts';

export { SERVER_INFO, TOOL_DEFINITIONS, type JsonRpcRequest, type JsonRpcResponse, type UiResourceEntry };

const boardResource = {
  uri: BOARD_RESOURCE_URI,
  name: 'CodeSight Architecture and Diagnosis',
  mimeType: MCP_APP_MIME_TYPE,
};

const workspaceTools = TOOL_DEFINITIONS.filter(tool => tool.name !== 'codesight_settings').map(tool => {
  const { repoDir, ...properties } = tool.inputSchema.properties;
  return { ...tool, inputSchema: { ...tool.inputSchema, properties } };
});

/**
 * Core protocol handler shared identically between Stdio (local agents) and Streamable HTTP (ChatGPT / Remote MCP).
 */
export class CodeSightMcpHandler {
  private readonly uiResources = new Map<string, UiResourceEntry>();
  private readonly workspace?: { configured: string; canonical: string };

  constructor(workspaceDir?: string) {
    if (workspaceDir === undefined) return;
    const configured = path.resolve(workspaceDir);
    const canonical = realpathSync(configured);
    if (!statSync(canonical).isDirectory()) {
      throw new Error('CodeSight --workspace must point to a directory.');
    }
    this.workspace = { configured, canonical };
  }

  async handleMessage(msg: JsonRpcRequest): Promise<JsonRpcResponse | null> {
    // Notifications have no id and expect no response
    if (msg.id === undefined) {
      return null;
    }

    try {
      switch (msg.method) {
        case 'initialize': {
          const clientProto =
            typeof msg.params?.protocolVersion === 'string'
              ? msg.params.protocolVersion
              : '2025-03-26';
          return {
            jsonrpc: '2.0',
            id: msg.id,
            result: {
              protocolVersion: clientProto,
              serverInfo: SERVER_INFO,
              instructions: SERVER_INSTRUCTIONS + (this.workspace
                ? ' This connection is bound to a single project. Omit repoDir when calling tools.'
                : ' Pass the absolute path of the current local workspace when known.'),
              capabilities: {
                tools: { listChanged: false },
                resources: { subscribe: false, listChanged: false },
                extensions: {
                  'io.modelcontextprotocol/ui': { mimeTypes: [MCP_APP_MIME_TYPE] },
                },
                experimental: {
                  'io.modelcontextprotocol/ui': { supported: true },
                },
              },
            },
          };
        }

        case 'ping':
          return { jsonrpc: '2.0', id: msg.id, result: {} };

        case 'tools/list':
          return {
            jsonrpc: '2.0',
            id: msg.id,
            result: { tools: this.workspace ? workspaceTools : TOOL_DEFINITIONS },
          };

        case 'resources/templates/list':
          return { jsonrpc: '2.0', id: msg.id, result: { resourceTemplates: [] } };

        case 'resources/list': {
          const resources = Array.from(this.uiResources.entries()).map(([uri, entry]) => ({
            uri,
            name: entry.title,
            mimeType: 'text/html+mcp',
          }));
          return {
            jsonrpc: '2.0',
            id: msg.id,
            result: { resources: [boardResource, ...resources] },
          };
        }

        case 'resources/read': {
          const uri = String(msg.params?.uri ?? '');
          if (uri === BOARD_RESOURCE_URI) {
            const { mimeType } = boardResource;
            return {
              jsonrpc: '2.0',
              id: msg.id,
              result: { contents: [{ uri, mimeType, text: renderVisualProjectMapHtml() }] },
            };
          }
          const found = this.uiResources.get(uri);
          if (!found) {
            return {
              jsonrpc: '2.0',
              id: msg.id,
              error: { code: -32002, message: `UI resource not found: ${uri}` },
            };
          }
          return {
            jsonrpc: '2.0',
            id: msg.id,
            result: {
              contents: [
                {
                  uri,
                  mimeType: 'text/html+mcp',
                  text: found.html,
                },
              ],
            },
          };
        }

        case 'tools/call': {
          const params = msg.params ?? {};
          if (!this.workspace) return await executeCodeSightTool(msg.id, params, this.uiResources);

          if (!workspaceTools.some(tool => tool.name === params.name)) {
            return {
              jsonrpc: '2.0',
              id: msg.id,
              error: { code: -32602, message: 'This tool is unavailable on a workspace-bound CodeSight connection.' },
            };
          }

          const args = (params.arguments as Record<string, unknown> | undefined) ?? {};
          if (args.repoDir !== undefined) {
            const requested = typeof args.repoDir === 'string' && args.repoDir.trim()
              ? path.resolve(args.repoDir)
              : null;
            if (requested !== this.workspace.configured && requested !== this.workspace.canonical) {
              return {
                jsonrpc: '2.0',
                id: msg.id,
                error: { code: -32602, message: 'This CodeSight connection can only inspect its configured workspace.' },
              };
            }
          }

          return await executeCodeSightTool(
            msg.id,
            { ...params, arguments: { ...args, repoDir: this.workspace.canonical } },
            this.uiResources,
          );
        }

        default:
          return {
            jsonrpc: '2.0',
            id: msg.id,
            error: { code: -32601, message: `Method not found: ${msg.method}` },
          };
      }
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id: msg.id,
        error: {
          code: -32603,
          message: err instanceof Error ? err.message : 'Internal MCP error',
        },
      };
    }
  }
}

/** Transport 1: Local Stdio MCP Server (Antigravity, Claude Code, Claude Desktop, Cursor, VS Code, Codex, Orca) */
export function startStdioMcpServer(workspaceDir?: string) {
  return startStdioTransport(new CodeSightMcpHandler(workspaceDir));
}

/** Transport 2: Streamable HTTP MCP Server (`/mcp`, compatible with ChatGPT Apps SDK & Antigravity Remote MCP) */
export function startStreamableHttpMcpServer(port = 4318, host = '127.0.0.1', workspaceDir?: string) {
  return startStreamableHttpTransport(new CodeSightMcpHandler(workspaceDir), port, host);
}
