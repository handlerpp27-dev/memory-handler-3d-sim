# 메모리 테스트 핸들러 3D 동작 시뮬레이터 (Dual Memory Test Handler 3D Operating Simulator)

**Advantest M6242P** · **SEMES STH-5800** 반도체 메모리 패키지 테스트 핸들러의 내부 기계 구조, 열·도킹 아키텍처, 공정 사이클, 그리고 실측 물리 기반 UPH 거동을 브라우저에서 바로 탐색할 수 있는 **Zero-Build 100% 오프라인 호환 3D 웹 시뮬레이터**입니다.

---

## 주요 기능 (Key Features)

### 1. 듀얼 설비 3D 모델 & 나란히 비교 (`M6242P` · `STH-5800` · `Compare`)
- **총 28개 클릭 가능 3D 서브시스템 모듈** (`Advantest M6242P` 14개 + `SEMES STH-5800` 14개), `외관(Normal)` · `내부 투시(Cutaway)` · `분해도(Exploded)` 뷰 모드 지원
- **Advantest M6242P** (`42,200 UPH`, `512P`, `-10~+100°C ±1.5°C` / 확장 `-40~+125°C`):
  - **수평 하부 직결 도킹 (Horizontal Bottom-Up Hi-Fix Docking)** + Advantest `T5503HS / T5503HS2` 매니퓰레이터
  - **듀얼 독립 언로더 (`Unloader 1` 양품 주력 배출 + `Unloader 2` 재검·불량·다중 BIN)** 병렬 가동 및 2개 언로드 베드
  - 전면 **8베이 공용 수직 엘리베이터 스토커 (`ST1`–`ST8`)**
- **SEMES STH-5800** (`29,000 UPH @ 3BIN 512P`, `-60~+160°C`):
  - **90° 수직 직립형 헤드 도킹 (Vertical Head / Plane Docking)** — `Teradyne Magnum` 및 `Advantest` 직립 테스트 헤드 전환, 후면 90° 직립 512P 소켓 월 + 90° 틸트 트레이 캐리어 + 전면→후면 수평 가압 푸셔
  - **Vision Auto-Teaching** 광학 정렬 브리지 및 실시간 `ΔX / ΔY / Δθ` 오토티칭 데모
  - 전면 **7베이 공용 벨트 엘리베이터 스태커 (`STK1`–`STK7`)** (SEMES 벨트 엘리베이터 특허 `KR102568868B1` / 중앙 공트레이 특허 `KR101327454B1` 반영)

### 2. 공용 스토커 베이 역할 재할당 (Interactive Modular Stocker Role Reassignment)
- 로더 스토커와 언로더 스토커가 **동일한 공용 수직 엘리베이터 하드웨어 모듈**임을 반영
- 하단 도크 `🗄 스토커` 팝오버 또는 인스펙터에서 `ST1`–`ST8` / `STK1`–`STK7` 각 베이의 역할(`로더` / `공트레이` / `양품` / `재검` / `불량`) 및 4종 프리셋(`기본 양산` · `양품 집중` · `대량 투입` · `다중 BIN`)을 실시간 전환
- 역할 변경 시 **3D 헤더 플레이트 · 컬러 상태 LED · 승강 방향(`▲ 상승 공급` ↔ `⇅ 버퍼` ↔ `▼ 하강 적재`) · 상부 피커 분류 경로**가 즉시 동기화

### 3. 고대비 512P 순환 테스트 트레이 & 6대 핵심 구간 3D 상세 확대 팝업
- 로딩 → 비전 정렬 → 소크 → 512P 컨택 테스트 → 디소크 → 언로딩 → 하부 빈 트레이 리턴까지 칩 상태 색상이 실시간 변화하는 512P 테스트 트레이 순환 루프
- **6개 독립 인터랙티브 3D 근접 확대 팝업** (`스토커부` · `로딩부` · `테스트 트레이` · `소크/디소크 챔버` · `테스트 사이트 · 도킹` · `언로딩부`)으로 세부 메커니즘 관찰

### 4. 실측 물리 기반 `Test Time + Index Time` 사이클 · UPH 엔진
- $\text{Tact Time} = \text{Test Time} + \text{Effective Index Time}(T)$, $\text{UPH} = \frac{3600 \times \text{Parallelism}}{\text{Tact Time}}$
- `⏱ 타이밍` 팝오버에서 **실측 물리 모드 vs 균등 시각화(12s) 모드**, 4종 엔지니어링 프리셋(`고속 DRAM 40s` · `3BIN 기준 58s` · `단시간 10s` · `장시간 NAND 90s`), `Test Time (1~120s)`, 기종별 `Index Time (1~15s)`, `Parallelism (128P / 256P / 512P)`, 병목 분석 바 실시간 조작
- `나란히 비교(Compare)` 모드에서 M6242P(`3.7s` 인덱스)와 STH-5800(`5.6s` 인덱스)가 각자의 물리 Tact Time으로 독립 가동하며, `배속 (0.25x ~ 20.0x)` 슬라이더로 타임랩스 재생 속도 조절

### 5. 실제 반도체 업계 테스트 온도 기준 & 사양 백과
- 하단 온도 프리셋: `-40°C` (차량·산업 저온) · `25°C` (상온 RT) · `85°C` (일반 DRAM/NAND 고온) · `125°C` (AEC-Q100 Grade 1) · `150°C` (AEC-Q100 Grade 0), 전체 설비 범위 `-60°C ~ +160°C` (512P 자가 발열 보상 및 Thermal Guardband 마진 가이드 포함)
- **`설비 비교표`** 모달 (M6242P vs STH-5800 + 글로벌 5대 핸들러 비교) 및 **`핸들러 사양 백과`** 5개 탭 모달 제공

---

## 기술 문서 (Technical Documentation)

- [docs/m6242p-spec.md](./docs/m6242p-spec.md) — Advantest M6242P 기술 사양서 및 3D 좌표 설계도
- [docs/sth5800-spec.md](./docs/sth5800-spec.md) — SEMES STH-5800 기술 사양서 및 3D 좌표 설계도
- [docs/memory-handler-basics.md](./docs/memory-handler-basics.md) — 메모리 테스트 핸들러 기본 및 다각적 사양 백과

---

## 빠른 실행 (Quick Start)

본 프로젝트는 **Zero-Build Native ES Modules + Import Map + 로컬 번들 Three.js r170 (`vendor/three/`)** 구조로, Node.js나 빌드 과정 없이 즉시 실행됩니다.

### 1. 로컬 Windows 실행 (Node.js / Python 불필요)
1. 폴더 내 **`start.bat`** 을 더블 클릭하거나 PowerShell에서 실행:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1
   ```
2. 브라우저가 자동으로 `http://127.0.0.1:5880/` 으로 열립니다. (IPv4 + IPv6 `[::1]` 듀얼 스택 지원, 포트 사용 중 시 `5881..5889` 자동 전환)

### 2. Vite 개발 서버 실행 (선택)
```bash
npm install
npm run dev
```

### 3. GitHub Pages 정적 배포 (Static Hosting)
- 모든 에셋과 Import Map(`index.html`)이 상대 경로(`./vendor/three/...`, `./src/...`)로 구성되어 있으며 `.nojekyll`이 포함되어 있어 별도 빌드 파이프라인 없이 즉시 호스팅됩니다.
- GitHub 저장소 **Settings → Pages → Build and deployment → Source: `Deploy from a branch` → Branch: `main` / `/ (root)`** 선택 후 저장하면 `https://<username>.github.io/<repo>/` 에서 바로 동작합니다.

---

## 프로젝트 구조 (Project Structure)

```text
memory-handler-3d-sim/
├── index.html                  # 진입 HTML (Native ES Module + Import Map)
├── serve.ps1 / start.bat       # Windows PowerShell 무설치 로컬 HTTP 서버
├── package.json / vite.config.js
├── vendor/three/               # 오프라인 번들 Three.js r170 + OrbitControls + RoundedBoxGeometry
├── docs/                       # M6242P · STH-5800 · 핸들러 사양 백과 마크다운 문서
└── src/
    ├── main.js                 # 반응형 simState, 물리 Test+Index 사이클 엔진, 스토커 역할 제어
    ├── scene/SceneManager.js   # WebGLRenderer, 클린룸 조명/PMREM, Raycast, Cutaway/Exploded/Compare
    ├── data/handlerSpecs.js    # 기종 사양, 28개 모듈 카탈로그, 타이밍/스토커 프리셋, 사양 백과
    ├── models/
    │   ├── shared/materials.js # 공용 PBR 머티리얼 & 캔버스 텍스처(명판·HMI·로드보드·게이지)
    │   ├── m6242p/             # Advantest M6242P 3D 모델 (8베이 스토커, 듀얼 언로더, T5503HS 도킹)
    │   └── sth5800/            # SEMES STH-5800 3D 모델 (7베이 스태커, 90° 수직 도킹, 비전 오토티칭)
    ├── ui/                     # 한국어 클린룸 HUD, 비교표/백과 모달, 6대 구간 3D 상세 팝업
    └── styles/main.css         # 다크 글래스 클린룸 HMI 스타일시트
```
