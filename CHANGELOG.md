# Changelog

All notable changes to **CodeSight** are documented in this file.

## [1.0.7](https://github.com/Rex16200513/codesight/releases/tag/v1.0.7) - 2026-12-04

- Added a local ChatGPT Work entry point to the OpenAI desktop plugin. The bundled engine produces the original interactive architecture card for local projects.
- The current conversation can read a selected UI component and add a source-based wireframe to the existing card while keeping its architecture zones intact.
- Added tests that run against the extracted desktop package, covering the local Work renderer, Codex MCP output, and workspace-bound MCP access.

## [1.0.4] - 2026-11-25

### Added
- **Native DeepSeek Harness (`dsh`) Cordis Plugin (`@codesight/dsh-plugin`)**: Official Cordis bundle (`dsh.bundle` + `cordis.patch.yml` + `dsh.client` Web UI `tool.call.toolview` keyed card slots + `ui/message` & `tools/call` direct session bridge), plus zero-install `--patch` MCP overlay (`codesight.mcp.cordis.yml`).
- **Expanded Universal Agent Installer (11 Mainstream AI Agents)**: Added first-class `codesight install` targets for **DeepSeek Harness (`deepseek-harness` / `dsh`)**, **Windsurf**, **Cline / Roo Code**, and **OpenCode**, alongside Antigravity, Claude Code, Claude Desktop, Cursor, VS Code / Copilot, Codex CLI, and ChatGPT Apps.
- **Refreshed v1.0.3+ Visual Assets**: Updated `assets/codesight-demo.gif` (1.40 MB) and 2x Retina screenshots to showcase typed UI wireframes, non-UI AST relation graphs, split tips, and live bilingual switching.

## [1.0.3] - 2026-11-24

### Added
- **GitHub CI & Automated Release Pipelines**: Added `.github/workflows/ci.yml` (Node 22 full build/typecheck/tests, Node 18 & 20 compiled runtime smoke checks, and native macOS-15 Swift HUD build verification), `.github/workflows/release.yml` (auto-packages `CodeSight-macOS-arm64.zip` + `SHA256SUMS.txt` and publishes GitHub Releases on `v*` tags), issue/PR templates, and Dependabot.
- **Standard MCP Apps Bidirectional Bridge**: Interactive cards now support standard JSON-RPC `tools/call` & `ui/message` callbacks to MCP Apps hosts alongside in-card BYOK API key configuration and 1-click UI prototype refresh.
- **Closed-Loop Post-Edit Verification Prompts**: Every action, split-refactor, and surgical-fix prompt now instructs the AI agent to re-run `codesight_map` / `codesight_diagnose(useGit: true)` after editing so users automatically verify zero regressions and see the refreshed visual map.

### Refactored & Fixed
- **Safe Split of MCP Server (`server.ts`: 623 → 128 lines)**: Extracted `protocol.ts`, `toolHandlers.ts`, and `transports.ts` while re-exporting all existing public symbols cleanly.
- **Zero Scroll-Jump & Instant Reliable Copy**: Fixed hidden-textarea `focus()` causing scroll-to-top jumps in embedded chat iframes (`preventScroll: true`), and preserved synchronous browser user-gesture activation so clipboard copies succeed immediately on click.

## [1.0.2] - 2026-11-24

### Added
- **On-Demand LLM UI Prototype Generator & Refresh Button**: Added an `AI 原型` / `AI UI` button in the visual board header, a per-component `LLM 刷新原型` / `Refresh UI with LLM` button inside every UI modal, a `sparkles` refresh action in the native macOS HUD (header, Map tab, and BYOK Settings), `forceRefresh` support on `resolveProjectArchitecture()` / `codesight_map`, and a `POST /api/refresh-prototypes` Sidecar API endpoint. In local Sidecar mode it refreshes UI wireframes in-place via BYOK LLM; inside AI Agent chat iframes it copies/dispatches a ready-to-send Host-Agent prompt with zero extra API key.
- **Typed Mini-Figma Wireframe DSL & Non-UI Relation Mini-Graphs**: UI components render typed vector wireframe blocks (`header`, `tabs`, `toggle`, `slider`, `chips`, `list`, `search`, `highlight`, `actions`), while non-UI backend/core/schema modules render real local AST dependency mini-graphs.
- **0-Token Code Health & Refactor Tips + Footer Legend**: Flags oversized/high-impact files with subtle amber indicators, a footer legend (`● 建议拆分` / `● Large`), and a 1-click safe split prompt inside the detail sheet.
- **Reliable 3-Tier Clipboard Copy**: Works seamlessly across sandboxed chat iframes, `file://`, and local HTTP with an automatic selectable prompt box fallback.

### Refactored & Fixed
- **Clean Modular Split**: Split `packages/mcp-server/src/uiCards.ts` (2,144 → 202 lines) into `uiStyles.ts`, `uiSheetStyles.ts`, `uiSvgClient.ts`, `uiBoardClient.ts`, `uiSheetsClient.ts`, and `uiCards.ts`. Split `apps/macos-hud/Sources/HUDViews.swift` (1,174 lines) into `HUDChromeViews.swift`, `HUDSettingsView.swift`, `HUDMapTabView.swift`, and `HUDAskAndDiagnoseViews.swift`.
- **Indexer Self-Match Fix**: Tightened DOM UI detection in `packages/core/src/repoIndexer.ts` so code analyzers/indexers containing DOM regex patterns are classified accurately as `代码分析核心` instead of `界面组件`.

## [1.0.1] - 2026-11-24

### Added
- **Launch Media & Visual Documentation**: Added 1080p 60fps Apple-keynote promo video (`assets/codesight-promo.mp4`), inline README autoplay demo GIF (`assets/codesight-demo.gif`), and 6 Retina UI screenshots (`assets/screenshots/`) covering architecture board, prototype modal, error diagnosis, settings drawer, and 44px collapsed bar.
- **Professional Bilingual README**: Upgraded `README.md` and `README.zh-CN.md` with comparison matrix, visual tour gallery, ecosystem compatibility table, and Mermaid architecture diagram.
- **Icon Polish**: Alpha-masked edge-to-edge 1024×1024 macOS squircle `assets/codesight-logo.png` and rebuilt native `AppIcon.icns`.

## [1.0.0] - 2026-11-24

### Added
- **Brand Identity & Packaging**: New optical code-bracket CodeSight logo (`assets/logo.svg`, `assets/codesight-logo.png`, `assets/codesight-social.png`), native macOS `.icns` app icon, MIT `LICENSE`, bilingual documentation (`README.md` & `README.zh-CN.md`), and GitHub release packaging.
- **Apple / OpenAI Minimalist Visual Cards**: Vertical Frontend / Backend / Core board with directional dashed dependency lines, single-line module rows, interactive prototype wireframes, error-only fix choices, one-click card collapse (`44px` pill bar), and 100% live English / Chinese switching.
- **Unified Settings System (`~/.codesight/config.json`)**: Shared seamlessly across AI Agent plugins (`codesight_settings` MCP tool + in-card `⚙` drawer), CLI (`codesight config`), local browser board (`http://127.0.0.1:4317`), and the native macOS SwiftUI Floating HUD (`⌘,`).
- **Python + TypeScript/JavaScript GraphRAG**: Real TypeScript Compiler AST parser + Python relative/dotted import & call extractor, hybrid Okapi BM25 + bilingual vector + 1-hop graph RRF, and 0-token Silent Regression Guard (`as any`, empty `catch`, removed guards).
- **Universal Agent Distribution**: Dual-transport MCP + MCP Apps server (`stdio` + Streamable HTTP `/mcp`) with compiled Node 18+ JS entrypoints and one-command installer for Antigravity, Claude Code, Claude Desktop, Cursor, VS Code, Codex, and ChatGPT Apps.

## [0.9.1] - 2026-11-24
- Full English localization across groups, roles, summaries, and error diagnoses; added collapsible card header and `collapsedByDefault` setting.

## [0.9.0] - 2026-11-24
- Redesigned visual board to Apple / OpenAI minimalist style, introduced unified `~/.codesight/config.json` settings across Agent MCP, Sidecar, CLI, and macOS HUD, added Python support and browser preview.

## [0.8.3] - 2026-11-24
- Added directional dashed 1-hop SVG curves, separated info vs clickable controls in modals, and completed repository-wide `CodeSight` naming unification.

## [0.1.0 – 0.8.2] - 2026-11-23 to 2026-11-24
- Initial GraphRAG core, AST symbol call graph, pluggable external MCP Graph-RAG adapter, dual-transport MCP Apps server, project-adaptive architecture planner, and native SwiftUI macOS HUD.
