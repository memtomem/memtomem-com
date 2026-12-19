---
title: 在 Workbench 中分析
description: 在 Docker 中打开同一个本地存储，对比不同时段的结果，查看每次调用的详情。
---

<a id="start-the-authenticated-monitor"></a>
## 启动需要登录的监控界面

请先完成[快速上手](/zh-cn/developers/s1ops/)。在 macOS 或 Linux 上进入同一文件夹，启动 Docker，然后在装有 OpenSSL 的终端中运行下面的命令。监控界面需要对挂载目录有写权限。升级前，请备份已有存储，并停止旧版本的写入程序。

使用新版 Docker 和 BuildKit 从公开的 0.23.0 标签构建一次 Workbench 镜像。校验和用于确认源代码的提交。

```bash
docker build -t s1ops-community:0.23.0 "https://github.com/memtomem/s1ops.git?tag=v0.23.0&checksum=a715f653a8789ceba17c311963646a9dfd093506"
```

在快速入门所用的目录中启动监控界面。

```bash
(
  set -eu
  keys=$(mktemp -d)
  trap 'rm -f "$keys/key"; rmdir "$keys"' EXIT
  (umask 077 && openssl rand -hex 32 > "$keys/key")
  echo "Password file: $keys/key"
  docker run --rm --user "$(id -u):$(id -g)" \
    -p 127.0.0.1:8776:8765 \
    -v "$PWD/monitor:/data" -v "$keys/key:/run/key:ro" \
    s1ops-community:0.23.0 \
    s1 web --monitor --workspace /data --host 0.0.0.0 \
    --bridge-key-file /run/key
)
```

打开 `http://127.0.0.1:8776/?lang=en`，用 `s1ops` 登录。命令会显示密码文件的路径，请使用文件中的密码。请妥善保管该文件。按 Ctrl+C 会停止监控界面并清除临时密钥，数据库仍保留在磁盘上。

<a id="find-the-mistakes"></a>
## 找出错误

1. 选择 **Connect data → Python SDK**。存储中已经有示例数据。检查数据集，选择 **refunds**，再打开 **Analysis & logs**。
2. 总体准确率为 75%。将阈值设为 0.8，确认系统接受了 30 条预测，错误数为 0。点击 **60–<70%** 对应的柱子，查看这 10 次调用。打开一条跟踪记录，核对当时的判断。
3. 清除筛选条件，选择 **Last hour** 与前一小时比较。每当收到一批新数据时，**Follow live** 会刷新结果。翻页或选中图中的柱子后，调用列表会停止更新。
4. 如果运行过[应用示例](/zh-cn/developers/s1ops/examples/)，请切换到 **app** 并筛选失败的调用，再搜索 `TIMEOUT`。

<a id="reproduce-the-drilldown-in-python"></a>
## 用 Python 重现筛选结果

请在首次导入后的一小时内，在已激活 SDK 环境的另一个终端中运行：

```python
import s1ops as s1

store = s1.DecisionStore("monitor")
dataset = next(d["id"] for d in store.datasets()["items"]
               if d["name"] == "refunds")
report = store.analysis(dataset, seconds=3600, threshold=0.8)
window = report["current"]
print(window["calls"], report["previous"]["calls"], report["unknown"])
page = store.logs(dataset, bucket=6, through=report["through"],
                  start=window["start"], end=window["end"])
print(page["total"])
```

预期先输出 **40 0 0**（当前、上一时段、时间未知），再输出 **10**。查询以首次写入的时间为准，重发不会改变该时间。如果已超过一小时，请用 `seconds=0` 切换到全部时段。没有时间信息的旧记录只出现在全部时段的结果中。列表为空，通常是因为挂载路径或所选数据集不对。[备份与恢复](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/MONITOR.md#back-up-and-restore)。

<a id="explore-calibration"></a>
## 比较置信度与准确率

上面的监控服务使用 SQLite。如果以只读方式打开带有真实标签的 `records.jsonl`，可以在概览页的 **Calibration** 中对比模型的置信度与实际准确率。在 **Simulator** 中通过 **Reproduce with the CLI** 复制 Docker 命令后，请在宿主机上进入挂载到 `/data` 的目录，再执行该命令。另可参考使用不同数据的 [300 条记录示例](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/WORKBENCH.md#test-the-refund-example)。

如果链接中的指南或从 Workbench 复制的命令使用了 `ghcr.io/memtomem/s1ops-community:0.23.0`，请将镜像名改为 `s1ops-community:0.23.0`，以使用上面在本地构建的镜像。
