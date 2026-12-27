# 메모리 테스트 핸들러 3D 동작 시뮬레이터 (Dual Memory Test Handler 3D Operating Simulator)

**Advantest M6242P** · **SEMES STH-5800** 반도체 메모리 패키지 테스트 핸들러의 내부 기계 구조, 열·도킹 아키텍처, 공정 사이클, 그리고 실측 물리 기반 UPH 거동을 브라우저에서 바로 탐색할 수 있는 **Zero-Build 100% 오프라인 호환 3D 웹 시뮬레이터**입니다.

---

## 주요 기능 (Key Features)

### 1. 듀얼 설비 3D 모델 & 나란히 비교 (`M6242P` · `STH-5800` · `Compare`)
- **총 28개 클릭 가능 3D 서브시스템 모듈** (`Advantest M6242P` 14개 + `SEMES STH-5800` 14개), `외관(Normal)` · `내부 투시(Cutaway)` · `분해도(Exploded)` 뷰 모드 지원
- **Advantest M6242P** (`42,200 UPH`, `512P` / SEC 20-F 확장 `768P`, `-10~+100°C ±1.5°C` / 확장 `-40~+125°C` / `-55°C` LN₂ 옵션):
  - **수평 하부 직결 도킹 (Horizontal Bottom-Up Hi-Fix Docking, `CBP N280220`)** + Advantest `T5588 / T5503HS / T5833` 매니퓰레이터
  - **듀얼 독립 언로더 (`UL-1` 양품 주력 + `UL-2` 재검·불량)**, 기계식 **`Set Plate` · `Replace Unit (N Pitch, SH4-913993)` · `Ionizer Kit (SH4-913885)`** *(표준 M6242 로딩부 비전 미탑재; `0.3mm` 비전은 M6245에서 도입)*
  - 전면 **9베이 공용 타이밍벨트 엘리베이터 스토커 (`ST1`–`ST9`, 실물 매니페스트 `GATT10006` 확인)** + 언더데크 **Tray Transfer (`205`) ↔ 전용 Window Set Stage (`306`/`406`)** + **3단(녹·백·적) 시그널 타워** + **후면 `LN2 Inlet` / `Dry Air TH Unit` / `Exit Chamber`**
- **SEMES STH-5800** (`29,000 UPH @ 3BIN 512P`, `-60~+160°C`):
  - **90° 수직 직립형 헤드 도킹 (90° Vertical Plane Docking)** — `Advantest T5833 / T5503` (삼성 SVS 332대 1:1 투입 · SANNER OEM 수직 매니퓰레이터) 및 `Teradyne Magnum VPM` 전환, 후면 90° 직립 512P 소켓 월 + 90° 틸트 캐리어 + 전면→후면 수평 가압 푸셔
  - **Vision Auto-Teaching** — COK 교체·셋업 좌표 학습 전용 소형 카메라 *(양산 고속 로딩 중에는 대기, 기계식 포켓/버퍼 정렬)*
  - 전면 **7베이 공용 벨트 엘리베이터 스태커 (`STK1`–`STK7`) `[동급 추정]`** + `KR101452095B1` / `KR101327454B1` **3-Transfer ↔ 전용 Load/Unload Plate (`70`/`80`)** *(내부 소크·디소크 테스트 트레이 엘리베이터 특허 `KR102568868B1` / `US11892500B2` 별도 반영)*

### 2. 공용 스토커 베이 역할 재할당 (Interactive Modular Stocker Role Reassignment)
- 로더 스토커와 언로더 스토커가 **동일한 공용 타이밍벨트·LM가이드·4점 사이드 클로(Pawl) 수직 엘리베이터 모듈**임을 반영 (스토커는 P&P 직접 픽업 위치가 아니며, Tray Transfer가 전용 Window/Load·Unload Stage로 1매씩 공급)
- 하단 도크 `🗄 스토커` 팝오버 또는 인스펙터에서 `ST1`–`ST9` (9베이) / `STK1`–`STK7` (7베이) 각 베이의 역할(`로더` / `공트레이` / `양품` / `재검` / `불량`) 및 4종 프리셋(`기본 양산` · `양품 집중` · `대량 투입` · `다중 BIN`)을 실시간 전환
- 역할 변경 시 **3D 헤더 플레이트 · 컬러 상태 LED · 승강 방향(`▲ 상승 공급` ↔ `⇅ 버퍼` ↔ `▼ 하강 적재`) · Tray Transfer 경로**가 즉시 동기화

### 3. 고대비 512P 순환 테스트 트레이 & 6대 핵심 구간 3D 상세 확대 팝업
- 로딩 → **정렬 · 피치 변환** → 소크 → 512P 컨택 테스트 → Exit/디소크 → 언로딩 → 하부 빈 트레이 리턴까지 칩 상태 색상이 실시간 변화하는 512P 테스트 트레이 순환 루프
- **6개 독립 인터랙티브 3D 근접 확대 팝업** (`스토커부` · `로딩부` · `테스트 트레이` · `소크/디소크 챔버` · `테스트 사이트 · 도킹` · `언로딩부`)으로 세부 메커니즘 관찰

### 4. 실측 물리 기반 `Test Time + Index Time` 사이클 · UPH 엔진 & 4-Tier 모터·센서 UPEH 분석기
- Max-Plus 병목 모델: $\text{Tact Time} = \max(T_{\text{test}} + T_{\text{index,site}},\; T_{\text{P\&P,512}})$, 기종별 P&P 상한(`M6242P 42.2k` / `STH-5800 3BIN 29k`) 반영
- `⏱ 타이밍` 팝오버에서 **실측 물리 모드 vs 균등 시각화(12s) 모드**, 4종 엔지니어링 프리셋, `Test Time (1~120s)`, 기종별 `Index Time`, `Parallelism (128P / 256P / 512P)`, 병목 분석 바 실시간 조작
- **`⚡ 모터·센서 비교` (4-Tier Before→After UPEH 분석기)**: 10대 핵심 구동·감지 모듈을 `제거 / 현재 / 현존 고급(TRL 9) / 미래 혁신(TRL 5–7)` 4단계로 전환하며 UPEH·수율·재검률·Jam Rate·BOM 변화를 분석하고, **메인 3D 본체 및 6대 상세 팝업의 하드웨어 형상(MagLev 데크·직결 TEC·다구역 피에조·레이저 세정·AI 3D 비전)을 즉시 변형**

### 5. 차세대 혁신 설비 스튜디오 (`🚀 Project HYPER-H1`), 1-Page 임원 PPT & 사양 백과
- **`🚀 혁신 컨셉` (Project HYPER-H1 Studio)**: IEEE/ASME 물리 검증을 거친 4대 혁신 필라(무챔버 하이브리드/2상 ATC · 30~60kN 다구역 피에조·선별 레이저 세정 · 6-DOF MagLev 3BIN 자동분기·128ch 피에조 진공 · Dual-Zone 1.2s 스왑 셀) 라이브 3D 프로토타입 + Max-Plus/OEE 실효 UPEH 계산기 + **`🚀 3D 본체에 미래 혁신 사양 적용`** 원클릭 연동
- **`docs/innovation-1page-ppt.html` (`Project SMART-512X`)**: 브라우저에서 바로 발표·16:9 PDF/PPT 출력 가능한 임원 보고용 1-Page 혁신 과제 슬라이드
- 하단 온도 프리셋(`-40°C` / `25°C` / `85°C` / `125°C` / `150°C`, 전체 `-60°C ~ +160°C`), **`설비 비교표`** 및 **`핸들러 사양 백과`** 모달 제공

---

## 기술 문서 및 심층 검증 도시에 (Technical Docs & Deep Audits)

- [docs/m6242p-spec.md](./docs/m6242p-spec.md) — Advantest M6242P 기술 사양서 및 3D 좌표 설계도
- [docs/sth5800-spec.md](./docs/sth5800-spec.md) — SEMES STH-5800 기술 사양서 및 3D 좌표 설계도
- [docs/memory-handler-basics.md](./docs/memory-handler-basics.md) — 메모리 테스트 핸들러 기본 및 다각적 사양 백과
- [docs/motors-sensors-upeh-spec.md](./docs/motors-sensors-upeh-spec.md) — 10대 모터·센서 4-Tier 업그레이드 & UPEH 정량 분석 사양서
- [docs/deep-audit-m6242.md](./docs/deep-audit-m6242.md) — Advantest M6242/M6243 OSINT·특허·SEC 20-F·매니페스트 심층 감사
- [docs/deep-audit-sth5800.md](./docs/deep-audit-sth5800.md) — SEMES STH-5800 OSINT·특허·삼성 SVS·SANNER·Teradyne 심층 감사
- [docs/deep-audit-papers-physics.md](./docs/deep-audit-papers-physics.md) — IEEE/ASME/JEDEC/SEMI 41편 논문 기반 열·컨택·MagLev·UPEH 물리 보정 감사
- [docs/innovation-1page-ppt.html](./docs/innovation-1page-ppt.html) — **Project SMART-512X** 16:9 임원 발표용 1-Page 혁신 과제 PPT 슬라이드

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
├── docs/                       # 사양서, 3대 심층 감사 도시에, SMART-512X 1-Page PPT
└── src/
    ├── main.js                 # 반응형 simState, Max-Plus 물리 사이클 엔진, 4-Tier 업그레이드/스토커 제어
    ├── scene/SceneManager.js   # WebGLRenderer, 클린룸 조명/PMREM, Raycast, Cutaway/Exploded/Compare
    ├── data/                   # handlerSpecs.js (28개 모듈), mechatronicsCatalog.js (10대 4-Tier 분석)
    ├── models/
    │   ├── shared/materials.js # 공용 PBR/Upgrade 머티리얼 & 캔버스 텍스처(명판·HMI·로드보드·게이지)
    │   ├── m6242p/             # Advantest M6242P 3D 모델 (9베이 스토커 ST1–ST9, 듀얼 언로더, T5588/T5503HS)
    │   └── sth5800/            # SEMES STH-5800 3D 모델 (7베이 스태커, 90° 수직 도킹, 오토티칭 카메라)
    ├── ui/                     # 한국어 클린룸 HUD, 6대 구간 3D 상세+4-Tier 팝업, HYPER-H1 혁신 스튜디오
    └── styles/main.css         # 다크 글래스 클린룸 HMI 스타일시트
```
