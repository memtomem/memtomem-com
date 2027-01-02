---
title: 为现有内容建立索引或导入记忆
description: 将笔记文件夹或 Claude、Codex、Gemini/Antigravity 的内置记忆纳入搜索范围，检查导入结果并了解如何撤销导入。
---

**预计用时**：10 分钟

**目标**：引入一个小型来源，搜索已知短语，并确认返回的来源路径。

请先完成[快速上手](/zh-cn/guides/quickstart/)。

<a id="choose-the-right-operation"></a>
## 选择合适的操作

| 来源 | 使用 | 结果 |
|---|---|---|
| 笔记、文档、代码、Obsidian 库、导出的 Notion 文件 | `mm index PATH` | 在原位置为选定的文件或目录建立索引 |
| Claude Code 自动记忆目录 | `mm ingest claude-memory` | 在 `claude-memory:<slug>` 下创建只读快照 |
| Codex 记忆目录 | `mm ingest codex-memory` | 在 `codex-memory:<slug>` 下创建只读快照 |
| Gemini 或 Antigravity 的 `GEMINI.md` | `mm ingest gemini-memory` | 在 `gemini-memory:<slug>` 下创建只读快照 |

这两种操作都不会删除或改写源文件，也不会启动后台监视。需要纳入变更时，请再次运行该操作。

<a id="path-a-index-a-notes-or-code-folder"></a>
## 方法 A：为笔记或代码文件夹建立索引

请从一个不含凭据或个人数据的小目录开始。在编辑器中创建 `memtomem-demo-notes/deployment.md`，内容如下：

```markdown
# Deployment decision

Use blue-green deployment. Run the smoke suite before traffic cutover.
```

建立索引并验证：

```bash
mm index ./memtomem-demo-notes
mm status
mm search "smoke suite traffic cutover"
```

结果包含该句子，且来源路径以 `memtomem-demo-notes/deployment.md` 结尾，即为成功。

修改一个句子，然后再次运行同一条索引命令。没有变化的分块会跳过，只更新有变化的分块。

```bash
mm index ./memtomem-demo-notes
mm search "smoke suite traffic cutover"
```

JSON、YAML、TOML，以及 Python、JavaScript、TypeScript、Go、Rust、Java、C、C++、C#、Kotlin、Swift、Ruby 和 shell 源代码都使用同样的 `mm index` 流程。默认扩展名见 [`indexing.supported_extensions`](/zh-cn/ltm/configuration/)。受支持格式和索引参数的完整列表见 [LTM CLI 参考](/zh-cn/ltm/cli/#mm-index-path)。

<a id="path-b-import-built-in-ai-memory"></a>
## 方法 B：导入 AI 内置记忆

如果存储是由安装脚本或 `mm setup` 创建的，创建时找到的 Claude Code 和 Codex 文件夹已建立索引。请先查看 `mm status` 中的 `User sources`。`mm ingest` 会另外添加这些文件的一份副本。

请务必先预览，并把每个示例路径换成你机器上实际存在的来源。

### Claude Code

```bash
mm ingest claude-memory --source ~/.claude/projects/PROJECT_SLUG/memory/ --dry-run
mm ingest claude-memory --source ~/.claude/projects/PROJECT_SLUG/memory/
mm search "KNOWN_PHRASE_FROM_CLAUDE_MEMORY" --namespace claude-memory:PROJECT_SLUG
```

来源也可以是 `~/.claude/projects/`，以便找出多个项目的记忆目录。

### Codex CLI

```bash
mm ingest codex-memory --source ~/.codex/memories/ --dry-run
mm ingest codex-memory --source ~/.codex/memories/
mm search "KNOWN_PHRASE_FROM_CODEX_MEMORY"
```

<a id="gemini-or-antigravity"></a>
### Gemini 或 Antigravity

```bash
mm ingest gemini-memory --source ~/.gemini/GEMINI.md --dry-run
mm ingest gemini-memory --source ~/.gemini/GEMINI.md
mm search "KNOWN_PHRASE_FROM_GEMINI_MEMORY"
```

`--dry-run` 必须只列出文件，而不改变分块数。实际执行的命令会把内容索引到该来源对应的命名空间下。再次运行时，会根据哈希跳过没有变化的内容。

<a id="verify-before-you-continue"></a>
## 继续之前先验证

对每个导入的来源：

1. 从来源中复制一个独特且不敏感的短语。
2. 搜索这个确切的短语。
3. 确认结果包含预期的命名空间和绝对来源路径。
4. 再次运行同样的导入，确认没有变化的文件会被跳过。

如果搜索结果为空，请运行：

```bash
mm status
mm search "EXACT_PHRASE_FROM_THE_FILE"
```

Minimal 预设使用关键词搜索，因此第一次验证时，查询应使用来源中实际出现的词语。之后可以用 English 或 Korean-optimized 预设重新运行 `mm init`，添加语义搜索。

<a id="safety-boundaries"></a>
## 安全边界

- 不要索引 API 密钥、令牌、密码、私钥、个人数据或原始对话存档。
- 即使用户的排除模式试图取反，内置的凭据排除规则仍然有效。
- `mm ingest` 是显式创建的只读快照。安装插件、连接 MCP 或启用 STM 都不会自动运行它。
- 以显式路径在原位置索引、且不在 `indexing.memory_dirs`、已注册的项目层和 Web UI 上传目录（`~/.memtomem/uploads`）任何一处之内的文件仍可搜索，但通过 MCP 按 ID 编辑和删除分块（`mem_edit`、`mem_delete`，或 `mem_do` 的 `edit`/`delete`）以及 Web UI 的分块路由，会拒绝改写或删除这些外部文件（`source_unmanaged`）。
- 执行导入之前，请先检查 `--dry-run` 输出中的路径和数量。
- 哪些可选提供商会把内容发送到其他服务，请查看[本地优先与隐私](/zh-cn/guides/privacy/)。

<a id="next"></a>
## 下一步

- [连接 AI 客户端](/zh-cn/guides/connect-ai-client/)
- [混合检索](/zh-cn/ltm/hybrid-search/)
- [多智能体协作](/zh-cn/ltm/multi-agent/)
- [故障排查](/zh-cn/guides/troubleshooting/)
