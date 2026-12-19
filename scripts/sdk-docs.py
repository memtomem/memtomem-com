"""Generate localized references from the installed public wheel and run the printed examples."""
import argparse
import base64
import importlib
import inspect
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
LOCALES = ("en", "ko", "zh-cn", "ja")
DOCS = ROOT / "src/content/docs"
# Keep the package inputs independent. Only the reviewed adapter surface is listed for memtomem.
MEMORY = {
    "MemtomemStore": "add search get close",
    "MemtomemBaseStore": "put get search delete list_namespaces",
    "MemtomemHybridStore": "put get search search_with_diagnostics asearch_with_diagnostics delete list_namespaces",
}

# Values follow the order of LOCALES.
NOTES = {
    "MemtomemStore.add": ("Write Markdown and return file and chunk metadata. Use a dedicated memory directory for experiments.",
                          "Markdown을 쓰고 파일과 청크 정보를 반환합니다. 실습용 메모리 디렉터리를 따로 두세요.",
                          "写入 Markdown，返回文件和分块的元数据。测试时请使用单独的记忆目录。",
                          "Markdown を書き込み、ファイルとチャンクのメタデータを返します。試すときは、専用のメモリディレクトリを使ってください。"),
    "MemtomemStore.search": ("Retrieve ranked chunks. Read content and source from each hit before using it.",
                             "순위가 매겨진 청크를 가져옵니다. 각 결과의 content와 source를 확인하세요.",
                             "按相关性从高到低返回分块。使用结果前，先检查每条记录的 content 和 source。",
                             "チャンクを関連度の高い順に取得します。結果を使う前に、それぞれの content と source を確認してください。"),
    "MemtomemBaseStore.put": ("Save a JSON object under a tuple namespace and key. Reusing the pair replaces the value.",
                              "튜플 네임스페이스와 키로 JSON 객체를 저장합니다. 같은 조합을 다시 쓰면 값이 바뀝니다.",
                              "指定命名空间元组和键，保存 JSON 对象。用同一组参数再次写入会覆盖原值。",
                              "名前空間（タプル）とキーを指定して JSON オブジェクトを保存します。同じ組み合わせを指定すると、以前の値を上書きします。"),
    "MemtomemBaseStore.get": ("Return the item or None. Read item.value to access the stored object.",
                              "항목 또는 None을 반환합니다. 저장한 객체는 item.value로 읽습니다.",
                              "返回条目或 None。保存的对象用 item.value 读取。",
                              "項目または None を返します。保存したオブジェクトは item.value で読み取ります。"),
    "MemtomemStore.get": ("Look up a chunk by UUID. A missing chunk or one outside the current project boundary returns None.",
                          "UUID로 청크를 조회합니다. 청크가 없거나 현재 프로젝트 범위를 벗어나면 None을 반환합니다.",
                          "按 UUID 查找分块。分块不存在或位于当前项目边界之外时，返回 None。",
                          "UUID でチャンクを取得します。チャンクがない場合や、現在のプロジェクトの範囲外にある場合は None を返します。"),
    "MemtomemBaseStore.search": ("Search a namespace prefix. Without embeddings, query ranking uses token overlap. TTL is unsupported.",
                                 "네임스페이스 접두사로 범위를 지정합니다. 임베딩이 없으면 검색어와 겹치는 토큰으로 순위를 매깁니다. TTL은 지원하지 않습니다.",
                                 "按命名空间前缀搜索。没有嵌入向量时，按与查询匹配的 token 数排序。不支持 TTL。",
                                 "名前空間の接頭辞で検索します。埋め込みがない場合は、クエリと一致するトークンの数で順位を付けます。TTL には対応していません。"),
    "MemtomemHybridStore.put": ("Store a JSON object and update its search index. Use index=False to keep a value out of query results.",
                                "JSON 객체를 저장하고 검색 인덱스를 갱신합니다. index=False로 저장하면 검색어를 사용한 조회에서 제외됩니다.",
                                "保存 JSON 对象并更新搜索索引。指定 index=False 后，带查询条件的搜索不会返回该值。",
                                "JSON オブジェクトを保存し、検索インデックスを更新します。index=False を指定すると、その値はクエリの結果に含まれません。"),
    "MemtomemHybridStore.get": ("Read an exact namespace and key. Missing or expired items return None.",
                                "네임스페이스와 키로 조회합니다. 항목이 없거나 만료되었으면 None을 반환합니다.",
                                "按命名空间和键精确查找条目。条目不存在或已过期时，返回 None。",
                                "名前空間とキーを正確に指定して読み取ります。項目がない場合や期限切れの場合は None を返します。"),
    "MemtomemHybridStore.search": ("Pass a query for ranked matches. Omit it to browse by most recent update, including unindexed items.",
                                   "검색어를 주면 관련도순으로 조회합니다. 생략하면 인덱싱하지 않은 항목까지 최근 수정순으로 조회합니다.",
                                   "指定查询时，按相关性返回匹配项。省略查询时，按更新时间从新到旧列出所有条目，包括未建立索引的条目。",
                                   "クエリを渡すと、関連度の高い順に結果を返します。省略すると、インデックス化していない項目も含めて、更新日時の新しい順に表示します。"),
    "MemtomemHybridStore.search_with_diagnostics": (
        "Returns a dict with `items` (SearchItem objects) and `diagnostics`. Check `effective_mode` and `fallback_reason` to see how the query ran.",
        "`items`(SearchItem 목록)와 `diagnostics`가 담긴 딕셔너리를 반환합니다. 실제 검색 방식은 `effective_mode`에서, 다른 방식으로 전환한 이유는 `fallback_reason`에서 확인하세요.",
        "返回包含 `items`（SearchItem 对象）和 `diagnostics` 的字典。请查看 `effective_mode` 和 `fallback_reason`，了解查询的实际运行方式。",
        "`items`（SearchItem オブジェクト）と `diagnostics` を含む辞書を返します。実際に使われた検索方式と切り替えの理由は、`effective_mode` と `fallback_reason` で確認してください。"),
    "MemtomemHybridStore.asearch_with_diagnostics": (
        "Await this method inside an async node. It returns the same fields as `search_with_diagnostics`.",
        "비동기 노드에서는 이 메서드를 await로 호출합니다. 반환 필드는 `search_with_diagnostics`와 같습니다.",
        "在异步节点中用 await 调用该方法。返回的字段与 `search_with_diagnostics` 相同。",
        "非同期ノードの中で await を付けて呼び出します。返されるフィールドは `search_with_diagnostics` と同じです。"),
    "DecisionGate.evaluate_noul": ("Pass the raw yes probability in [0, 1]. Check the returned GateDecision for escalation.",
                                   "모델이 ‘예’라고 예측한 확률을 0부터 1 사이의 값으로 그대로 전달하세요. GateDecision에서 검토가 필요한지 확인할 수 있습니다.",
                                   "传入 [0, 1] 范围内“是”的原始概率。请查看返回的 GateDecision，确认是否需要转交审核。",
                                   "「はい」の元の確率を [0, 1] の範囲で渡します。返された GateDecision で、レビューに回す必要があるかを確認してください。"),
    "DecisionStore.trace": ("Use a call ID from logs to retrieve up to 25 steps from the same dataset.",
                            "로그의 호출 ID로 같은 데이터셋의 단계를 최대 25개씩 조회합니다.",
                            "使用日志中的调用 ID，从同一数据集中取得最多 25 个步骤。",
                            "ログの呼び出し ID を使い、同じデータセットから最大 25 ステップを取得します。"),
    "DecisionStore.report": ("Read cumulative metrics. The optional since revision returns None when unchanged.",
                             "누적 지표를 읽습니다. since로 지정한 리비전에서 변경이 없으면 None을 반환합니다.",
                             "读取累计指标。如果用 since 指定了版本号，且此后数据没有变化，则返回 None。",
                             "累計の指標を取得します。since にリビジョンを指定すると、それ以降に変更がなければ None を返します。"),
    "MemtomemStore": ("Use an async context manager for Markdown writes and indexed retrieval. Await its methods.",
                      "비동기 컨텍스트에서 Markdown을 기록하고 검색합니다. 메서드는 await로 호출하세요.",
                      "使用异步上下文管理器写入 Markdown 并检索索引。其方法需要用 await 调用。",
                      "非同期コンテキストマネージャーとして使い、Markdown に書き込んだり、インデックスを検索したりできます。各メソッドは await を付けて呼び出します。"),
    "MemtomemBaseStore": ("Use JSON records with tuple namespaces and LangGraph. Requires the langgraph extra.",
                          "튜플로 지정한 네임스페이스에 JSON 데이터를 저장하고 LangGraph에서 읽을 수 있습니다. `memtomem[langgraph]`를 설치하세요.",
                          "在 LangGraph 中按命名空间管理 JSON 记录，命名空间用元组表示。需要安装 memtomem[langgraph]。",
                          "タプルで指定した名前空間ごとに JSON レコードを管理する LangGraph ストアです。memtomem[langgraph] が必要です。"),
    "MemtomemHybridStore": ("Use a separate SQLite-backed LangGraph store with hybrid retrieval. Requires the langgraph extra.",
                            "별도 SQLite 저장소에서 하이브리드 검색을 지원합니다. langgraph 추가 패키지가 필요합니다.",
                            "这个 LangGraph 存储使用独立的 SQLite 数据库，支持混合检索。需要安装 memtomem[langgraph]。",
                            "ハイブリッド検索に対応した LangGraph ストアです。専用の SQLite データベースを使います。memtomem[langgraph] が必要です。"),
    "build_record": ("Create one validated decision dictionary. Omit label until verified. Use model_served=None with an error code for failures.",
                     "입력값을 검증한 뒤 예측 기록을 만듭니다. 정답을 모르면 label을 생략하세요. 호출에 실패하면 model_served=None과 오류 코드를 지정하세요.",
                     "校验一条决策记录并生成字典。确认正确答案前，请省略 label。调用失败时，设置 model_served=None 并填写错误代码。",
                     "判定内容を検証して 1 件分の辞書を作成します。正解を確認するまで label は省略してください。失敗した場合は、model_served=None とエラーコードを使います。"),
    "DecisionStore": ("Open a local directory for SQLite ingestion. Use datasets() to look up numeric IDs.",
                      "로컬 폴더에 SQLite 저장소를 엽니다. datasets()로 숫자 ID를 조회하세요.",
                      "打开存放 SQLite 数据库的本地目录，用 datasets() 查询数据集的数字 ID。",
                      "データの取り込み先となる SQLite データベースのローカルディレクトリを開きます。データセットの ID（数値）は datasets() で確認できます。"),
    "DecisionStore.sync": ("Write one transaction. Replaying an identical record does not increase the count.",
                           "한 트랜잭션으로 기록합니다. 같은 기록을 다시 전송해도 건수가 늘지 않습니다.",
                           "在一个事务中写入。重放相同的记录不会增加计数。",
                           "1 つのトランザクションで書き込みます。同じレコードをもう一度送っても、件数は増えません。"),
    "DecisionStore.analysis": ("seconds=0 includes all time. Positive durations return current and previous windows. unknown counts rows without ingestion times.",
                               "`seconds=0`이면 전체 기간을 분석합니다. 양수를 지정하면 현재 구간과 직전 구간의 결과를 반환합니다. `unknown`은 수집 시각을 알 수 없는 기록의 수입니다.",
                               "`seconds=0` 时查询所有时段。指定正数时，分别返回当前时段和上一时段的结果。`unknown` 表示缺少写入时间的行数。",
                               "`seconds=0` は全期間を対象とします。正の値を指定すると、現在の期間と 1 つ前の期間の結果を返します。`unknown` は、取り込み時刻のない行の数です。"),
    "DecisionStore.logs": ("Use through, start, end and bucket from the analysis to page through matching calls.",
                           "분석 결과의 through, start, end와 bucket으로 일치하는 호출을 페이지별로 조회합니다.",
                           "使用分析结果中的 through、start、end 和 bucket，分页查看匹配的调用。",
                           "分析結果の through、start、end、bucket を使い、一致する呼び出しをページごとに取得します。"),
    "DecisionGate": ("Load policies once. Dispatch escalations in your app before consuming a prediction.",
                     "정책을 한 번 불러오세요. 예측을 사용하기 전에 앱에서 검토 요청을 먼저 처리합니다.",
                     "加载一次策略即可。应用在使用预测前应先处理需要复核的情况。",
                     "ポリシーを一度読み込んでおきます。アプリで予測を使う前に、レビューが必要なケースを振り分けてください。"),
    "select_threshold": ("Returns a confidence cut or None if the error budget cannot be met.",
                         "오답률 조건을 만족하는 신뢰도 기준을 반환하며 조건을 만족할 수 없으면 None을 반환합니다.",
                         "返回置信度阈值；无法满足错误预算时返回 None。",
                         "信頼度のしきい値を返します。エラーの許容範囲を満たせない場合は None を返します。"),
    "GateDecision": ("Read escalated before predicted. A candidate may still be present when review is required.",
                     "predicted보다 escalated를 먼저 확인하세요. 검토가 필요해도 후보 예측은 포함될 수 있습니다.",
                     "请先读取 escalated，再读取 predicted。需要审核时，仍可能带有候选预测。",
                     "predicted より先に escalated を確認してください。レビューが必要な場合でも、候補の予測が含まれることがあります。"),
    "PolicyEntry": ("Keep the question, served model and primitive aligned with the evaluated data.",
                    "평가 데이터와 동일한 질문, 실제 응답 모델, 예측 방식을 사용하세요.",
                    "问题、实际响应请求的模型和预测方式必须与评估时一致。",
                    "質問、実際に応答したモデル、予測方式を、評価したデータと一致させてください。"),
}


def signature(name, target):
    if name == "__version__":
        return name + " = " + repr(target)
    if name == "QuestionModel":
        return name + " = " + str(target)
    try:
        sig = inspect.signature(target)
    except ValueError:
        if inspect.isclass(target) and issubclass(target, Exception):
            return "class " + name + "(" + target.__base__.__name__ + ")"
        raise
    params = list(sig.parameters.values())
    if params and params[0].name in ("self", "cls"):
        sig = sig.replace(parameters=params[1:])
    # The SDK uses an identity sentinel for an omitted label.
    text = re.sub(r"<object object at 0x[0-9a-fA-F]+>", "...", str(sig))
    prefix = "async " if inspect.iscoroutinefunction(target) else ""
    if len(prefix + name + text) > 86 and sig.parameters:
        # Use the parameter model so commas inside generics or defaults are preserved.
        args = []
        params = list(sig.parameters.values())
        star = False
        for i, param in enumerate(params):
            if param.kind == param.KEYWORD_ONLY and not star:
                args.append("*")
                star = True
            if param.kind == param.VAR_POSITIONAL:
                star = True
            args.append(re.sub(r"<object object at 0x[0-9a-fA-F]+>", "...", str(param)))
            if param.kind == param.POSITIONAL_ONLY and (
                    i + 1 == len(params) or params[i + 1].kind != param.POSITIONAL_ONLY):
                args.append("/")
        end = str(sig.replace(parameters=[]))[1:]
        text = "(\n    " + ",\n    ".join(args) + ",\n" + end
    return prefix + name + text


def render(product, sdk, locale):
    lang = LOCALES.index(locale)
    module = sdk if product == "s1ops" else importlib.import_module("memtomem.integrations")
    names = list(sdk.__all__) if product == "s1ops" else list(MEMORY)
    intro = (("Public exports of s1ops. An ellipsis as the label default means the label can be omitted.",
              "s1ops의 공개 Python API를 소개합니다. label의 기본값이 생략 부호(...)인 경우에는 정답을 입력하지 않아도 됩니다.",
              "这里列出 s1ops 的公开 API。若 label 的默认值显示为省略号（...），调用时可以不传 label。",
              "s1ops の公開 API 一覧です。label の既定値が「...」のメソッドでは、label を指定せずに呼び出せます。")
             if product == "s1ops" else
             ("Selected public adapters and methods from memtomem.integrations. Install the langgraph extra for both LangGraph stores.",
              "memtomem.integrations의 주요 어댑터와 메서드를 소개합니다. MemtomemBaseStore와 MemtomemHybridStore를 사용하려면 memtomem[langgraph]를 설치하세요.",
              "这里列出 memtomem.integrations 的主要公开适配器和方法。使用任一 LangGraph 存储前，请安装 memtomem[langgraph]。",
              "memtomem.integrations の主な公開アダプターとメソッドです。どちらの LangGraph ストアを使う場合も、memtomem[langgraph] をインストールしてください。"))[lang]
    base = ("" if locale == "en" else "/" + locale) + "/developers/" + product + "/"
    lines = ["---", f"title: {product} Python API", "description: " + intro, "---", "",
             f"**{product} {sdk.__version__}** · [PyPI](https://pypi.org/project/{product}/{sdk.__version__}/) · "
             + ("[Quickstart]", "[빠른 시작]", "[快速上手]", "[クイックスタート]")[lang] + f"({base})", "", intro, "",
             "<!-- Generated by scripts/sdk-docs.py. -->", ""]
    if product == "memtomem":
        link = ("Choose a store and inspect a search", "저장소 선택과 검색 진단 예제", "选择存储并检查搜索结果",
                "ストアの選択と検索の確認")[lang]
        lines.extend([f"[{link}]({base}stores/)", ""])
    for name in names:
        target = getattr(module, name)
        methods = []
        if product == "memtomem":
            methods = MEMORY[name].split()
        elif inspect.isclass(target):
            methods = [key for key in vars(target) if not key.startswith("_") and callable(getattr(target, key))]
        for key in [""] + methods:
            label = name + "." + key if key else name
            obj = getattr(target, key) if key else target
            lines.extend([("### " if key else "## ") + "`" + label + "`", ""])
            if label in NOTES:
                lines.extend([NOTES[label][lang], ""])
            lines.extend(["```text", signature(label, obj), "```", ""])
    return "\n".join(lines)


def blocks(path, lang):
    return re.findall(r"^```" + lang + r"\n(.*?)^```$", path.read_text(), re.M | re.S)


EXPECTED = {
    "s1ops": {"": "40 30 30 0", "examples": "2 1 0\nTIMEOUT", "workbench": "40 0 0\n10",
              "gate": "0.9 refund review other"},
    "memtomem": {"": "True", "examples": "ko\nNone", "langgraph": "ko\nen",
                 "stores": "['language']\nbm25 embeddings_not_configured"},
}


def verify_monitor(command, folder):
    # Only change the host port and add a container ID file for isolated cleanup.
    command = command.replace("docker run --rm", "docker run --cidfile cid --rm").replace(
        "127.0.0.1:8776:8765", "127.0.0.1::8765")
    proc = subprocess.Popen(["bash", "-c", command], cwd=folder, text=True, stdout=subprocess.PIPE)
    try:
        password = Path(proc.stdout.readline().strip().removeprefix("Password file: ")).read_text().strip()
        auth = base64.b64encode(("s1ops:" + password).encode()).decode()
        for _ in range(120):
            if proc.poll() is not None:
                raise RuntimeError("Monitor exited")
            try:
                cid = (folder / "cid").read_text().strip()
                address = subprocess.check_output(["docker", "port", cid, "8765/tcp"], text=True).strip()
                if not re.fullmatch(r"127\.0\.0\.1:\d+", address):
                    raise RuntimeError("Expected a loopback binding")
                request = urllib.request.Request("http://" + address + "/api/monitor/analysis?dataset_id=1",
                                                 headers={"Authorization": "Basic " + auth})
                with urllib.request.urlopen(request, timeout=4) as response:
                    stats = json.load(response)["current"]
                assert [stats[k] for k in ("calls", "correct", "accepted", "mistakes")] == [40, 30, 30, 0]
                print("Authenticated Docker Workbench read the SDK store")
                return
            except (OSError, subprocess.CalledProcessError):
                time.sleep(1)
        raise RuntimeError("Monitor timeout")
    finally:
        if (folder / "cid").exists():
            subprocess.run(["docker", "stop", (folder / "cid").read_text().strip()], check=True)
        proc.wait(timeout=20)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("product", choices=EXPECTED)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--docker", action="store_true")
    args = parser.parse_args()
    sdk = importlib.import_module(args.product)
    versions = json.loads((ROOT / "src/data/sdk-versions.json").read_text())
    if sdk.__version__ != versions[args.product]:
        raise SystemExit(f"Install the pinned {args.product} version first")
    seen = {}
    for locale in LOCALES:
        directory = DOCS / ("" if locale == "en" else locale) / "developers" / args.product
        api = directory / "api.md"
        text = render(args.product, sdk, locale)
        if args.write:
            api.write_text(text)
        if api.read_text() != text:
            raise SystemExit(f"{api} is stale. Run scripts/sdk-docs.py {args.product} --write")
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            env = {"HOME": tmp, "PATH": os.environ["PATH"], "PYTHONUTF8": "1"}
            for lesson, expected in EXPECTED[args.product].items():
                path = directory / (lesson + ".md") if lesson else directory.with_suffix(".md")
                code, = blocks(path, "python")
                if lesson == "stores":
                    displayed, = blocks(path, "text")
                    if displayed.strip() != expected:
                        raise ValueError((path, displayed, expected))
                shell = blocks(path, "bash")
                assert seen.setdefault(lesson, (code, shell)) == (code, shell), path
                if not lesson:
                    assert sdk.__version__ in shell[0]
                for command in shell:
                    subprocess.run(["bash", "-n", "-c", command], check=True)
                for _ in range(2 if args.product == "s1ops" and not lesson else 1):
                    output = subprocess.check_output([sys.executable, "-I", "-c", code], env=env,
                                                     cwd=tmp, text=True, timeout=60).strip()
                    if output != expected:
                        raise ValueError((path, output, expected))
                print(locale, args.product, lesson or "quickstart", "OK")
                if args.docker and lesson == "workbench" and locale == "en":
                    pull, monitor = shell
                    image = f"ghcr.io/memtomem/s1ops-community:{sdk.__version__}"
                    if pull.strip() != f"docker pull {image}" or image not in monitor.split():
                        raise ValueError("Workbench and SDK versions must match")
                    subprocess.run(["docker", "pull", image], check=True, timeout=180)
                    actual = subprocess.check_output(
                        ["docker", "run", "--rm", "--network", "none", image, "s1", "--version"],
                        text=True, timeout=30).strip()
                    if actual != f"s1 {sdk.__version__}":
                        raise ValueError(actual)
                    verify_monitor(monitor, folder)


if __name__ == "__main__":
    main()
