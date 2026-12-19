---
title: Workbench 분석
description: Docker로 같은 저장소를 열고 기간별 예측 품질과 개별 호출을 확인합니다.
---

<a id="인증-모니터-시작하기"></a>

## 로그인이 필요한 모니터 실행하기

[빠른 시작](/ko/developers/s1ops/)을 먼저 실행하세요. macOS나 Linux에서 Docker를 시작하세요. 빠른 시작에 사용한 폴더에서 터미널을 열고 아래 명령을 실행하세요. OpenSSL이 필요하며 모니터가 연결한 폴더에 파일을 쓸 수 있어야 합니다. 기존 저장소를 업그레이드할 때는 기록을 중지하고 먼저 백업하세요.

최신 Docker에서 BuildKit을 사용해 공개 0.23.0 태그로 Workbench 이미지를 한 번 빌드하세요. 아래 명령은 체크섬으로 소스 커밋을 확인합니다.

```bash
docker build -t s1ops-community:0.23.0 "https://github.com/memtomem/s1ops.git?tag=v0.23.0&checksum=a715f653a8789ceba17c311963646a9dfd093506"
```

빠른 시작에 사용한 폴더에서 모니터를 실행하세요.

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

`http://127.0.0.1:8776/?lang=ko`를 여세요. 사용자 이름은 `s1ops`, 비밀번호는 출력된 경로의 파일 내용입니다. 파일은 공유하지 마세요. Ctrl+C로 종료하면 임시 키가 삭제되고 데이터베이스는 유지됩니다.

## 오답 찾기

1. **데이터 연결 → Python SDK**를 선택하세요. 앞에서 저장한 데이터셋이 보이면 **refunds**를 선택하고 **분석 및 로그**를 여세요.
2. 기준 0.8에서 전체 정확도 75%와 자동 승인 30건 중 오답 0건을 비교하세요. **60–<70%** 막대를 누르면 10건이 보입니다. 트레이스를 열어 원래 예측을 확인하세요.
3. 드릴다운을 해제하고 **최근 1시간**을 선택해 직전 1시간과 비교하세요. **실시간 분석**을 켜면 새 배치가 반영됩니다. 다음 페이지로 이동하거나 막대를 누르면 호출 목록이 고정됩니다.
4. [고객 앱 예제](/ko/developers/s1ops/examples/)를 실행했다면 **app**으로 전환하고 실패만 선택한 뒤 `TIMEOUT`을 검색하세요.

## Python으로 같은 구간 조회하기

처음 기록한 지 1시간 안에 다른 터미널에서 같은 폴더와 SDK 가상 환경을 사용해 실행하세요.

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

**40 0 0**(현재, 직전, 시각 미상)과 **10**이 출력됩니다. 기준은 최초 수집 시각이며 재전송해도 유지됩니다. 1시간이 지났다면 `seconds=0`으로 전체 기간을 조회하세요. 시각이 없는 이전 기록은 전체 기간에만 포함됩니다. 비어 있다면 연결 경로와 데이터셋을 확인하세요. [백업 및 복원](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/MONITOR.md#back-up-and-restore).

## 0.23.0에서 신뢰도 보정 살펴보기

위 모니터는 SQLite를 사용합니다. 정답이 포함된 `records.jsonl` 파일을 읽기 전용 작업 공간으로 열면 개요에서 **신뢰도 보정**과 **자동 분류 시뮬레이터**를 먼저 안내합니다. 신뢰도 보정에서는 모델의 확신과 실제 정답률을 비교합니다. 시뮬레이터에서 복사한 Docker 명령은 호스트 컴퓨터에서 `/data`에 연결한 폴더로 이동해 실행하세요. 별도의 [300건 실습](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/GETTING_STARTED_KO.md)과 [내 데이터로 시작하기](https://github.com/memtomem/s1ops/blob/v0.23.0/docs/YOUR_DATA_KO.md)도 참고하세요.

연결된 가이드나 Workbench에서 복사한 명령에 `ghcr.io/memtomem/s1ops-community:0.23.0`이 있으면 이미지 이름을 `s1ops-community:0.23.0`으로 바꾸세요. 위에서 빌드한 로컬 이미지를 사용할 수 있습니다.
