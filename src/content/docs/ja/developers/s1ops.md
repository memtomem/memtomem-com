---
title: s1ops Python SDK · クイックスタート
description: ローカルの Python SDK で 40 件の予測を測定し、レビューが必要な 10 件を見つけます。
---

**Community 0.22.0 · Python 3.11+** · [PyPI](https://pypi.org/project/s1ops/0.22.0/) · [API リファレンス](/ja/developers/s1ops/api/)

高速な **System 1** モデルが、届いたチケットをスコアリングします。アプリで自動的に振り分けてよい予測はどれでしょうか。モデルを接続する前に、この合成データの返金分類サンプルを実行してみましょう。SDK は結果を手元のコンピューターに保存します。Python の手順には、Docker もプロバイダーのキーも不要です。

<a id="install-in-a-clean-directory"></a>
## クリーンなディレクトリにインストールする

新しい空のフォルダと、有効化した仮想環境を使います。4 つのレッスンすべてで、この作業ディレクトリを使い続けてください。

```bash
python -m pip install s1ops==0.22.0
```

<a id="record-a-batch"></a>
## まとめて記録する

`quickstart.py` として保存し、`python quickstart.py` を実行します。このサンプルは二択の質問（`noul`）を使います。数値 `p` は **yes** の確率です。予測が 0.1 なら、**no** に対する信頼度は 90% です。

```python
import s1ops as s1

store = s1.DecisionStore("monitor")
question = s1.NoulQuestion(instructions="Is this a refund request?")
qid = s1.question_id(question)

def sample(i):
    p = (0.9, 0.9, 0.1, 0.6)[i % 4]
    return s1.build_record(
        dataset="refunds", item_id=f"demo-{i}", trace_id=f"trace-{i}",
        question_id=qid, primitive="noul", split="eval",
        model_requested="refund-v1", model_served="refund-v1",
        answer={"p": p}, label=i % 4 < 2, latency_ms=30 + i,
    )

store.sync(sample(i) for i in range(40))
dataset = next(d["id"] for d in store.datasets()["items"]
               if d["name"] == "refunds")
stats = store.analysis(dataset, threshold=0.8)["current"]
print(stats["calls"], stats["correct"], stats["accepted"], stats["mistakes"])
```

<a id="read-the-result"></a>
## 結果を読む

**40 30 30 0** が表示されます。40 回の呼び出しのうち 30 件が正解です。信頼度 80% を基準にすると、30 件が自動で振り分けられ、その中に誤りはありません。残りの 10 件はレビューが必要です。これらの数値は、このサンプルのデータセットだけに当てはまります。

もう一度実行してください。ID が固定されているため、件数は 40 のままです。`monitor/decisions.sqlite3` はローカルの Workbench と共有するファイルです。コミットしないでください。

| やりたいこと | 次の手順 |
| --- | --- |
| 実際の予測を記録する | [アプリケーションを接続](/ja/developers/s1ops/examples/) |
| 不確かな 10 件のチケットを調べる | [Workbench を開く](/ja/developers/s1ops/workbench/) |
| System 2 を呼び出す条件を決める | [DecisionGate を適用する](/ja/developers/s1ops/gate/) |

[ブラウザのデモ](https://memtomem.github.io/s1ops/?lang=en)では、何もインストールせずに別の合成データセットを試せます。
