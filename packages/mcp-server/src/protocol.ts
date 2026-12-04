export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

export interface UiResourceEntry {
  title: string;
  html: string;
}

export const SERVER_INFO = {
  name: 'codesight',
  version: '1.0.7',
};

export const BOARD_RESOURCE_URI = 'ui://codesight/board.html';
export const MCP_APP_MIME_TYPE = 'text/html;profile=mcp-app';
export const SERVER_INSTRUCTIONS =
  'When the user selects CodeSight and asks to inspect or understand their current project, call codesight_map first and show its interactive card in the conversation. Use codesight_ask for a feature or file search, codesight_trace for a named symbol, and codesight_diagnose for changes or errors. These tools also return a card. For a component wireframe, inspect its source with codesight_map prototypeFiles if needed, then call codesight_map with architectureOverride.prototypes and render the resulting card. Keep the card as the main result and any accompanying text brief.';

const boardMetadata = {
  ui: { resourceUri: BOARD_RESOURCE_URI },
  'openai/outputTemplate': BOARD_RESOURCE_URI,
  'openai/ui': { preferredModelDisplayMode: 'inline' },
};

export const TOOL_DEFINITIONS = [
  {
    name: 'codesight_map',
    title: 'Open project architecture',
    description:
      'Open the interactive CodeSight board for a local repository. Use for requests such as “show my codebase”, “how is this project organized?”, or “看看我的代码结构”. Files on the board open their dependency details when selected.',
    inputSchema: {
      type: 'object',
      properties: {
        repoDir: {
          type: 'string',
          description: 'Absolute path to the repository root (defaults to current working directory).',
        },
        architectureOverride: {
          type: 'object',
          description:
            'Optional semantic architecture blueprint. To draw UI wireframes, pass {prototypes: {"repo/relative/Component.tsx": {kind: "ui-card", visualSummary: "Component role", blocks: [{type: "header", label: "Title"}, {type: "list", items: ["Row"]}]}}}. Prototype-only updates merge into the current board and are cached locally; zones are optional.',
        },
        prototypeFiles: {
          type: 'array',
          items: { type: 'string' },
          maxItems: 4,
          description: 'On an explicit UI wireframe request, return bounded source excerpts for up to four exact repo-relative UI paths. Use the source to generate architectureOverride.prototypes in a subsequent call.',
        },
        forceRefresh: {
          type: 'boolean',
          description:
            'When true, bypasses the cached .codesight/architecture.json and regenerates zones + UI wireframe prototypes using the configured BYOK LLM.',
        },
      },
    },
    _meta: boardMetadata,
  },
  {
    name: 'codesight_ask',
    title: 'Find code in the project',
    description:
      'Find where a feature, behavior, or file is implemented. Returns relevant files and an interactive CodeSight board focused on the best visible match.',
    inputSchema: {
      type: 'object',
      required: ['question'],
      properties: {
        question: {
          type: 'string',
          description: 'Natural language question (Chinese or English) or symbol/concept to locate.',
        },
        repoDir: {
          type: 'string',
          description: 'Absolute path to the repository root (defaults to current working directory).',
        },
      },
    },
    _meta: boardMetadata,
  },
  {
    name: 'codesight_trace',
    title: 'Trace code dependencies',
    description:
      'Trace cross-file AST callers and callees of a named function, React component, class, or type. Opens the CodeSight board at the matching file.',
    inputSchema: {
      type: 'object',
      required: ['symbol'],
      properties: {
        symbol: {
          type: 'string',
          description: 'Exact or partial function/component/type name to trace.',
        },
        repoDir: {
          type: 'string',
          description: 'Absolute path to the repository root (defaults to current working directory).',
        },
      },
    },
    _meta: boardMetadata,
  },
  {
    name: 'codesight_diagnose',
    title: 'Inspect errors and changes',
    description:
      'Project a terminal error stack trace and/or current git diff onto the repository dependency & AST call graph. Computes Blast Radius, Safe Zones, Silent Regression traps (removed guards / empty catch / as any), and concrete Fix Directions.',
    inputSchema: {
      type: 'object',
      properties: {
        rawError: {
          type: 'string',
          description: 'Raw compiler or runtime error / stack trace.',
        },
        useGit: {
          type: 'boolean',
          description: 'If true, safely inspects uncommitted git diff inside repoDir for blast radius and silent regressions.',
        },
        repoDir: {
          type: 'string',
          description: 'Absolute path to the repository root (defaults to current working directory).',
        },
      },
    },
    _meta: boardMetadata,
  },
  {
    name: 'codesight_settings',
    description:
      'View, update, or reset unified CodeSight settings (~/.codesight/config.json) shared across AI Agent plugins, CLI, and macOS HUD (language, dashed flow lines, silent regression guard, architecture mode, optional BYOK LLM).',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['get', 'set', 'reset'],
          description: 'Action to perform (defaults to "get").',
        },
        language: { type: 'string', enum: ['zh', 'en'] },
        dashedLines: { type: 'string', enum: ['always', 'hover'] },
        collapsedByDefault: { type: 'boolean' },
        autoOpenBrowser: { type: 'boolean' },
        silentRegressionGuard: { type: 'boolean' },
        architectureMode: { type: 'string', enum: ['auto', 'heuristic', 'llm'] },
        llm: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            baseUrl: { type: 'string' },
            apiKey: { type: 'string' },
            model: { type: 'string' },
          },
        },
        hud: {
          type: 'object',
          properties: {
            alwaysOnTop: { type: 'boolean' },
            opacity: { type: 'number' },
          },
        },
        repoDir: {
          type: 'string',
          description: 'Optional repo root if reading/writing project-scoped config.',
        },
      },
    },
    _meta: {
      ui: { resourceUri: 'ui://codesight/settings/latest' },
    },
  },
];
