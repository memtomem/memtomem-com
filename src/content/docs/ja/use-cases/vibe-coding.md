---
title: 前のセッションで決めた方針を確認して実装を再開する
description: サンプルプロジェクトで実装方針を記録し、新しいセッションでコーディングエージェントに理由と出典を探してもらいます。
---

**対象**: コーディングエージェントやバイブコーディングの利用者。**形式**: プロンプトと小さなサンプルプロジェクト。Python ノートブックではありません。

<a id="first-handoff"></a>

<a id="hand-off-from-claude-code-to-codex"></a>
## Claude Code から Codex に引き継ぐ

決済処理の再試行を 2 回までに制限したとします。テスト 2 件は通りましたが、3 回目の再試行が止まることはまだ確認していません。[ブラウザのシミュレーション](/ja/ltm/#handoff)を試すか、自分の作業で次の手順を進めてください。

[両方のプラグインを接続](/ja/guides/connect-ai-client/)し、[プロジェクトをセットアップ](/ja/ltm/project-workflows/#before-you-start)します。同じ Git ワークツリーを使い、両方のクライアントで `mem_status` が同じデータベースを示すことを確認してください。

1. **保存** · Claude Code で変更とテストを終えたら、`/memtomem:handoff save to codex-cli` を実行します。結果に表示される完全な `handoff_id` を控えておきます。
2. **状況を確認** · 新しい Codex CLI セッションを開き、`$memtomem:memtomem-brief` を実行します。最近の決定事項を確認し、一致する引き継ぎ ID を探します。
3. **再開** · `$memtomem:memtomem-handoff resume <handoff-id>` の `<handoff-id>` を、控えておいた UUID に置き換えて実行します。コミット、変更したファイル、テスト結果、次の作業を手元のチェックアウトと照らし合わせ、食い違いがあれば編集する前に解消してください。
4. **決定事項を記録** · 足りないテストを追加し、結果を確認してコミットします。`$memtomem:memtomem-harvest` を実行し、どの決定事項と理由が保存されたかを確認します。

別のセッションで `$memtomem:memtomem-brief retry` を実行すると、「3 回目の再試行で制限時間の 5 秒を超えた」など、上限を決めた理由を調べられます。[エージェント別のコマンドをコピー](/ja/ltm/project-workflows/#agent-commands)

次の例ではプラグインを使わずに、記録の保存と検索を試します。

<a id="the-problem"></a>
## 課題

昨日決めた再試行ポリシーの根拠を、新しいセッションで確認してみます。プロジェクトで常に守るルールは `AGENTS.md` や `CLAUDE.md` に書き、個々の決定事項とその理由は memtomem に保存しておくと、後から検索できます。

このデモでは**架空のデータ**を使います。実際の顧客事例や生産性の測定結果は含みません。

<a id="the-working-example"></a>
## 実際に試す例

このサンプルでは、段階的なロールアウトの間、古い認証コールバックを残しています。ADR には、互換性を保つ理由、ロールバック用のフラグ、再試行の設定が書かれています。

1. [クイックスタート](/ja/guides/quickstart/)と [AI クライアントを接続](/ja/guides/connect-ai-client/)を完了します。
2. サンプルの再試行に関する決定事項と理由を、明示的に保存します。
3. 新しいセッションを開き、エージェントにメモリの検索を依頼します。
4. 返された決定事項、理由、元の出典パスを確認します。

保存、開き直し、呼び出しの全手順は[セッションをまたぐメモリ](/ja/ltm/memory-persistence/)にあります。Claude Code と Codex には、それぞれコピーできる指示を用意しています。ほかのクライアントでは、`mem_add` と `mem_search` を直接指定してください。

<a id="try-the-sample"></a>
## サンプルを試す

[サンプルプロジェクトと韓国語の手順を開く](https://github.com/memtomem/memtomem/tree/v0.8.1/examples/onboarding/retry-policy)

`demo.py` は独立した環境で、ストアが空であること、決定事項を保存できること、ADR を出典付きで検索できることを順に確認し、後片付けも検証します。API キーも埋め込みモデルも使わず、クライアントの登録も行わず、普段のメモリストアにも触れません。ただし、初めてパッケージをインストールするときはインターネット接続が必要です。

成功すると、次の 4 つのマーカーが表示されます。

```text
PASS empty-store
PASS decision-round-trip
PASS adr-source
PASS fixture-preserved-and-state-cleaned
```

これらのマーカーで、CLI から保存した記録が残っていることを確認できます。新しいセッションで AI クライアントがメモリツールを呼び出したかどうかは、**別途確認してください**。

<a id="a-practical-follow-up-consult-the-adr-before-changing-code"></a>
## 応用例：コードを変更する前に ADR を確認する

サンプルのディレクトリで実行します。

```bash
mm index docs/auth-callback-adr.md
mm search "legacy callback" --format context
```

続いて、コーディングエージェントに依頼します。

> まだコードを編集しないでください。memtomem で「legacy callback」を検索し、互換性を保つ理由、ロールバック用のフラグ、出典のパスを示してください。その根拠を確認してから変更を提案してください。

結果には、`/api/auth/legacy-callback`、古いクライアントとの互換性、`AUTH_CALLBACK_V2_ENABLED` が含まれるはずです。サンプルには標準ライブラリだけで実行できる簡単なテストもあります。実際のサービスでの動作は別途確認してください。

<a id="what-counts-as-success"></a>
## 成功の条件

- 新しいセッションが実際にメモリツールを使っている。
- もっともらしい回答だけでなく、保存した理由と出典が結果に含まれている。
- 明示的にインデックス化した後で、ADR を検索できる。
- 2 つのクライアントを比べる場合は、接続先のストアが同じで、両者のプロジェクトコンテキストに互換性がある。

このデモは、会話の自動取得、コンピューター間の同期、コーディングの誤りの減少を示すものではありません。エージェントのサブスクリプションは、API を使わない CLI サンプルとは別に必要です。手順に失敗した場合は、[トラブルシューティング](/ja/guides/troubleshooting/)を参照してください。

**次のステップ**: [既存コンテンツをインデックス化する](/ja/ltm/index-and-import/)、[LangGraph での使い方を学ぶ](/ja/use-cases/langgraph/)、[Hermes Agent に決定事項を呼び出させる](/ja/use-cases/hermes-agent/)
