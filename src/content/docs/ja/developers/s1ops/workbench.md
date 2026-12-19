---
title: Workbench で分析する
description: 同じローカルストアを Docker で開き、期間ごとの違いを比較して、個々の呼び出しを調べます。
---

<a id="start-the-authenticated-monitor"></a>
## 認証付きのモニターを起動する

先に[クイックスタート](/ja/developers/s1ops/)を実行します。macOS または Linux の同じフォルダで Docker を起動し、OpenSSL が使えるターミナルで次のコマンドを実行してください。モニターには、マウントしたディレクトリへの書き込み権限が必要です。アップグレードの前には、既存のストアをバックアップし、書き込みを行う古いプロセスを停止します。

最新の Docker と BuildKit で公開タグ 0.23.0 から Workbench イメージを一度ビルドします。チェックサムで対象のコミットを確認します。

```bash
docker build -t s1ops-community:0.23.0 "https://github.com/memtomem/s1ops.git?tag=v0.23.0&checksum=a715f653a8789ceba17c311963646a9dfd093506"
```

クイックスタートのフォルダでモニターを起動します。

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

`http://127.0.0.1:8776/?lang=en` を開きます。ユーザー名は `s1ops`、パスワードはコマンドが表示したパスワードファイルの内容です。パスワードは他人に見せないでください。Ctrl+C を押すとモニターが停止し、一時キーが消去されます。データベースはディスクに残ります。

<a id="find-the-mistakes"></a>
## 誤りを見つける

1. **Connect data → Python SDK** を選びます。ストアにはすでにサンプルが入っています。データセットを確認し、**refunds** を選んで **Analysis & logs** を開きます。
2. 全体の正解率は 75% です。しきい値を 0.8 にすると、採用した 30 件の予測のうち誤りは 0 件になることを確認します。**60–<70%** のバーをクリックすると、10 件の呼び出しを調べられます。トレースを開いて元の判断を確認してください。
3. 絞り込みを解除します。直前の 1 時間と比較するには **Last hour** を選びます。**Follow live** は、新しいバッチが届くたびに結果を更新します。ページを移動するかバーを選ぶと、呼び出しの一覧は固定されます。
4. [アプリケーションのサンプル](/ja/developers/s1ops/examples/)を実行した場合は、**app** に切り替えて失敗だけを表示し、`TIMEOUT` を検索します。

<a id="reproduce-the-drilldown-in-python"></a>
## 同じ絞り込みを Python で再現する

2 つ目のターミナルを開き、SDK の環境を有効にします。最初の取り込みから 1 時間以内に、次のコードを実行してください。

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

**40 0 0**（現在、直前、時刻不明）、続いて **10** が表示されます。クエリは最初に取り込んだ時刻を使い、再送してもその時刻は変わりません。1 時間を過ぎている場合は、`seconds=0` を指定して全期間に切り替えてください。時刻のない古い行は、全期間の結果にだけ含まれます。一覧が空の場合は、マウント先のパスと選択したデータセットが正しいか確認してください。[バックアップと復元](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/MONITOR.md#back-up-and-restore)

<a id="explore-calibration"></a>
## 信頼度と正解率を比べる

上のモニターは SQLite を使います。正解ラベル付きの `records.jsonl` を読み取り専用で開いた場合は、概要画面の **Calibration** でモデルの信頼度と実際の正解率を比較できます。**Simulator** の **Reproduce with the CLI** でコピーした Docker コマンドは、ホスト側で `/data` にマウントしたフォルダーから実行してください。別のデータを使った [300 件の実習](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/WORKBENCH.md#test-the-refund-example)もあります。

リンク先のガイドや Workbench からコピーしたコマンドに `ghcr.io/memtomem/s1ops-community:0.23.0` が含まれている場合は、イメージ名を `s1ops-community:0.23.0` に置き換えると、上でビルドしたローカルイメージを使えます。
