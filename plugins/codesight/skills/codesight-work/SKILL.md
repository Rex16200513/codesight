---
name: codesight-work
description: Show the original interactive CodeSight architecture card in ChatGPT Work when the user asks to map or understand a local project's structure or dependencies.
---

# Show the CodeSight graph in chat

Use `codesight_map` when it is available. In a local Work conversation without that MCP tool, run the renderer bundled with this installed plugin:

```text
node "<this skill's directory>/scripts/render-board.mjs" "<local project directory>" "<absolute writable output path>/codesight-architecture.html"
```

Use the local project selected in the conversation or the directory the user asked to inspect. The output must be in a writable location visible to the conversation. Prefer its visualization directory or a task-owned directory under the local workspace.

Include the script's `visualize{...}` output as a content reference on its own line in the reply. This displays the original interactive board inside the chat. Keep the accompanying text brief.

For an explicit component-wireframe request, inspect the relevant project UI source and describe the component with same-repo file keys and typed blocks (`header`, `tabs`, `toggle`, `slider`, `chips`, `list`, `search`, `highlight`, `actions`). Write the blueprint as `{"prototypes":{"path/to/component.tsx":{"kind":"ui-card","visualSummary":"Component role","blocks":[{"type":"header","label":"Title"}]}}}` and pass its path as the third renderer argument. The same renderer shows the updated original board.
