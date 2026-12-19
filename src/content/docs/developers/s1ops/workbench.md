---
title: Analyze in Workbench
description: Open your local store in Docker, compare results across time periods, and inspect individual calls.
---

## Start the authenticated monitor

Complete the [Quickstart](/developers/s1ops/) first. On macOS or Linux, start Docker and open a terminal in the same folder. Make sure OpenSSL is available and the monitor can write to the mounted directory. Before upgrading, back up existing stores and stop any older processes that write to them.

Build the matching Workbench image once from the public 0.23.0 tag. The checksum pins the exact commit. Use a current Docker installation with BuildKit.

```bash
docker build -t s1ops-community:0.23.0 "https://github.com/memtomem/s1ops.git?tag=v0.23.0&checksum=a715f653a8789ceba17c311963646a9dfd093506"
```

Start the monitor in the Quickstart directory.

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

Open `http://127.0.0.1:8776/?lang=en`. Sign in as `s1ops` using the contents of the password file printed by the command. Keep it private. Ctrl+C stops the monitor and clears the temporary key. The database stays on disk.

## Find the mistakes

1. Choose **Connect data → Python SDK**. The store already contains the sample. Check datasets, select **refunds** and open **Analysis & logs**.
2. At 0.8, compare 75% overall accuracy with 0 errors among 30 accepted predictions. Click the **60–<70%** bar to inspect 10 calls. Open a trace to review the original decision.
3. Clear drilldown. Select **Last hour** for the preceding hour comparison. **Follow live** refreshes results as new batches arrive. Paging or selecting a bar freezes the call list.
4. If you ran the [application example](/developers/s1ops/examples/), switch to **app** and filter for failures. Search for `TIMEOUT`.

## Reproduce the drilldown in Python

Within an hour of the first import, run this in a second terminal with the SDK environment active.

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

Expect **40 0 0** (current, previous, unknown time), then **10**. The query uses first ingestion time. Replays preserve it. If the hour has passed, switch to all time with `seconds=0`. Older rows without times appear only in all-time results. An empty list often means the mount path or selected dataset differs. [Backup and restore](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/MONITOR.md#back-up-and-restore).

## Explore calibration

The monitor above uses SQLite. For a read-only workspace with labeled `records.jsonl`, start with **Calibration** and **Simulator** on the overview. Calibration explains how confidence compares with observed accuracy. In Simulator, **Reproduce with the CLI** gives a Docker command to run on the host from the folder mounted at `/data`. See the [300-record walkthrough](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/WORKBENCH.md#test-the-refund-example) for a separate sample.

If a linked guide or a command copied from Workbench uses `ghcr.io/memtomem/s1ops-community:0.23.0`, replace that image name with `s1ops-community:0.23.0` to use the local build above.
