# cursor-demo

Node.js 데모 프로젝트와 프론트엔드 교육용 테트리스 골격을 포함합니다.

## Node.js 데모 실행

```bash
node src/index.js
```

## 테트리스 (브라우저) 실행

빌드 도구 없이 브라우저에서 바로 실행할 수 있습니다.

### 방법 1: 파일 직접 열기

1. `tetris/index.html` 파일을 더블클릭하거나 브라우저로 드래그합니다.
2. 게임 보드(10×20), 점수, 시작/재시작 버튼, 조작법 안내가 보이면 성공입니다.

### 방법 2: 로컬 서버 사용 (권장)

일부 브라우저는 `file://` 경로에서 ES Module 로딩을 제한할 수 있습니다. 아래 중 하나를 사용하세요.

**Python이 설치되어 있는 경우**

```bash
cd tetris
python -m http.server 8080
```

브라우저에서 [http://localhost:8080](http://localhost:8080) 을 엽니다.

**Node.js npx 사용**

```bash
npx --yes serve tetris
```

터미널에 표시되는 주소로 접속합니다.

### 조작법

게임 시작 후 키보드로 블록을 조작합니다.

| 키 | 동작 |
|----|------|
| `ArrowLeft` (←) | 왼쪽으로 1칸 이동 |
| `ArrowRight` (→) | 오른쪽으로 1칸 이동 |
| `ArrowDown` (↓) | 아래로 1칸 빠르게 내리기 |
| `ArrowUp` (↑) | 블록 90° 회전 (충돌 시 취소) |
| `Space` | 바닥까지 즉시 낙하 (hard drop) |

모든 조작은 `canMove()` 충돌 판정을 통과할 때만 적용됩니다.

### 점수 규칙

| 삭제 줄 수 | 점수 |
|-----------|------|
| 1줄 | 100 |
| 2줄 | 300 |
| 3줄 | 500 |
| 4줄 (테트리스) | 800 |

### 현재 구현 상태

- 10×20 게임 보드 렌더링
- 7종 테트로미노 (I, O, T, S, Z, J, L)
- 자동 낙하 및 충돌 판정
- 블록 고정 후 줄 삭제 및 점수 반영
- 키보드 이동·회전·soft/hard drop
- 게임 오버 및 재시작

## 릴리스 노트

### v1.0.0

첫 공개 버전으로, Node.js 프로젝트 골격과 기본 실행 엔트리포인트를 추가했습니다.

#### ✨ 기능

- `cursor-demo` npm 패키지 초기 설정 (`package.json`, CommonJS)
- `src/index.js` 엔트리포인트 추가 — 실행 시 `hello cursor` 출력

#### 🧹 기타

- 릴리스 노트용 커밋 수집 스크립트 추가 (`.cursor/skills/release-notes/scripts/collect_commits.sh`)
