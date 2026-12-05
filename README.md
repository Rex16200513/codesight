<p align="center">
  <img src="./assets/codesight-social.png" alt="CodeSight — See what your AI changed, before it breaks." width="820" />
</p>

<p align="center">
  <a href="https://github.com/Rex16200513/codesight/actions/workflows/ci.yml"><img src="https://github.com/Rex16200513/codesight/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/Rex16200513/codesight/releases"><img src="https://img.shields.io/github/v/release/Rex16200513/codesight?style=flat-square&color=111111" alt="Latest Release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Node.js-24%20tested-111111?style=flat-square" alt="Tested with Node.js 24" />
  <img src="https://img.shields.io/badge/languages-TS%20%7C%20JS%20%7C%20Python-0071E3?style=flat-square" alt="TypeScript, JavaScript, Python" />
  <img src="https://img.shields.io/badge/protocol-MCP%20%2B%20MCP%20Apps-0071E3?style=flat-square" alt="MCP + MCP Apps" />
</p>

<p align="center">
  <strong>English</strong> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="https://github.com/Rex16200513/codesight/releases/download/v1.0.1/codesight-promo.mp4">Watch 1080p60 Promo Video</a> ·
  <a href="./CHANGELOG.md">Changelog</a>
</p>

---

**CodeSight** is a local-first **GraphRAG code comprehension and diagnostic engine** for AI-assisted coding.

[Quick start](#quick-start) · [ChatGPT Work](#chatgpt-work-local-projects) · [Codex local plugin](#codex-local-plugin) · [Claude Desktop extension](#claude-desktop-extension)

As AI agents edit across dozens of files, two failure modes appear repeatedly: **losing track of architecture** and **silent regressions** (removing validation guards, swallowing exceptions with empty `catch {}`, or hiding type errors with `as any`). CodeSight builds a deterministic AST call graph and dependency map locally in milliseconds, intercepts silent regressions with **zero LLM tokens**, and renders clean interactive visual cards directly inside your AI agent or as a native macOS Floating HUD.

---

## Live Preview

<p align="center">
  <img src="./assets/codesight-demo.gif" alt="CodeSight Product Demo" width="820" />
</p>

<p align="center">
  <sub>Full HD 1080p 60fps launch video: <a href="https://github.com/Rex16200513/codesight/releases/download/v1.0.1/codesight-promo.mp4">Download from GitHub Release v1.0.1</a></sub>
</p>

---

## Who Is CodeSight For?

CodeSight bridges the gap between **visual product thinking** and **precise code-level debugging**:

- **Product Managers, Designers & Non-Technical Builders (Vibe Coders)**
  - Grasp the overall repository structure in seconds without reading raw source code.
  - See **which frontend components control what appears on screen** — click any UI file to preview its inferred wireframe prototype (page, modal, HUD, card) and relationships.
  - Spot **which backend and shared modules are Core hubs** (high downstream usage) so you know what is safe to tweak vs. what needs extra care before prompting an AI agent.
- **Engineers & Full-Stack Developers**
  - Jump straight from a compiler/runtime error or `git diff` to the **exact code block, line range, and cross-file AST callers** involved.
  - Inspect **blast radius** (direct & indirect downstream impact) and **safe zone count** before modifying shared types, schemas, or APIs.
  - Catch **silent regressions** (`as any`, empty `catch {}`, removed auth/validation guards) deterministically with **0 LLM tokens**, and choose between a minimal backward-compatible fix or a coordinated multi-file update.

---

## What CodeSight Does on Top of GraphRAG

Instead of feeding raw chunks of text into an LLM, CodeSight runs a deterministic **5-stage local GraphRAG pipeline** over your repository:

1. **Incremental AST & Multi-Language Parsing** (`astParser.ts`, `repoIndexer.ts`)
   Parses TypeScript / JavaScript / TSX / JSX with the real **TypeScript Compiler API** (eliminating regex false positives) alongside a **Python** relative/dotted import & call parser, with SHA-256 hash caching in `.codesight/index.json` for millisecond incremental updates.
2. **Dual-Layer Graph Construction** (`codeGraph.ts`, `graphProvider.ts`, `mcpGraphProvider.ts`)
   Builds both a **File Dependency Graph** (in-degree, out-degree, transitive downstream reach, Core-hub detection) and a **Cross-File Symbol Call Graph** (exact function, class, and React JSX component callers with line numbers), with pluggable external stdio Graph-RAG MCP support.
3. **Hybrid Retrieval with Reciprocal Rank Fusion** (`embeddingIndex.ts`)
   Combines **Okapi BM25** + **bilingual semantic vectors** + **1-hop graph propagation** (with barrel `index.ts` damping) to surface the exact minimal code slice — typically reducing whole-repo LLM context by **~97%**.
4. **Semantic Architecture & Prototype Abstraction** (`architecturePlanner.ts`, `visualMap.ts`)
   Transforms raw graph nodes into human-readable **Frontend / Backend / Shared** vertical layers, plain-language roles, and auto-inferred **UI wireframe / API flow prototypes** — powered by 0-token heuristics, host-agent `architectureOverride` caching, or optional BYOK LLM planning.
5. **Deterministic Error Projection & Silent Regression Guard** (`staticAnalyzer.ts`, `comprehensionEngine.ts`)
   Strips stack-trace noise, projects errors and `git diff` hunks onto exact AST symbols and blast radius, flags `REMOVED_GUARD` / `SWALLOWED_ERROR` / `TYPE_ESCAPE_HATCH` at **0 tokens**, and generates scoped architectural fix options for your AI agent.

---

## Why CodeSight

| Capability | Raw AI Agent | With CodeSight |
| --- | --- | --- |
| **Understanding an unfamiliar repo** | Burns 25k–60k tokens skimming files | Incremental AST + dependency map in ~25ms (**0 LLM tokens**) |
| **Checking who calls a shared type/fn** | Text grep, often misses re-exports or JSX callers | Deterministic cross-file AST symbol call graph (`codesight_trace`) |
| **Debugging multi-file errors** | Blind trial-and-error loops | Projects stack trace onto dependency graph (**~97% token reduction**) |
| **Catching silent regressions** | Frequently passes build via `as any` or empty `catch` | Instant 0-token diff guard flags `REMOVED_GUARD`, `SWALLOWED_ERROR`, `TYPE_ESCAPE_HATCH` |
| **Human visibility in chat** | Walls of markdown text | Collapsible, bilingual interactive cards with UI wireframes & directional dashed flows |

---

## Product Tour

### 1. Layered Architecture & Directional Flow Lines
Automatically detects **Frontend**, **Backend**, and **Shared / Core** separation across TypeScript, JavaScript, and Python repositories. Hover any file to trace its exact **1-hop dependencies** (blue dashed) and **impacted consumers** (amber/red dashed).

<p align="center">
  <img src="./assets/screenshots/01-architecture-map.png" alt="Layered Architecture Map" width="800" />
</p>

### 2. UI Wireframes, Non-UI Relation Graphs & 0-Token Split Tips
Select a UI component and click **Generate with current AI**. On hosts that support MCP Apps messages, the conversation model reads the component and provides the wireframe blocks. CodeSight draws them, caches them locally, and requires no additional API key for this flow. Backend and core files show their **local AST dependency graph**. Large or highly coupled files are flagged with `● Large` and a **Safe Split** prompt.

<p align="center">
  <img src="./assets/screenshots/02-prototype-modal.png" alt="Prototype Modal" width="800" />
</p>

### 3. Error Blast Radius & Guided Fix Directions
When a build or runtime error occurs, CodeSight highlights the fault origin in red, draws impacted downstream links, catches silent regressions, and presents a clean **2-option decision fork** (e.g., *keep exports compatible* vs *cascade update all callers*) before the AI touches shared code.

<p align="center">
  <img src="./assets/screenshots/03-error-diagnosis.png" alt="Error Diagnosis & Fix Fork" width="800" />
</p>

### 4. Collapsible Cards & Unified Settings Across Agents and macOS HUD
Built for long debugging threads: click the top bar or chevron to collapse any card into a **44px single-line bar** (with an inline fault badge), or open **`⚙ Settings`** to customize language (`EN` / `中文`), dashed lines, default-collapsed mode, regression guard, and optional BYOK models — persisted to `~/.codesight/config.json` and shared with the native macOS HUD.

<table>
  <tr>
    <td width="52%" valign="top">
      <img src="./assets/screenshots/04-settings-drawer.png" alt="In-Card Settings Sheet" width="100%" />
      <p align="center"><sub>In-card Apple-style Settings synced to <code>~/.codesight/config.json</code></sub></p>
    </td>
    <td width="48%" valign="middle">
      <img src="./assets/screenshots/05-collapsed-bar.png" alt="Collapsed 44px Pill Bar" width="100%" />
      <p align="center"><sub>Collapsed 44px single-line bar keeps long chat threads clean</sub></p>
      <br />
      <ul>
        <li><strong>Agent Plugin Settings</strong>: click <code>⚙</code> or call <code>codesight_settings</code></li>
        <li><strong>macOS HUD Settings</strong>: press <code>⌘,</code> for Language, Always on Top, Opacity &amp; Guard</li>
        <li><strong>CLI Settings</strong>: <code>codesight config show | set | reset</code></li>
      </ul>
    </td>
  </tr>
</table>

---

## Ecosystem Compatibility (11 Mainstream AI Agents + Native macOS HUD)

<p align="center">
  <img src="./assets/codesight-ecosystem.png" alt="CodeSight Ecosystem — DeepSeek Harness, Antigravity, Claude Code, Claude Desktop, Cursor, Windsurf, VS Code, Cline, OpenCode, Codex CLI, ChatGPT Apps, macOS HUD" width="840" />
</p>

| Client / Environment | Integration Mode | Interactive Board | Setup Command |
| --- | --- | --- | --- |
| **DeepSeek Harness (`dsh`)** | Native Cordis Bundle (`@codesight/dsh-plugin`) + MCP Overlay | Inline Web UI Slot (`tool.call.toolview`) | `dsh plugin add ./packages/dsh-plugin` or `... install --target deepseek-harness` |
| **Antigravity** | Native Plugin + MCP Apps (`stdio`) | Inline Chat Cards | `node packages/cli/dist/cli.js install --target antigravity` |
| **Claude Code** | MCP (`stdio`) | Inline / Browser Board | `node packages/cli/dist/cli.js install --target claude-code` |
| **Claude Desktop** | Desktop extension (`.mcpb`) | Inline Chat Cards | [Install extension](#claude-desktop-extension) |
| **Cursor** | MCP (`stdio`) | Browser Board + Text | `node packages/cli/dist/cli.js install --target cursor` |
| **Windsurf** | MCP (`stdio`) | Browser Board + Text | `node packages/cli/dist/cli.js install --target windsurf` |
| **VS Code / Copilot** | MCP (`stdio`) | Browser Board + macOS HUD | `node packages/cli/dist/cli.js install --target vscode` |
| **Cline / Roo Code** | MCP (`stdio`) | Browser Board + Text | `node packages/cli/dist/cli.js install --target cline` |
| **OpenCode** | Local MCP (`opencode.json`) | Browser Board + Text | `node packages/cli/dist/cli.js install --target opencode` |
| **Codex (CLI or desktop Codex mode)** | Local plugin (`stdio`) | Chat cards on MCP Apps-capable surfaces | [Local plugin install](#codex-local-plugin) |
| **ChatGPT Work** | Desktop plugin or private MCP plugin | Original interactive board in chat | [Local projects](#chatgpt-work-local-projects) · [Remote conversations](#chatgpt-work-private-plugin) |
| **macOS Floating HUD** | Local Sidecar (`127.0.0.1:4317`) | Native SwiftUI Window | `npm run hud:open` |

---

## Install a desktop plugin

### Claude Desktop extension

1. Download `CodeSight-Claude-Desktop.mcpb` from a [GitHub release](https://github.com/Rex16200513/codesight/releases) that includes it. To build a copy from this checkout, run `npm run mcpb:pack` after `npm ci` and use `dist/CodeSight-Claude-Desktop.mcpb`.
2. In Claude Desktop, go to **Settings → Desktop app → Extensions → Advanced settings → Install Extension** and select the `.mcpb` file.
3. In a new chat, ask CodeSight to show the architecture of a project on your computer. Supply the project's absolute path, then select a file in the architecture card to open its details.

### ChatGPT Work local projects

1. Download [CodeSight-OpenAI-Desktop.zip](https://github.com/Rex16200513/codesight/releases/latest/download/CodeSight-OpenAI-Desktop.zip) (v1.0.7 or later). With Node.js and the Codex CLI installed, extract the ZIP, run `codex plugin marketplace add .` from the extracted folder, then run `codex plugin add codesight@codesight-local`. You can also install the plugin from **Plugins → CodeSight Local** in the desktop app after registering the marketplace.
2. In a Work conversation with access to your local project, select `@CodeSight` and ask “Show me how this project is organized.” Click a file in the inline board to inspect its role and dependencies.
3. For a UI component, click **Generate with current AI** in the file details, or ask CodeSight to generate a wireframe for its repo-relative path. The conversation model uses the component source and adds the wireframe to the existing board.

To upgrade, replace the previously registered extract with the new one at the same path and rerun `codex plugin add codesight@codesight-local`. Check the installed version with `codex plugin list --marketplace codesight-local --json`.

The bundled engine analyzes the project locally. This flow needs no tunnel or API key. The released ZIP and the in-chat wireframe update have been tested. Automatic activation in a new Work conversation still needs end-to-end verification.

### Codex local plugin

1. Download `CodeSight-OpenAI-Desktop.zip` from a [GitHub release](https://github.com/Rex16200513/codesight/releases) that includes it and extract it. To build it locally, run `npm run openai:pack` after `npm ci`.
2. With the Codex CLI and Node.js available, run the following from the extracted `CodeSight-OpenAI-Desktop` folder, and keep that folder in place.

   ```bash
   codex plugin marketplace add .
   ```

3. Run `codex plugin add codesight@codesight-local`, or restart the desktop app and install it from **Codex → Plugins → CodeSight Local**. To verify installation, run `codex plugin list --marketplace codesight-local --json`.
4. Open a **local Codex conversation** for your project, select `@CodeSight`, and ask **“Show me how my current local project is organized.”** Provide an absolute project path if the conversation has no selected workspace. For a project opened in ChatGPT Work, follow the [local Work setup](#chatgpt-work-local-projects).

On MCP Apps-compatible surfaces, the result opens as an expanded card. Asking where a feature is implemented or who calls a function also returns the card, focused on a matching file. Click a file for its role and dependencies, then press Esc to return to the board.

The desktop host starts the bundled server over `stdio`, so default local analysis needs no server URL, tunnel, or API key. The package and MCP card responses are tested locally. Rendering in the ChatGPT desktop client still needs verification.

---

## Quick Start

### 1. Clone & Build

Use Git and Node.js 24 for this walkthrough.

```bash
git clone https://github.com/Rex16200513/codesight.git
cd codesight
npm ci && npm run build
```

### 2. Install Into Your AI Agent

```bash
# Install for a specific agent (add --global for user-wide config, --dry-run to preview)
node packages/cli/dist/cli.js install --target deepseek-harness  # or: dsh plugin add ./packages/dsh-plugin
node packages/cli/dist/cli.js install --target cursor
node packages/cli/dist/cli.js install --target claude-code
node packages/cli/dist/cli.js install --target antigravity
node packages/cli/dist/cli.js install --target windsurf

# Or preview / configure all 11 supported agents at once
node packages/cli/dist/cli.js install --target all --dry-run
```

In MCP Apps-compatible hosts or DeepSeek Harness, ask CodeSight to map a project. Select a file in the card to open a dialog with its role, preview, and dependencies. Select a linked file to explore it and press Escape to return to the board. Hosts with basic MCP tool support can use CodeSight's text results.

### Codex MCP setup from source

From the built CodeSight directory, register the local process using the Codex CLI.

```bash
codex mcp add codesight -- "$(command -v node)" "$PWD/packages/mcp-server/dist/index.js"
codex mcp get codesight
```

In the desktop app, you can also use **Settings → MCP servers → Add server → STDIO**. Use the absolute path printed by `command -v node` as the command and the absolute path to `packages/mcp-server/dist/index.js` as the argument. Then restart the desktop MCP host and check `/mcp` in a local conversation.

### ChatGPT Work private plugin

Use the private plugin when a remote Work conversation needs access to a local project.

1. Download and extract `CodeSight-OpenAI-Desktop.zip` from [GitHub Releases](https://github.com/Rex16200513/codesight/releases). Use the bundled server from v1.0.6 or later.
2. Configure an [OpenAI Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels#set-up-tunnel-client) for your ChatGPT workspace. In `tunnel-client init`, use the stdio sample and supply this command as `--mcp-command`, with paths for your computer:

   ```text
   "/path/to/node" "/path/to/CodeSight-OpenAI-Desktop/plugins/codesight/server/index.js" --workspace "/path/to/project"
   ```

   Tunnel setup requires Platform permissions, a runtime API key and a ChatGPT workspace that allows custom MCP servers. Keep `tunnel-client run` running during use. CodeSight analyzes the configured project on your computer and sends tool results to ChatGPT through the tunnel.
3. Open **ChatGPT → Plugins → Add custom MCP server → Tunnel**, select your tunnel, then create and install the private plugin as **CodeSight**.
4. In a new Work conversation, select the private `@CodeSight` plugin and ask for the configured project's code structure. Click a file in the inline card to inspect it.

The architecture and diagnosis cards have passed local MCP tests. Rendering in the ChatGPT client still needs end-to-end verification.

### 3. Open the Interactive Visual Board in Your Browser

```bash
# Generate and open a standalone interactive board for any local repo
node packages/cli/dist/cli.js map --open

# Or run the local Sidecar for live updates + persistent in-card settings (http://127.0.0.1:4317)
npm run dev:sidecar
```

### 4. Optional: Launch the Native macOS Floating HUD (For VS Code / IDE Users)

```bash
npm run hud:open
```

---

## MCP Tools & CLI Reference

| MCP Tool | CLI Equivalent | What It Does |
| --- | --- | --- |
| `codesight_map` | `npm run cs -- map [dir] [--open]` | Incremental AST + dependency map & interactive architecture board |
| `codesight_ask` | `npm run cs -- ask "<query>" [dir]` | Hybrid BM25 + bilingual vector + 1-hop dependency graph RRF search |
| `codesight_trace` | `npm run cs -- trace <symbol> [dir]` | Cross-file AST caller & callee trace for any function, class, or component |
| `codesight_diagnose` | `npm run cs -- diagnose --error "..." \| --git` | Blast radius, safe zone count, silent regression guard, and fix directions |
| `codesight_settings` | `npm run cs -- config [show\|set\|reset]` | Read/write unified preferences in `~/.codesight/config.json` |

### Unified Configuration (`~/.codesight/config.json`)

```bash
npm run cs -- config set language en
npm run cs -- config set dashedLines hover
npm run cs -- config set collapsedByDefault true
npm run cs -- config set silentRegressionGuard true
```

---

## Architecture

```mermaid
flowchart LR
  Repo["Local Repository (TS / JS / Python)"] --> Core["@codesight/core\nAST + Python Parser · Call Graph · RRF · Guard"]
  Config["~/.codesight/config.json"] --> Core
  Core --> MCP["@codesight/mcp-server\nStdio & Streamable HTTP /mcp + MCP App Cards"]
  Core --> DSH["@codesight/dsh-plugin\nNative DeepSeek Harness Cordis + UI Slot"]
  Core --> Sidecar["@codesight/sidecar\nHTTP / SSE Bridge & Browser Board :4317"]
  Core --> CLI["@codesight/cli\n11-Agent Installer & CLI"]
  MCP --> Agents["AI Agents\nAntigravity · Claude · Cursor · Windsurf · VS Code · Cline · OpenCode · Codex · ChatGPT"]
  DSH --> DSHApp["DeepSeek Harness (dsh)\nNative In-Process Tools & Web UI Cards"]
  Sidecar --> HUD["Native macOS HUD\nSwiftUI Always-on-Top Floating Panel"]
```

```text
assets/            Brand identity (logo.svg, codesight-logo.png, ecosystem banner, demo GIF, screenshots)
packages/
  core/            TS Compiler AST & Python parser, dependency/call graph, hybrid RRF, config store
  mcp-server/      Stdio + Streamable HTTP (/mcp) server & Apple-minimalist MCP App cards
  dsh-plugin/      Native DeepSeek Harness (dsh) Cordis bundle + Web UI toolview slot + MCP overlay
  cli/             Universal 11-agent installer & CLI (map, ask, trace, diagnose, config, install)
  sidecar/         Local HTTP/SSE engine bridge & browser visual board (port 4317)
  ui/              Shared React HUD components
apps/
  macos-hud/       Native Swift 6 + SwiftUI/AppKit floating HUD (arm64 macOS)
plugins/
  codesight/       Antigravity & Claude Code native plugin bundle (SKILL.md + AGENTS.md)
```

---

## Privacy & Local-First Design

- **Zero cloud lock-in**: Indexing, AST parsing, dependency graphs, hybrid search, and silent regression detection run **100% locally** with zero API keys required.
- **Optional BYOK**: Only if you explicitly enable BYOK in Settings (OpenAI, DeepSeek, Gemini via OpenRouter, or local Ollama) are pruned code slices sent to your configured endpoint.
- **Pluggable External Graph-RAG**: Supports attaching external stdio MCP graph servers via `--mcp-cmd` / `CODESIGHT_MCP_GRAPH_CMD`.

## License

[MIT](./LICENSE) © 2026 CodeSight Contributors
