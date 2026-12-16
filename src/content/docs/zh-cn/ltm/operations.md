---
title: 运维与 Web API
description: 就绪检查、API 校验、索引结果、升级和生产环境安全。
---

<a id="readiness-and-api-documentation"></a>
## 就绪检查与 API 文档

运行 `mm web` 并打开 `/api/docs`，即可使用本地 OpenAPI 界面。自动化程序应探测 `GET /api/readiness`：就绪时返回 `200`；必需的启动组件不可用时，返回 `503` 和 `startup_unavailable`。

搜索支持 `source_exact`、`chunk_type`、`created_from` 和 `created_before`。时间戳必须带时区，无效或前后颠倒的范围会返回 `422`。导出支持按命名空间过滤。初始索引会分别报告 `success`、`partial` 或 `failed`，而不是把所有结果都归为一个成功响应。

<a id="operational-checks"></a>
## 运维检查

```bash
mm status
mm status --json
mm warmup
mm web status
```

在 CI 中，请把 `mm status --json` 的顶层 `error` 字段视为失败；该命令会保持 JSON 输出稳定，遇到初始化错误时仍可能以零退出。`mm status` 还会报告所配置的远程嵌入、LLM 或重排序端点，让非本地的推理目标始终可见。

`mm upgrade` 管理 `uv tool` 安装。使用 pipx 时，请运行 `pipx upgrade memtomem`；作为项目依赖时，请更新锁文件并运行 `uv sync`；使用源代码检出时，请先用 Git 更新本地仓库中的源代码，再在根目录运行 `uv sync --dev`（其 `dev` 组会安装 `memtomem[all]`；工作区根目录没有定义附加组件，因此 `--extra all` 在那里会失败）。

Web UI 默认绑定到回环地址；当 `Origin`（没有 `Origin` 时为 `Referer`）与 UI 自身的来源（协议、主机和端口）不一致时，会以 `403` 拒绝浏览器跨源的 `/api/*` 请求（`GET` 和写入）。如果跨源的浏览器前端需要调用 `/api/*`，请传入 `--trusted-origin <hostname>`；既不发送 `Origin` 也不发送 `Referer` 的非浏览器 HTTP 客户端会通过这项检查。这类客户端的 `GET /api/search` 会得到应答，但不会记录（没有访问计数、搜索历史或 `query_run_id`），并且不使用结果缓存和查询扩展缓存，除非它在 `X-Memtomem-CSRF` 标头中发送 `GET /api/session` 返回的 `csrf` 值。从回环地址之外访问时，需要显式的远程 UI、受信任来源和受信任主机参数，并且应始终置于进行身份验证的反向代理之后。
