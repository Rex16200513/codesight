import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOL_DEFINITIONS } from '../packages/mcp-server/dist/protocol.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const { version, license, homepage, repository, bugs } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const require = createRequire(new URL('../packages/core/package.json', import.meta.url));
const typescript = path.dirname(require.resolve('typescript/package.json'));
const target = process.argv[2];
if (target !== 'claude' && target !== 'openai') {
  throw new Error('Usage: node scripts/package-desktop.mjs <claude|openai> [output]');
}
const openAiFolder = 'CodeSight-OpenAI-Desktop';
const marketplaceName = 'codesight-local';
const filename = target === 'claude' ? 'CodeSight-Claude-Desktop.mcpb' : `${openAiFolder}.zip`;
const output = path.resolve(process.argv[3] ?? path.join(root, 'dist', filename));
const staging = mkdtempSync(path.join(tmpdir(), 'codesight-desktop-'));
const archive = path.join(staging, filename);
const description = 'Explore local projects as interactive architecture and diagnostic cards in chat.';
const author = { name: 'CodeSight Contributors' };

function stageRuntime(bundle) {
  const server = path.join(bundle, 'server');
  const modules = path.join(server, 'node_modules');
  const core = path.join(modules, '@codesight/core');
  cpSync(path.join(root, 'packages/mcp-server/dist'), server, { recursive: true });
  writeFileSync(path.join(server, 'package.json'), '{ "type": "module" }\n');
  mkdirSync(core, { recursive: true });
  cpSync(path.join(root, 'packages/core/dist'), path.join(core, 'dist'), { recursive: true });
  copyFileSync(path.join(root, 'packages/core/package.json'), path.join(core, 'package.json'));
  cpSync(typescript, path.join(modules, 'typescript'), { recursive: true });
  copyFileSync(path.join(root, 'LICENSE'), path.join(bundle, 'LICENSE'));
  copyFileSync(path.join(root, 'assets/codesight-logo.png'), path.join(bundle, 'icon.png'));
}

function packageClaude() {
  const bundle = path.join(staging, 'bundle');
  stageRuntime(bundle);
  writeJson(path.join(bundle, 'manifest.json'), {
    manifest_version: '0.3',
    name: 'codesight',
    display_name: 'CodeSight',
    version,
    description,
    author,
    repository,
    homepage,
    license,
    icon: 'icon.png',
    server: {
      type: 'node',
      entry_point: 'server/index.js',
      mcp_config: {
        command: 'node',
        args: ['${__dirname}/server/index.js'],
      },
    },
    tools: TOOL_DEFINITIONS.map(({ name, description }) => ({ name, description })),
  });
  execFileSync('zip', ['-q', '-X', '-r', archive, 'manifest.json', 'server', 'LICENSE', 'icon.png'], { cwd: bundle });
}

function packageOpenAi() {
  const folder = path.join(staging, openAiFolder);
  const bundle = path.join(folder, 'plugins', 'codesight');
  stageRuntime(bundle);
  cpSync(path.join(root, 'plugins/codesight/skills/codesight-work'), path.join(bundle, 'skills/codesight-work'), { recursive: true });

  const screenshots = ['01-architecture-map.png', '02-prototype-modal.png', '03-error-diagnosis.png'];
  const screenshotFolder = path.join(bundle, 'screenshots');
  mkdirSync(screenshotFolder);
  for (const image of screenshots) {
    copyFileSync(path.join(root, 'assets', 'screenshots', image), path.join(screenshotFolder, image));
  }

  writeJson(path.join(bundle, 'plugin.json'), {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
    name: 'codesight',
    version,
    description,
    author,
    extensions: {
      'com.openai': {
        requires_local_executor: true,
        interface: {
          displayName: 'CodeSight',
          shortDescription: 'Interactive local code maps',
          longDescription: [
            'See how a local codebase fits together without leaving your conversation. Ask CodeSight to open an architecture map, find the files behind a feature, trace a caller, or inspect the impact of an error or uncommitted change.',
            'In a conversation that supports MCP Apps, CodeSight opens an interactive card. Select a file to see its role, dependencies, and dependents in a popup. Follow related files directly from the popup.',
            'In a local ChatGPT Work or Codex conversation, select CodeSight and ask it to show your current project. The desktop plugin needs Node.js. See INSTALL.txt in the release ZIP for local and remote setup.',
          ].join('\n\n'),
          developerName: author.name,
          category: 'Productivity',
          capabilities: ['Interactive'],
          websiteURL: homepage,
          supportURL: bugs.url,
          logo: './icon.png',
          composerIcon: './icon.png',
          screenshots: screenshots.map(image => `./screenshots/${image}`),
          defaultPrompt: [
            'Show me how my current local project is organized.',
            'Find where authentication is implemented and show its dependencies.',
            'Show which files could be affected by my uncommitted changes.',
          ],
        },
      },
    },
  });
  writeJson(path.join(bundle, 'mcp.json'), {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
    mcpServers: {
      codesight: {
        type: 'stdio',
        command: 'node',
        args: ['${PLUGIN_ROOT}/server/index.js'],
      },
    },
  });
  const marketplaceFolder = path.join(folder, '.agents', 'plugins');
  mkdirSync(marketplaceFolder, { recursive: true });
  writeJson(path.join(marketplaceFolder, 'marketplace.json'), {
    name: marketplaceName,
    interface: { displayName: 'CodeSight Local' },
    plugins: [{
      name: 'codesight',
      source: { source: 'local', path: './plugins/codesight' },
      policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
      category: 'Productivity',
    }],
  });
  writeFileSync(path.join(folder, 'INSTALL.txt'), `CodeSight for Codex and ChatGPT Work\n\n` +
    `ChatGPT Work and Codex (local sessions)\n` +
    `Requirements: Codex CLI and Node.js available to the local host.\n\n` +
    `1. Extract the ZIP and keep this folder. Open a terminal in this folder.\n` +
    `2. Run: codex plugin marketplace add .\n` +
    `3. Run: codex plugin add codesight@${marketplaceName}\n` +
    `   In the desktop app you can also install it from Plugins → CodeSight Local.\n` +
    `4. In a local Work or Codex conversation select @CodeSight and ask: Show me how my project is organized.\n` +
    `   Supply the absolute project path if the conversation has no selected project. Click a file in the card to open its details.\n\n` +
    `ChatGPT Work (remote session using a private custom MCP plugin)\n` +
    `1. Set up OpenAI Secure MCP Tunnel with a runtime API key and a tunnel associated with your ChatGPT workspace.\n` +
    `   https://developers.openai.com/api/docs/guides/secure-mcp-tunnels\n` +
    `2. Use this stdio command in the tunnel client. Replace all three paths with absolute paths.\n` +
    `   "/path/to/node" "/path/to/CodeSight-OpenAI-Desktop/plugins/codesight/server/index.js" --workspace "/path/to/project"\n` +
    `3. Keep tunnel-client running. In ChatGPT select Plugins → Add custom MCP server → Tunnel, select that tunnel, and create and install the private CodeSight plugin.\n` +
    `4. Select the private CodeSight plugin in a Work chat. Ask it to map the configured project and click a file in the inline card.\n\n` +
    `Both paths use the bundled server and original interactive board. Remote sessions send tool results through the tunnel.\n`);
  execFileSync('zip', ['-q', '-X', '-r', archive, openAiFolder], { cwd: staging });
}

function writeJson(file, value) {
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

try {
  if (target === 'claude') packageClaude();
  else packageOpenAi();
  mkdirSync(path.dirname(output), { recursive: true });
  copyFileSync(archive, output);
  console.log(output);
} finally {
  rmSync(staging, { recursive: true, force: true });
}
