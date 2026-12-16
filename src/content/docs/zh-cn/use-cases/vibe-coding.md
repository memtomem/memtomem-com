---
title: 继续编码，无需重新解释先前的决定
description: "面向编码智能体用户的合成项目演练：保存一项决定，重新打开会话，再把理由和来源检索出来。"
---

**适合：**使用编码智能体或进行 vibe coding 的用户。**形式：**提示词和一个小型示例项目，不是 Python Notebook。

<a id="first-handoff"></a>

<a id="hand-off-from-claude-code-to-codex"></a>
## 从 Claude Code 交接到 Codex

假设你把结账重试次数限制为两次。两项测试已通过，但还需要验证第三次重试会被阻止。你可以[试用浏览器中的模拟演示](/zh-cn/ltm/#handoff)，也可以用自己的工作按以下步骤操作。

请先[连接两个插件](/zh-cn/guides/connect-ai-client/)并[完成项目设置](/zh-cn/ltm/project-workflows/#before-you-start)。使用同一个 Git 工作树，并确认两个客户端的 `mem_status` 报告的是同一个数据库。

1. **保存** · 在 Claude Code 中完成修改并运行测试后，执行 `/memtomem:handoff save to codex-cli`。请保留结果中完整的 `handoff_id`。
2. **简报** · 打开新的 Codex CLI 会话，执行 `$memtomem-brief`。查看最近的决定，并找到对应的交接 ID。
3. **恢复** · 把 `$memtomem-handoff resume <handoff-id>` 中的 `<handoff-id>` 换成已保存的 UUID。将提交、已改动的文件、测试结果和下一项任务与当前检出的代码对照。如有不一致，请在编辑之前先解决。
4. **沉淀** · 补上缺少的测试，验证结果并提交。执行 `$memtomem-harvest`，检查保存了哪些决定和理由。

在另一个会话中执行 `$memtomem-brief retry`，就能找到当时的理由，例如第三次重试为什么会超出五秒的超时限制。[按智能体复制命令](/zh-cn/ltm/project-workflows/#agent-commands)

下面的独立示例可以在不安装插件的情况下练习保存和检索。

<a id="the-problem"></a>
## 问题

昨天你确定了重试策略。今天打开新的对话，又需要知道当时的理由。长期有效的规则仍应写在 `AGENTS.md` 或 `CLAUDE.md` 中；memtomem 提供的是一种显式保存并检索过往决定及其依据的方式。

这是**合成演示**，不是客户评价，也不是经过测量的效率结论。

<a id="the-working-example"></a>
## 示例项目

示例在分阶段发布期间保留了旧的身份验证回调。它的 ADR（架构决策记录）写明了兼容性方面的理由、回滚开关和重试设置。

1. 完成[快速上手](/zh-cn/guides/quickstart/)和[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)。
2. 显式保存示例中的重试决定和理由。
3. 打开新会话，让智能体搜索记忆。
4. 检查返回的决定、理由和原始来源路径。

完整的保存、重新打开和召回步骤见[跨会话记忆](/zh-cn/ltm/memory-persistence/)。该页分别提供了可直接复制的 Claude Code 和 Codex 操作说明，其他客户端可以直接请求 `mem_add` 和 `mem_search`。

<a id="try-the-sample"></a>
## 试用示例

[打开示例项目和韩文说明](https://github.com/memtomem/memtomem/tree/v0.7.17/examples/onboarding/retry-policy)

相互隔离的 `demo.py` 会依次验证空存储、已保存的决定、带来源的 ADR 检索以及清理。它不使用 API 密钥或嵌入模型，不注册客户端，也不会改动你平时使用的记忆存储。首次安装软件包仍需要联网。

四个成功标记如下：

```text
PASS empty-store
PASS decision-round-trip
PASS adr-source
PASS fixture-preserved-and-state-cleaned
```

这些标记证明 CLI 能够持久保存，**并不**证明 AI 客户端在新会话中调用了记忆工具。请另行检查这一点。

<a id="a-practical-follow-up-consult-the-adr-before-changing-code"></a>
## 实用的后续步骤：修改代码前先查阅 ADR

在示例目录中运行：

```bash
mm index docs/auth-callback-adr.md
mm search "legacy callback" --format context
```

然后让编码智能体执行：

> 先不要编辑代码。在 memtomem 中搜索 "legacy callback"。
> 列出兼容性方面的理由、回滚开关和来源路径。
> 核对这些依据之后，再提出修改方案。

结果应当给出 `/api/auth/legacy-callback`、旧版客户端兼容性和 `AUTH_CALLBACK_V2_ENABLED`。示例还附带一个只用标准库的小测试，通过该测试并不代表真实服务没有问题。

<a id="what-counts-as-success"></a>
## 怎样才算成功？

- 新会话确实使用了记忆工具。
- 结果包含已保存的理由和来源，而不只是一个看似合理的回答。
- 显式建立索引后，能够检索到 ADR。
- 如果比较两个客户端，两者显示相同的存储和兼容的项目上下文。

本演示不涉及自动记录对话、跨机器同步，也没有测量编码错误是否减少。智能体的订阅与不使用 API 的 CLI 示例无关。某一步失败时，请查看[故障排查](/zh-cn/guides/troubleshooting/)。

**下一步：**[为已有内容建立索引](/zh-cn/ltm/index-and-import/)、[学习 LangGraph 路线](/zh-cn/use-cases/langgraph/)，或[让 Hermes Agent 召回决定](/zh-cn/use-cases/hermes-agent/)。
