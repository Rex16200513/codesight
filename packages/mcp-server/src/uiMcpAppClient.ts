import { SERVER_INFO } from './protocol.ts';

/** Load a CodeSight board from the result of the tool that opened this view. */
export const UI_MCP_APP_CLIENT_JS = `
    const appStatusEl = document.getElementById('cs-app-status');
    const faultStripEl = document.getElementById('cs-fault-strip');

    function notifyMcpAppHost(method, params = {}) {
      window.parent.postMessage({ jsonrpc: '2.0', method, params }, '*');
    }

    function showToolBoard({ visualMap, preferences, focusedFile, openFile }) {
      Object.assign(DATA, visualMap);
      DATA.activeDiagnosis = visualMap.activeDiagnosis;
      Object.assign(CFG, preferences);
      nodeMap.clear();
      DATA.nodes.forEach(node => nodeMap.set(node.id, node));
      expandedGroups.clear();
      activeModalId = null;
      settingsOpen = false;
      if (backdropEl.open) closeSheet();
      hoveredId = DATA.activeDiagnosis?.targetNodeId || openFile || focusedFile || null;
      const focusedNode = nodeMap.get(hoveredId);
      if (focusedNode) expandedGroups.add(focusedNode.laneId);
      faultStripEl.style.display = DATA.activeDiagnosis ? '' : 'none';
      document.getElementById('cs-brand-repo').textContent = '· ' + DATA.repoName;
      document.title = 'CodeSight · ' + DATA.repoName;
      document.documentElement.lang = CFG.language === 'en' ? 'en' : 'zh-CN';
      appStatusEl.hidden = true;
      shellEl.hidden = false;
      renderBoard();
      setCollapsed(CFG.collapsedByDefault && !openFile);
      if (openFile) openFileSheet(openFile);
    }

    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.data?.jsonrpc !== '2.0') return;
      const { method, id, params } = event.data;
      if (method === 'ui/notifications/tool-result') {
        const board = params?._meta?.codesightBoard;
        if (board?.visualMap) {
          showToolBoard(board);
        } else {
          appStatusEl.textContent = params?.content?.find(item => item.type === 'text')?.text || 'CodeSight 没有返回依赖图。';
        }
      } else if (method === 'ui/notifications/tool-cancelled') {
        appStatusEl.textContent = 'CodeSight 分析已取消。';
      } else if (method === 'ui/resource-teardown' && id !== undefined) {
        window.parent.postMessage({ jsonrpc: '2.0', id, result: {} }, '*');
      }
    });

    async function connectCodeSightApp() {
      const reply = await callMcpAppHost('ui/initialize', {
        appInfo: ${JSON.stringify({ name: 'CodeSight', version: SERVER_INFO.version })},
        appCapabilities: {},
        protocolVersion: '2026-01-26',
      }, 8000);
      if (!reply?.result) {
        appStatusEl.textContent = 'CodeSight 未能连接对话宿主。';
        return;
      }
      notifyMcpAppHost('ui/notifications/initialized');
      if (typeof ResizeObserver !== 'undefined') {
        let lastHeight = 0;
        const observer = new ResizeObserver(() => {
          const height = Math.ceil(document.body.getBoundingClientRect().height);
          if (height !== lastHeight) {
            lastHeight = height;
            notifyMcpAppHost('ui/notifications/size-changed', { height });
          }
        });
        observer.observe(document.body);
      }
    }

    void connectCodeSightApp();
`;
