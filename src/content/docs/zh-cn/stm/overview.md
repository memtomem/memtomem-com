---
title: STM 概览
description: memtomem-stm 是一个 MCP 代理，可以压缩工具响应，并自动附上相关记忆。
---

[STM 交互演示](/zh-cn/stm/)

<a id="what-is-memtomem-stm"></a>
## 什么是 memtomem-stm？

memtomem-stm 是连接 AI 智能体与 MCP 服务器的**短期记忆（STM）代理**。它可以**压缩响应**、**自动附上相关记忆**，还可以**筛选工具列表**。这些功能只对经过代理的调用生效，无需修改智能体的代码。能节省多少 token 取决于响应格式、配置的上限和具体任务。

<a id="use-it-when"></a>
## 适用场景

- **工具响应经常超出上下文窗口** — 对于文件系统、GitHub 等 MCP 服务器返回的内容，STM 会根据内容类型限制转发的字符数或 token 数。
- **希望智能体直接看到相关记忆** — 单独使用 LTM 时，智能体需要调用搜索工具。通过 STM 调用时，代理会在符合条件的响应中附上相关记忆，智能体无需另行搜索。
- **希望筛选智能体看到的工具列表** — STM 会在公开工具时，从列表中去除无响应的服务器、泄露凭据的描述和重名的工具。
- **想先试用代理，不想被绑定** — STM 会导入你现有的 MCP 服务器并进行代理，这一过程可以撤销。`mms eject` 会把导入的服务器恢复到原宿主配置，回到使用 STM 之前的状态。

<a id="start-in-3-steps"></a>
## 三步开始

```bash
uv tool install memtomem-stm                             # 1. install
mms init --demo --client auto                            # 2. create a runnable demo + register a detected client
mms doctor                                               # 3. diagnose the complete setup
```

`mms init --demo` 会创建结果确定的演示上游。`--client auto` 会注册检测到的受支持宿主；之后可以用 `mms register --client claude`、`--client codex` 或 `--client auto` 更改注册。完整流程（经代理的调用、指标、清理和恢复）见[把 STM 接入 MCP 服务器](/zh-cn/stm/first-proxy/)。

<a id="core-capabilities"></a>
## 核心功能

- **自动附上相关记忆** — STM 从符合条件的调用中提取查询。搜索 LTM 之前，它会检查工具名称模式、速率限制和查询冷却时间，并在注入之前过滤检索到的记忆。可以按上游服务器开关记忆提示（`mms surfacing <server> on|off`），单独排除某个服务器的响应。见[自动附上相关记忆](/zh-cn/stm/surfacing/)。
- **响应压缩** — 提供 10 种策略，根据内容类型（JSON、Markdown、API 文档、自由文本等）自动选择，并按查询相关性排序，提供更安全的 JSON 输出层级。见[压缩策略](/zh-cn/stm/compression/)。
- **工具列表筛选** — STM 不会原样转发上游的所有工具，而是在公开时筛选工具列表。来自无响应服务器的工具、泄露凭据的描述，以及重复或过长的名称都不会提供给智能体。名称不符合 MCP 工具名语法（`[A-Za-z0-9._-]`，1–128 个字符）的工具完全不会被代理。可以用 `exposure.profile`（默认 `strict` / `review` / `explore`）调整策略；`stm_admin(action="proxy_health")` 会报告 "N discovered / M advertised"。
- **可撤销的导入** — 导入的上游服务器会记录其来源，因此 `mms list` 可以在 ORIGIN 列中区分直接注册的服务器和导入的服务器（`*` 表示宿主中的原条目已清理）。`mms eject` 会先验证恢复结果，再删除 STM 条目。

<a id="how-it-works"></a>
## 工作原理

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 430" role="img" aria-labelledby="stm-flow-title stm-flow-desc">
<title id="stm-flow-title">工具调用如何经过 memtomem-stm</title>
<desc id="stm-flow-desc">AI 智能体把工具调用发送给 memtomem-stm 代理，代理将其转发给上游 MCP 服务器。文本响应通常经过三个阶段返回：CLEAN、COMPRESS 和 SURFACE；列表之后所述的响应会跳过 COMPRESS 和 SURFACE。SURFACE 搜索 memtomem（LTM），并加入通过相关性检查的记忆（如果有）。智能体收到附有这些记忆的响应。</desc>
<defs><marker id="stm-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="90" y="16" width="300" height="56" rx="8"/>
<text class="fd-title" x="240" y="40" text-anchor="middle">AI 智能体</text>
<text class="fd-note" x="240" y="60" text-anchor="middle">Claude Code · Codex CLI · 任意 MCP 客户端</text>
<path class="fd-arrow" d="M 135 72 V 120" marker-end="url(#stm-flow-head)"/>
<text class="fd-label" x="145" y="100">工具调用</text>
<path class="fd-arrow" d="M 345 160 V 74" marker-end="url(#stm-flow-head)"/>
<text class="fd-label" x="335" y="94" text-anchor="end">响应</text>
<text class="fd-label" x="335" y="110" text-anchor="end">+ 相关记忆（如有）</text>
<rect class="fd-proxy" x="20" y="122" width="440" height="188" rx="10"/>
<text class="fd-title" x="36" y="148">memtomem-stm</text>
<text class="fd-note" x="36" y="167">可选代理</text>
<text class="fd-label" x="36" y="232">转发调用</text>
<rect class="fd-stage" x="250" y="160" width="170" height="32" rx="6"/>
<text class="fd-stage-text" x="335" y="181" text-anchor="middle">SURFACE</text>
<rect class="fd-stage" x="250" y="208" width="170" height="32" rx="6"/>
<text class="fd-stage-text" x="335" y="229" text-anchor="middle">COMPRESS</text>
<rect class="fd-stage" x="250" y="256" width="170" height="32" rx="6"/>
<text class="fd-stage-text" x="335" y="277" text-anchor="middle">CLEAN</text>
<path class="fd-arrow" d="M 335 256 V 242" marker-end="url(#stm-flow-head)"/>
<path class="fd-arrow" d="M 335 208 V 194" marker-end="url(#stm-flow-head)"/>
<path class="fd-arrow" d="M 135 310 V 348" marker-end="url(#stm-flow-head)"/>
<path class="fd-arrow" d="M 200 350 V 272 H 248" marker-end="url(#stm-flow-head)"/>
<text class="fd-label" x="208" y="334">响应</text>
<path class="fd-arrow" d="M 440 350 V 176 H 422" marker-start="url(#stm-flow-head)" marker-end="url(#stm-flow-head)"/>
<rect class="fd-box" x="20" y="350" width="210" height="64" rx="8"/>
<text class="fd-title" x="125" y="376" text-anchor="middle">上游 MCP 服务器</text>
<text class="fd-note" x="125" y="396" text-anchor="middle">filesystem、GitHub 等</text>
<rect class="fd-mem" x="270" y="350" width="190" height="64" rx="8"/>
<text class="fd-title" x="365" y="376" text-anchor="middle">memtomem (LTM)</text>
<text class="fd-note" x="365" y="396" text-anchor="middle">通过 MCP 搜索</text>
</svg>
<figcaption>文本响应的常见路径。如下文所述，部分响应会跳过 COMPRESS 和 SURFACE。</figcaption>
</figure>

每次 MCP 工具调用都会经过 STM 的以下流程：

1. **CLEAN** — 清理上游响应（去除干扰内容、统一格式）
2. **COMPRESS** — 缩减响应（从 10 种策略中自动选择）
3. **SURFACE** — 从 LTM 取得相关记忆并注入（相关性门控和结果过滤）

成功的响应如果包含多个文本块，且有块带有 `_meta` 或各块的 `annotations` 不同，则会逐块清理并截短到预算之内，不经过 COMPRESS 或 SURFACE。在实验性的结构化传递方式下，带有上游 `structuredContent` 或非文本内容的成功响应也是如此，见[压缩策略](/zh-cn/stm/compression/)。

随附的 `mms` 运行时不会把记忆写回 LTM。它实际运行的响应流程是 **CLEAN → COMPRESS → SURFACE**，记忆提示通过 MCP 从 LTM 读取。

<a id="relationship-to-ltm"></a>
## 与 LTM 的关系

STM 和 LTM 是**相互独立的软件包**，彼此没有 Python 依赖。两者只通过 MCP 通信，可以分别部署和升级。

| | LTM (memtomem) | STM (memtomem-stm) |
|---|---|---|
| **作用** | 持久存储与搜索 | 实时代理与压缩 |
| **是否必需** | 是（核心） | 可选 |
| **通信方式** | 直接的 MCP 服务器 | MCP 代理 → 查询 LTM |

<a id="package-info"></a>
## 软件包信息

| | |
|---|---|
| **PyPI** | [`memtomem-stm`](https://pypi.org/project/memtomem-stm/) |
| **最新版本** | `0.8.6` |
| **CLI** | `mms` |
| **许可证** | Apache 2.0 |
| **GitHub** | [memtomem/memtomem-stm](https://github.com/memtomem/memtomem-stm) |

<a id="limits-and-retry-safety"></a>
## 限制与重试安全

默认的 `proxy.max_upstream_bytes` 限制为 40 MiB（41,943,040 字节），按解码后的紧凑 JSON 计算，包括元数据、非文本块和错误内容。它并不保证线路传输字节数或内存峰值。

超时或断开连接的调用可能已在上游执行。要重试结果不明的失败，需要有允许安全重放的策略，并且仍有重试次数和时限预算；没有注解的工具不会自动视为安全。重启会话不会撤销副作用。关闭监视程序和父进程存活检查的设置见[配置参考](/zh-cn/stm/configuration/)。

<a id="next-steps"></a>
## 下一步

- [把 STM 接入 MCP 服务器](/zh-cn/stm/first-proxy/) — 演示、真实的代理调用、指标和恢复
- [自动附上相关记忆](/zh-cn/stm/surfacing/) — 上下文提取、相关性门控、结果过滤和基于反馈的自动调优
- [压缩策略](/zh-cn/stm/compression/) — 10 种策略和自动选择逻辑
- [MCP 工具](/zh-cn/stm/mcp-tools/) — STM 的管理和可观测性工具
- [CLI 参考](/zh-cn/stm/cli/) — `mms` 命令参考
- [使用场景 · 只读取长工具响应中需要的章节](/zh-cn/use-cases/large-tool-output/)
