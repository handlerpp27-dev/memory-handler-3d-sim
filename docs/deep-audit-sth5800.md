# SEMES STH-5800 메모리 패키지 테스트 핸들러 — 심층 다중출처(OSINT·특허·논문·팹공시) 감사 및 시뮬레이터 불일치 수정 명세서

> **작성 기준 및 검증 라벨 원칙**: 본 보고서는 세메스(SEMES / 구 세크론 SECRON) 공식 자료, 미국·한국 공개/등록 특허(USPTO / KIPRIS / Google Patents / Justia Patents), 국내 공학 학술논문(대한기계학회·대한전기학회·대한전자공학회·한국산학기술학회 등), 테스터·매니퓰레이터 파트너 공식 기술문서(Advantest, Teradyne, SANNER, Reid-Ashman), 삼성전자 베트남 반도체 후공정(SVS) 환경허가 공시 보도 등 1차 출처를 교차 검증하고, 이를 현재 3D 시뮬레이터 코드베이스(`src/data/handlerSpecs.js`, `src/models/sth5800/*.js`, `src/ui/detailScenes/*.js`, `docs/sth5800-spec.md`, `docs/sth5800-osint-verified.md`)와 전수 대조한 감사 결과입니다.
>
> 모든 기술 사실에는 아래 두 가지 출처 등급을 명시합니다:
> - **`[공식/특허/논문 확인]`**: 제조사 공식 사이트, 등록/공개 특허(특허번호·발명자·청구항 확인), 동료심사 학술논문, OEM 파트너 공식 페이지, 정부·언론 공시에서 직접 검증된 1차 사실.
> - **`[동급 추정]`**: STH-5800 개별 카탈로그가 대외비로 미공개한 항목에 대해 형제 모델(STH-5700F/5600/5350), 세메스 특허 실시예, 삼성 메모리 후공정 동급 512P 수직 도킹 핸들러(Techwing TW3xx/TW512 등) 표준 공학을 근거로 합리 추정한 값.

---

## 0. 핵심 감사 결론 (Executive Audit Findings)

1. **STH-5800 공식 확정 제원 vs 순수 미공개 항목의 엄격 분리**:
   - `[공식/특허/논문 확인]` 출시일(**2020년 12월**, `SEMPRO PRIME` 동시 출시), 대상(**Memory Package**), 생산성(**`29,000 UPH @ 3BIN, 512P`**), 온도 범위(**`-60°C ~ +160°C`**), **Vision Auto-Teaching**, **Vertical Head Docking System**, 호환 ATE(**Advantest, Teradyne**), 실양산 1:1 투입 검증(**삼성 베트남 SVS 공장 `STH5800` 332대 + `Advantest T5833` 332대**), OEM 매니퓰레이터 제조사(**㈜새너 SANNER — `Vertical Manipulator (STH-5800 / Advantest T5833·T5503 Docking用)`**), 테라다인 공식 수직 평면 도킹 계보(**Teradyne Vertical Plane Manipulator + TIU/DSA for Secron `STH5600`**).
   - `[동급 추정]` 외형 치수(`3.60×2.20×1.90 m`), 중량(`2.4~2.8 t`), 전면 스토커 정확 베이 수(`7 베이`), 베이당 적재 매수(`20~30매`), 정확한 갠트리/피커 대수(`32×2 = 64`), Zero-test-time 인덱스 타임(`5.6 s`), 챔버 온도 정밀도(`±1.0~1.5°C`), 소크/디소크 슬롯 매수(`6단`)는 모두 **공식 미공개**이며 추정치로 명시되어야 합니다.

2. **시뮬레이터에서 발견된 치명적 기계·물리·문서 불일치 TOP 7**:
   - **(불일치 #1 — Tray Transfer 경로 오류 / 심각도: 상)**: 세메스 특허(`KR101327454B1`, `KR101452095B1`, `KR100815131B1`)에서 **Tray Transfer는 고객 트레이(C-Tray)를 `Stocker ↔ Working Stage(Load Plate / Unload Plate / Set Plate / 언로딩 안착부) ↔ Empty Stacker` 사이로 이송**하며, 피커는 Working Stage에 정밀 클램핑된 트레이에서 칩을 집습니다. 반면 현재 `loadingHandling.js`에는 Working Stage(Load/Unload Plate)가 없고, 32-피커 헤드가 전면 스토커 캐비닛 깊은 내부(`Z=+0.75`)로 직접 `0.44m` 하강 픽업하며, 셔틀 암이 스토커 칸막이 벽을 뚫고 **Stocker ↔ Stocker**로 직선 이동합니다.
   - **(불일치 #2 — UPH 물리 모델 및 3BIN 병목 왜곡 / 심각도: 상)**: `STH-5700F`(`40,000 UPH @ 1BIN, 512P` → 트레이당 `46.08 s`) 대비 `STH-5800`(`29,000 UPH @ 3BIN, 512P` → 트레이당 `63.56 s`)의 27.5% UPH 차이는 **3BIN 다중 정차 언로더 소팅 시간 병목** 때문입니다. 그러나 `handlerSpecs.js`의 `TIMING_PRESETS`는 이를 `Test Time 40s → 58s` 변화와 미공개 추정치 `Index Time 5.6s`로 치환했으며, 단시간(`10s`) 프리셋에서는 물리적으로 불가능한 `~118,154 UPH`가 산출됩니다(P&P Sorting Ceiling 미적용).
   - **(불일치 #3 — Test Tray 90° 회전·셔틀·소크랙 3D 충돌 및 비동기 / 심각도: 상)**: `carrierVision.js`의 순환 테스트 트레이 7매가 `Z=-0.42, Y=1.165`에서 `thermalTestChambers.js`의 소크/디소크 랙 내 정적 버퍼 트레이 5매와 **직접 관통 충돌**하고, 에어락 셔터(`X=±0.565`) 통과 중 사선 틸팅하며, 테스트 사이트 내부 `flipperArm`의 회전 타이밍(`stage 4~5`)이 순환 트레이의 연속 스플라인 틸트와 **비동기**입니다.
   - **(불일치 #4 — 특허 `KR101877667B1` 오인용 및 미검증 특허번호 잔존 / 심각도: 중상)**: `handlerSpecs.js`와 `sth5800-osint-verified.md`가 `KR101877667B1`(*반도체 패키지 테스트 방법*, 곽수만·정현채·김진국)을 주로 *90° 수직 도킹* 근거로 인용했으나, 본 특허의 실제 핵심 청구항은 **테스트 중 각 패키지 개별 온도 편차 기반 푸셔 유닛 개별 히터 폐루프 제어**입니다. 또한 `US11448694B2`는 Google Patents에서 미조회되며, 실검증 최신 세메스 미국 특허인 **`US11892500B2` (`US20230010924A1`)**, **`US20220065920A1`**, **`US20200206172A1`** 및 삼성 **`US10471606B2`**로 보강·교체해야 합니다.
   - **(불일치 #5 — 테스터 명판 및 도킹 모델 불일치 / 심각도: 중)**: `materials.js`의 `createTesterBrandTexture('advantest')`가 STH-5800 후면 수직 테스터 헤드에도 **`T5503HS2`**를 고정 출력합니다. 실제 검증된 STH-5800 주력 1:1 매칭 테스터는 **`Advantest T5833`**(삼성 SVS 332대 1:1 투입 + SANNER OEM Vertical Manipulator 대응 모델 `T5833 / T5503`)입니다.
   - **(불일치 #6 — `docs/sth5800-spec.md` 및 `handlerSpecs.js` 내부 자기모순 / 심각도: 중)**: `docs/sth5800-spec.md`는 여전히 구버전 **하부 수평 도킹(`Y:0.22..0.86`, 상부 푸셔 `-Y` 하강)**과 **8~16노즐 피커**를 기술하여 현재 3D 모델(`90° 후면 수직 도킹`, `32노즐×2 = 64`)과 정면 충돌합니다. 또한 `handlerSpecs.js`는 `sth5800-output-unloader`의 추정치(7베이·벨트 엘리베이터)에 `provenance: '공식 확인'`을 과대 표기했고, 온도 균일도 역시 `handlerSpecs.js`(`±1.5°C`)와 `detailScenes/soakScene.js`(`±1.0°C`) 간 모순이 있습니다.
   - **(불일치 #7 — Bottom-Up 비전 스테이션 공간 간섭 및 Detail 3D 좌우 반전 / 심각도: 중)**: `carrierVision.js`의 `bottomVisionLeft/Right`(`Z=+0.56..+0.72, Y=0.994..1.096`)가 전면 스토커 상부 후면부(`Z=+0.62..+0.74`)와 Z축 근접/중첩되며, `detailScenes/unloadingScene.js`는 디소크 출구(`+X`)→BIN 스토커(`-X`)로 배치되어 메인 3D 모델의 우측 확장형 언로더 레이아웃과 좌우 방향 감각이 혼선을 일으킵니다.

---

## 1. 전면 스토커(Front Stocker) 및 고객 트레이 이송(Tray Transfer) 아키텍처

### 1.1 전면 스토커 구성 및 베이 수 검증

| 항목 | 검증 내용 | 출처 등급 | 1차 근거 |
|---|---|---|---|
| **STH-5800 스토커 총 베이 수** | 세메스 공식 카탈로그 및 보도자료에 **미공개** (최소 `3BIN` 분류 및 C-Tray 물류 자동화만 확정) | `[공식/특허/논문 확인]` | `semes.com`, `semirai.com`, `all.biz` (STH-5600/5350 C-Tray 자동화) |
| **특허상 스태커 기능 분할** | ① 검사 전 C-Tray **로딩 스태커(제1 스태커)**, ② 빈 트레이 **엠프티 스태커(제2 스태커)**, ③ 등급별(BIN별) **복수 언로딩 스태커(제3~제6 스태커)** 구성 | `[공식/특허/논문 확인]` | `KR101327454B1`, `KR101452095B1` (김응수·권세민, 세메스, 2014 등록), `KR100815131B1` (세크론/세메스, 2008 등록) |
| **전면 7베이 모듈러 구성 (`STK1–STK7`)** | Load 2 + 중앙 Empty 1 + 3BIN Unload 4(Pass×2, Retest×1, Fail×1) · 베이당 JEDEC 20~30매 | `[동급 추정]` | 특허 제1~제6+ 스태커 토폴로지 및 동급 512P 메모리 핸들러(6~8베이 전면 스태커) 표준 |

### 1.2 엘리베이터 구동 메커니즘: 벨트/체인 권선형 + 회전 보정 체결부 (`US11892500B2` / `US20230010924A1`)

- **`[공식/특허/논문 확인]` 세메스 최신 트레이 엘리베이터 특허**:
  - **미국 등록/공개**: **`US11892500B2` / `US20230010924A1`** (*Elevator Unit for Transferring Tray and Test Handler Including Same*, 출원인: **SEMES Co., Ltd.**, 발명자: **Jin Ho Kang, Joo Hyun Seo**, 출원일: 2022-07-05, 공개일: 2023-01-12).
  - **한국 우선권 등록특허**: **`KR102568868B1`**.
  - **핵심 기계 구조**:
    1. 수직 높이 방향으로 이격 배치된 복수의 **트레이 가이드 블록(Tray Guide Block)**이 트레이를 지지·승강.
    2. 모터 구동 **권선 전동 부재(Wrapping Connector Driving Member — 타이밍 벨트, 체인 또는 와이어)**를 사용하여 볼스크류(Advantest M6242P 계열) 대비 고속·저소음·장스트로크 승강 구현.
    3. 가이드 블록 측면에 고정된 **고정 체결부(Fixed Fastener)**와, 벨트/체인 전동 부재에 연결되며 고정 체결부에 **회전 가능하게(Rotatably Coupled) 결합된 보정 체결부(Corrective/Compensation Fastener)**를 구비.
    4. **동작 원리**: 고속 승강 시 좌우 벨트 장력 불균형·기계 공차·열팽창으로 인한 편심 하중이 발생하면 보정 체결부가 고정 체결부를 중심으로 미세 회전(Pivot)하며 승강력 벡터를 자가 보정하여 트레이 틸팅·끼임(Jam)·낙하를 방지.
- **`[동급 추정]` 스태커 트레이 적재/분리 보조 기구**:
  - 전면 고객 트레이 스태커에서는 하부 승강 테이블(Lift Table / Fork)이 스택 전체를 지지해 상단으로 밀어 올리거나(Load), 상단 **측면 클램핑 래치(Side Clamping Latches / 분리 후크)**가 최상단 트레이만 유지/해제하여 1매씩 정확히 분리·적층하는 리프트 테이블 + 클램프 병용 구조를 사용합니다.

### 1.3 정확한 고객 트레이 이송 경로: `Stocker ↔ Working Stage ↔ Empty Stacker` (NOT `Stocker ↔ Stocker`!)

- **`[공식/특허/논문 확인]` 세메스 트레이 이송 특허 3부작 교차 검증**:
  - **`KR101327454B1`** (*테스트 핸들러용 트레이 이송장치 및 이를 이용한 트레이이송방법*, 세메스, 2007 출원 / 2013 등록):
    - **구성**: 로딩부 + **엠프티 스태커(빈 트레이 적재부)** + **언로딩 안착부(Working Stage)** + **언로딩 적재부(등급별 복수 스태커)** + **제1 언로딩암** + **제2 언로딩암**.
    - **경로**:
      - `제1 언로딩암`: **엠프티 스태커**에서 빈 고객 트레이를 픽업하여 **언로딩 안착부(Unload Working Stage)**에 공급.
      - 언로딩 피커가 테스트 완료 패키지를 언로딩 안착부의 빈 고객 트레이에 모두 적재(만재)하면, 언로딩 안착부가 하강.
      - `제2 언로딩암`: 만재된 고객 트레이를 **언로딩 안착부**에서 회수하여 **등급별(BIN1/BIN2/BIN3) 언로딩 스태커**로 이송·적재.
  - **`KR101452095B1`** (*트레이 이송 장치*, 세메스, 발명자 김응수·권세민, 출원 2013-03-27 / 등록 2014-10-17):
    - **구성**: 검사 전 트레이 스태커(제1) · 빈 트레이 스태커(제2) · 검사 완료 분류 스태커(제3~제6) + **로드 플레이트(Load Plate)** 및 **언로드 플레이트(Unload Plate)** + 공용 리니어 가이드 레일 위를 독립 주행하는 **복수의 트레이 트랜스퍼(제1·제2·제3 트랜스퍼)**.
    - **핵심**: Tray Transfer는 **Stocker ↔ Stocker로 직접 옮기는 장치가 아니라**, **`Load Stocker → Load Plate(Working Stage) → (칩 소진 후 빈 트레이) → Empty Stacker`** 및 **`Empty Stacker → Unload Plate(Working Stage) → (분류 적재 완료 후) → BIN Unload Stocker`** 경로로 고객 트레이를 스테이징·순환시킵니다.
  - **`KR100815131B1`** (*트레이 로딩/언로딩장치 및 이를 포함하는 테스트 핸들러*, 세크론/세메스, 2008 등록) & **`KR20190047899A`** (*트레이 수납 버퍼 및 이를 구비하는 트레이 이송 장치*, 세메스):
    - 로딩/언로딩 Working Stage(Set Plate / 안착부)에는 **외곽 직각 정렬 스토퍼 및 클램프**가 설치되어, C-Tray가 정밀 위치(`±0.1 mm` 이내)에 고정된 상태에서만 Input/Output Picker가 패키지를 픽앤플레이스합니다.

```text
[세메스 특허(KR101327454B1 · KR101452095B1) 기준 실제 고객 트레이 물류 경로]

  (전면 하부 스토커 열)             (전면 중상부 Working Stage / 안착 데크)        (상부 피커 작업 영역)
  ┌──────────────────┐  Tray Transfer  ┌─────────────────────────┐  Input Picker  ┌──────────────────┐
  │ Load Stocker     │ ──────────────▶ │ Load Plate / Set Plate  │ ─────────────▶ │ 512P Test Tray   │
  │ (STK1, STK2)     │                 │ (C-Tray Adjust 클램핑)  │  (칩 추출)     │ (Loading Zone)   │
  └──────────────────┘                 └───────────┬─────────────┘                └──────────────────┘
                                                   │ (칩 전량 소진 = Empty C-Tray)
                                                   ▼ Tray Transfer
                                       ┌─────────────────────────┐
                                       │ Empty Stacker (STK3)    │
                                       │ (공트레이 순환 버퍼)     │
                                       └───────────┬─────────────┘
                                                   │ 제1 언로딩암 (Empty 공급)
                                                   ▼
  ┌──────────────────┐  제2 언로딩암   ┌─────────────────────────┐  Output Picker ┌──────────────────┐
  │ BIN1/2/3 Stocker │ ◀────────────── │ Unload Plate(언로딩안착)│ ◀───────────── │ 512P Test Tray   │
  │ (STK4~STK7)      │  (만재 회수)    │ (BIN별 고객트레이 스테이지)│  (3BIN 분류)  │ (Unloading Zone) │
  └──────────────────┘                 └─────────────────────────┘                └──────────────────┘
```

---

## 2. 로딩/언로딩 피커 로봇(Picker Robots), 듀얼 비전 오토티칭 및 3BIN 소팅 물리

### 2.1 피커 갠트리 폼팩터, 노즐 수량(32 vs 64) 및 가변 피치(Variable Pitch)

- **`[공식/특허/논문 확인]`**:
  - **형제기 `STH-5600` 공식 사양(`all.biz`)**: **`High Speed Multi Pick & Place (64 Picker)`**, Double Device Detect 확인.
  - **세메스/세크론 멀티 피커 특허군**:
    - **`KR101713031B1`** (*테스트핸들러용 픽앤플레이스장치*): 고객 트레이, 얼라이너/버퍼, 테스트 트레이 사이를 고속 왕복하는 다축 픽앤플레이스 장치.
    - **`KR101034343B1`** (*테스트 핸들러의 반도체 디바이스를 이송하는 멀티 가변형 픽커 장치*) & **`KR100901395B1`** (*테스트 핸들러의 버퍼 트레이 피치를 조절하는 방법 및 장치*, 세크론) & **`KR20160144701A`** (*반도체 칩을 픽업하기 위한 피커*, 세메스): JEDEC C-Tray의 좁은 포켓 피치와 512P Test Tray 인서트의 넓은 피치 간 편차를 **시저 링크(Pantograph) / 리드스크류 / 독립 슬라이더 레일**로 이동 중 실시간 보정.
    - **`KR101525462B1`** (*반도체 테스트를 위한 핸들러의 픽커 검사장치*, 세메스) & **`KR102548361B1`** (*피커 상태 진단 장치 및 이를 구비하는 반도체 소자 이송 시스템*, 세메스): 복수 피커 간 피치 오차, 노즐 패드 평탄도(Coplanarity), 진동량 및 **개별 노즐 진공압** 실시간 진단.
    - **삼성전자 `US10471606B2`** (*Transfer unit of test handler and method of operating the same*): 베이스 프레임 + **플로팅 어셈블리(충격·오차 흡수)** + 고속 암 구조.
  - **국내 학술논문**: **김영춘 외**, *「반도체 테스트 핸들러 픽커 검사장비 프레임에 대한 구조 및 피로해석」* (한국산학기술학회논문지, CATIA/ANSYS 기반 고속 픽커 반복 피로 하중 해석).
- **`[동급 추정]` STH-5800 갠트리·노즐 구성**:
  - STH-5800의 정확한 피커 매트릭스 수치는 미공개이나, **직교형 듀얼 리니어 모터 갠트리(Input 1기 + Output 1기)**에 각 **`4×8 = 32` 가변 피치 독립 Z-플런저 진공 노즐 헤드(합계 64 피커)**를 장착한 구성은 전세대 `STH-5600 (64 Picker)` 및 512P(`16×32 = 512`, 즉 32-피커 기준 `16 스트로크/트레이`)와 완벽히 정수배 정합됩니다.
  - 단, 각 32개 노즐은 **개별 솔레노이드 밸브(SMC 16채널×2 뱅크) + 개별 진공 센서 + 독립 Z축 선택 해제(Selective Drop)**를 지원해야 3BIN 혼합 분류가 가능합니다.

### 2.2 듀얼 비전 오토티칭(Vision Auto-Teaching) 카메라 배치 및 동작 원리

- **`[공식/특허/논문 확인]`**:
  - **공식 사양**: STH-5800 및 STH-5700F 모두 **비전 응용 오토 티칭(Vision Auto-Teaching)**을 핵심 대표 기능으로 공식 명시 (`semes.com`, `semirai.com`, `komachine.com`).
  - **세메스 비전·티칭 특허군**:
    - **`KR101525462B1`** (세메스, 픽커 검사장치): 핸들러 내부/검사 스테이션에 장착된 **상향식(Bottom-Up) 비전 카메라**가 피커 하단 노즐 팁 및 흡착 소자의 2D 좌표·회전 오차·피치 간격을 촬영해 제어부로 피드백.
    - **`KR101210303B1`** (반도체 소자 위치 보정 방법 및 이송 장치) & **`KR102041182B1`** (반도체 패키지의 검사 방법, 세메스): 비전 촬영으로 패키지의 ΔX, ΔY, Δθ 오차를 실시간 보정해 테스트 트레이 포켓에 정밀 안착.
    - **`KR101076741B1`** (테스트 핸들러의 반도체 소자 비전검사 시스템 및 그 방법, 세메스): 셔틀 지그 구조와 연계된 비전 검사.
    - **`KR101132141B1` / `KR101842114B1` / `KR101964964B1`** (비전 기반 로봇 자동 티칭 및 티칭 지그) & **`KR20200121188A`** (핸드 티칭 기능 구비 테스트 핸들러): 피커 헤드 또는 스테이지에 장착된 **하향식(Top-Down) 카메라**가 트레이 기준 마크(Fiducial), 포켓 중심, 티칭 지그를 스캔해 픽셀-마이크로미터 변환비와 직교도·기준 좌표를 자동 교정(COK 교체 후 수동 티칭 시간 대폭 단축).
- **`[동급 추정]` 권장 듀얼 비전 배치**:
  1. **하부 상향식(Deck-Mounted Bottom-Up) 고정 카메라 2개소**: Input/Output Working Stage와 Test Tray 사이 이송 경로 상에 매립, 32-피커가 비행 통과(On-the-Fly)할 때 BGA 솔더볼·패키지 외곽 ΔX/ΔY/Δθ 및 Double Device 검사.
  2. **헤드 탑재 하향식(Head-Mounted Top-Down) 카메라 + 레이저 포드**: 피커 헤드 측면에 장착되어 C-Tray·Test Tray·포켓 기준 마크를 자동 스캔해 Auto-Teaching 좌표 학습 수행.
  3. *(주의)* 중앙 고정형 탑다운 브리지는 Test Tray 표면 안착/Pin-1/래치 최종 검증(Post-Load Vision) 역할로 명확히 구분하여 표기해야 합니다.

### 2.3 3BIN 분류 물리 및 UPH 병목 분석 (`29,000 UPH @ 3BIN` vs `STH-5700F 40,000 UPH @ 1BIN`)

- **`[공식/특허/논문 확인]` 공식 생산성 지표 교차 대조**:

| 모델 | 동시 테스트 | BIN 조건 | 공식 최대 UPH | 512P 트레이당 평균 사이클 타임 ($T_{\text{cycle}} = \frac{3600 \times 512}{\text{UPH}}$) | 비고 |
|---|---|---|---|---|---|
| **STH-5600** | 256P | 1BIN | 40,000 ~ 41,000 UPH | `22.48 ~ 23.04 s` (256P 기준) | `64 Picker` 멀티 P&P (`all.biz`) |
| **STH-5700F** | 512P | **1BIN** | **40,000 UPH** | **`46.08 s`** (512P 기준) | `-40~+125°C` (`komachine.com`) |
| **STH-5800** | 512P | **3BIN** | **29,000 UPH** | **`63.56 s`** (512P 기준) | `-60~+160°C` (`semes.com`, `semirai.com`) |

- **3BIN 분류 시 UPH가 40k → 29k(`-27.5%`, `+17.48 s/tray`)로 하락하는 물리적 메커니즘 `[동급 추정]`**:
  - **1BIN 조건**: 32-피커 언로더가 512P 테스트 트레이에서 32개를 일괄 흡착 → BIN1(Pass) Unload Plate로 1회 이동 → 32개 동시 드롭 (`16회 왕복/트레이`). `16 trips × ~2.88 s/trip ≈ 46.1 s/tray → ~40,000 UPH`.
  - **3BIN 조건**: 하나의 32개 배치(Batch) 안에 `BIN1(Pass) + BIN2(Retest) + BIN3(Fail)` 소자가 혼재하므로, 언로더 헤드가:
    1. `Unload Stage(BIN1)`로 이동해 Pass 노즐만 선택적 하강·진공 해제 →
    2. `Unload Stage(BIN2)`로 추가 횡이동해 Retest 노즐만 선택적 드롭 →
    3. `Unload Stage(BIN3)`로 추가 이동해 Fail 노즐 드롭(또는 정렬 버퍼 스테이지 경유 재수집) 후 Test Tray로 복귀.
  - 이 다중 정차(Multi-Stop Selective Drop) 오버헤드(`+1.09 s/trip × 16 trips ≈ +17.5 s/tray`)가 **언로더 P&P 사이클 타임 상한($T_{\text{handler,P\&P}}$)**을 `~63.6 s/tray`로 끌어올립니다.
  - 따라서 실제 512P 핸들러의 유효 UPH는 단순 테스터 수식이 아니라 **핸들러 P&P 상한과 테스터 사이클의 최댓값(Bottleneck)**으로 지배됩니다:
    $$\text{UPH}_{\text{eff}} = \frac{3600 \times P}{\max\Big(T_{\text{test}} + T_{\text{index}},\; T_{\text{handler,P\&P}}(\text{BIN})\Big)}$$
    여기서 `STH-5800` 기준 $P=512$, $T_{\text{handler,P\&P}}(\text{3BIN}) \approx 63.56\text{ s}$ (`29,000 UPH` 천장), $T_{\text{handler,P\&P}}(\text{1BIN}) \approx 46.08\text{ s}$ (`40,000 UPH` 천장)입니다.

---

## 3. 테스트 트레이 순환 루프(Test Tray Loop) 및 90° 수직 전환(Flip/Tilt) 메커니즘

### 3.1 수평 로딩 ↔ 90° 수직 테스트 사이트 ↔ 수평 언로딩의 정확한 전환 시점 분석

- **`[공식/특허/논문 확인]` 세메스·국내 사이드 도킹 핸들러 특허 교차 분석**:
  1. **`KR20080088897A` (출원번호 `KR10-2007-0025176`, 세메스/세크론)** — *테스트 핸들러 및 이를 이용한 테스트 트레이 이송 방법*:
     - 수평으로 로딩된 테스트 트레이를 **트레이 반전/틸팅 수단(회전 전환 장치)**을 통해 **수직 방향(90° 직립)으로 전환**하여 챔버/테스트부로 이송·테스트하고, 테스트 후 다시 수평 상태로 복귀시켜 언로딩하는 기본 사이클 개시.
  2. **`US20220065920A1` (SEMES Co., Ltd., 발명자 Jun Seok Lee)** — *Chamber Module and Test Handler Including the Same*:
     - **소크 챔버(Soak Chamber)** 내부에 **수직으로 연장된 가이드 부재(Vertically-aligned Guide Member)**, 트레이를 수직 승강시키는 **승강 부재(Elevating Member)**, 그리고 가이드 부재 자체의 온도를 조절하는 **가이드 온도 조절부(Temperature-Adjusting Part)** 및 표면 처리층을 명시.
     - 이어서 소크 챔버에 연결된 **테스트 챔버(Test Chamber)**, 그리고 테스트 챔버에 연결되어 테스트 완료 패키지를 상온으로 복귀시키는 **디소크 챔버(De-soak Chamber)**의 3단 직렬 챔버 구조를 청구.
  3. **`KR101373489B1`** (*테스트 핸들러*, 세메스, 2012 출원 / 2014 등록) & **국내 사이드 도킹(Side-Docking) 핸들러 자세변환 특허(테크윙 등)**:
     - 사이드 도킹(90° 수직 헤드 도킹) 핸들러에서는 풋프린트 절감을 위해 다음 두 가지 기구 토폴로지가 실존합니다:
       - **토폴로지 A (소크 직전/입구 90° 틸트 → 수직 소크 → 수직 테스트 → 수직 디소크 → 출구 90° 복귀)**: 로딩 후 익스체인지(Exchange/Turn) 유닛 또는 소크 입구에서 90° 수직으로 세운 뒤, 소크·테스트·디소크 챔버 전체를 트레이가 **수직 직립 자세**로 통과하며, 디소크 출구에서 다시 수평으로 눕혀 언로딩. (풋프린트 최소화, 한국 사이드 도킹 512P 메모리 핸들러에서 널리 채택.)
       - **토폴로지 B (수평 다단 소크 엘리베이터 → 소크 출구/테스트 진입 시 90° 틸트 → 수직 테스트 → 90° 복귀 → 수평 디소크 엘리베이터)**: `US20220065920A1`의 수직 승강 소크 엘리베이터 구조와 부합하며, 소크 중에는 수평 다단 적재로 안정성을 확보하고, **테스트 챔버 진입 직전 경계(Exchange/Flipper 모듈)에서 90° 직립 전환**하여 수직 소켓 월에 도킹한 뒤 다시 수평 복귀해 디소크 엘리베이터로 진입.
  4. **`KR100693766B1`** (*테스트 트레이 및 테스트 트레이 인서트의 래치 개폐시스템*, 세메스) & **`KR102037924B1`** (*테스트 핸들러용 테스트 트레이*, 세메스, 2013 출원 / 2019 등록):
     - 테스트 트레이가 90° 수직으로 세워질 때 BGA 패키지가 중력으로 이탈하지 않도록 **토글·스프링 탄발력 기반 회전 래치(Retention Latch)**가 인서트 양측에서 패키지를 견고히 파지하며, 로딩/언로딩 스테이션 하부의 **래치 오프너(Latch Opener)**가 작동할 때만 개방됩니다.

### 3.2 좌→우 vs 우→좌 순환 레이아웃

- **`[동급 추정]` 표준 좌→우(Left-to-Right) 폐루프 레이아웃**:
  - 전면 좌측(`-X`) 로딩 존 → 좌후면 소크 챔버(`Soak`) → 중앙 후면 90° 수직 테스트 사이트(`Test Site`) → 우후면 디소크 챔버(`Desoak`) → 전면 우측(`+X`) 언로딩 존 → 전면 하부 빈 테스트 트레이 리턴 컨베이어(`+X → -X`)의 폐루프(Closed-Loop) 구조는 국내 메모리 핸들러 표준 흐름과 일치합니다.
  - **핵심 기계 제약**: 토폴로지 B를 채택한 현 시뮬레이터에서는 **에어락 셔터(`X=±0.565`) 통과 구간에서는 트레이가 완전히 수평(`rotX = 0`)이어야 하며**, 테스트 사이트 내부 중앙 진입 완료 후 **Flipper/Exchange 기구와 동기화되어 제자리에서 `0° → -90°` 직립**한 뒤, 푸셔 가압이 완료되고 후퇴하면 다시 `-90° → 0°` 수평 복귀 후 우측 에어락을 통과해야 물리적 간섭이 없습니다. (또는 토폴로지 A를 채택할 경우 소크·디소크 랙 자체를 수직 슬롯 랙으로 구성해야 합니다.)

---

## 4. 초광대역 열챔버(-60°C ~ +160°C) 및 90° 수직 헤드 도킹 시스템

### 4.1 초광대역 Tri-Temp 챔버(-60°C ~ +160°C), LN2/히터/에어커튼/제상 설계

| 구성 요소 | 기술 사양 및 특허·논문 검증 내용 | 출처 등급 | 1차 근거 |
|---|---|---|---|
| **공식 온도 범위** | **`-60°C ~ +160°C`** (전세대 `STH-5700F` `-40°C ~ +125°C` 대비 저온 `-20°C`, 고온 `+35°C` 확장 — 차량용 AEC-Q100 Grade 0 `-40~+150°C` 및 MIL-STD `-55~+125°C` 실측 시 512P 자가발열 보상 가드밴드 확보) | `[공식/특허/논문 확인]` | `semes.com`, `semirai.com`, `komachine.com` |
| **개별 푸셔 히터 편차 제어** | 테스트 중 각 반도체 패키지의 실시간 온도 정보를 수신해 **전체 평균 온도와의 편차**에 따라 각 **푸셔 유닛의 개별 히터 출력을 독립 피드백 제어**하여 512P 사이트 간 온도 불균형 해소 | `[공식/특허/논문 확인]` | **`KR101877667B1`** (세메스, 곽수만·정현채·김진국, 만료 2037-02-28) |
| **소크 가이드 온도 제어** | 소크 챔버 내 수직 가이드 부재에 **전용 온도 조절부 및 표면 처리층**을 적용해 `-60°C~+160°C` 열변형·결빙 고착 방지 | `[공식/특허/논문 확인]` | **`US20220065920A1`** (세메스, Jun Seok Lee) |
| **급속 온도 변환 & 디소크 회복** | 급속 온도 변환 챔버 구조(`KR102065972B1`) 및 테스트 완료 후 **온도 조절 플레이트 기반 1·2차 급속 상온 회복/디소크 모듈**(`KR102662419B1`)로 복온 시간 단축 | `[공식/특허/논문 확인]` | **`KR102065972B1`** (2020 등록), **`KR102662419B1`** (2024 등록), `KR102185035B1`, `KR102202079B1` |
| **다중 측정점 열유동·온도 제어 논문** | 히터 분할 제어 및 LQG 최적 온도 제어기로 테스트 챔버 측정점 간 온도 편차 저감, CFD 열유동 해석 기반 대류 배플 설계 | `[공식/특허/논문 확인]` | 조수영 외 (*전기학회논문지*), 김재용 외 (*전자공학회논문지*) |
| **LN2 냉각·에어커튼·제상(Defrost)** | 영하 운전 시 LN2 직접 기화/열교환 냉각 + 이슬점 `-65°C` 이하 초건조 CDA/GN2 양압 퍼지 및 입출구 **에어커튼(Air Curtain)**으로 외부 습기 유입·성에(Frost) 차단, 디소크 챔버 내 단계적 가온 제상 | `[공식/특허/논문 확인]` (에어커튼·N2 퍼지 원리) / `[동급 추정]` (`-65°C` 이슬점, `±1.0~1.5°C` 균일도 수치) | 세메스 기류조절/에어커튼 특허군, `KR20120027580A` |

### 4.2 후면 수직 512P 푸셔·매치플레이트 가압력 및 90° 수직 헤드 도킹 생태계

- **`[공식/특허/논문 확인]` 90° 수직 헤드 도킹 4중 교차 검증**:
  1. **SEMES 공식**: **`Vertical Head Docking System`** — Advantest, Teradyne 등 글로벌 ATE 호환 (`semes.com`, `semirai.com`).
  2. **㈜새너(SANNER) 공식 OEM 페이지 (`sanner.co.kr`)**: 세메스 OEM 위탁 제작품 **`Vertical Manipulator (STH-5800 Test Handler / Advantest Tester Head Docking 用, 대응 모델: T5833 / T5503)`** 등재 확인.
  3. **삼성전자 베트남 타이응우옌 반도체 후공정 공장(SVS) 환경허가 제안서 보도 (`market-ink.co.kr`, `dailian.co.kr`, `aseandaily.co.kr`)**: 한국산 신품 **`STH5800` 332대**와 **어드밴테스트 `T5833` 테스터 332대**가 정확히 **1:1 페어링**으로 대규모 양산 투입됨을 확인 (전체 1,612대: `STH5800` 332대 + `T5833` 332대 + MBT 챔버 `DM1600` 712대 + MBT 소터 `Eagle8800` 136대 등).
  4. **Advantest `T5833` 공식 사양 (`advantest.com`, `lyncsemi.com`)**: 모듈러 **AS Platform**, Final Package Test **최대 512P(8 I/O)**, 최대 **2.4 Gbps**, 타이밍 정밀도 **±75 ps**, DRAM(LPDDR)·NAND Flash·MCP·NVM 대응.
  5. **Teradyne `Magnum V / VU` 공식 문서 (`teradyne.com`)**: **Teradyne Vertical Plane Manipulator** + 핸들러 전용 **TIU / DSA (Direct Socket Adapter)** 직결 인터페이스로 **Secron `STH5600`**(STH-5800 직계 선행 모델) 및 Techwing `TW322 / TW-S7 / TW350` 수직 평면 핸들러와 도킹함을 공식 명시.
  6. **Reid-Ashman `PDT2300` 매니퓰레이터 (`reidashman.com`)**: Advantest `T5833`, `T5503HS/HS2` 및 Teradyne `Magnum V` 중량 테스트 헤드(최대 **3,000 lbs / 1,361 kg**) 지지·도킹 규격 확인.
- **`[공식/특허/논문 확인]` 푸셔 및 매치플레이트 특허**:
  - **`KR102638649B1`** (*반도체소자가압장치 및 이를 포함하는 테스트 핸들러*, 세메스, 2024 등록): 고온/저온 열변형 억제 및 균일 가압 + 신속 교체형 푸셔/매치플레이트 구조.
  - **`KR102037924B1`** (*테스트 핸들러용 테스트 트레이*, 세메스, 2019 등록): 푸싱 시 접속 정렬부가 소자 단자와 소켓 접속부를 정밀 유도.
  - **`KR101877667B1`** (세메스): 푸셔 유닛 내 개별 히터 탑재 및 편차 기반 독립 열제어.
- **`[동급 추정]` 512P 수평 가압 하중(Contact Force)**:
  - 512P BGA 패키지 기준(소자당 32~96 볼 × 핀당 25~50 gf = 소자당 `0.8~4.8 kgf`) × 512 사이트 + 플로팅 컴플라이언스 예압을 합산하면 **총 `0.75 ~ 3.0 톤급(750 ~ 3,000 kgf)`** 수평 가압력(`+Z → -Z`)이 작용합니다. 이를 변형 없이 지지하기 위해 고강성 리액션 프레임, 4축 가이드 샤프트, 트윈 서보 가압 액추에이터 및 후면 수직 매니퓰레이터 하드도킹 캠 래치가 필수입니다.

---

## 5. 현재 시뮬레이터 전수 불일치 감사(Discrepancy Audit) 및 구체적 수정 지시서

현재 코드베이스(`src/data/handlerSpecs.js`, `src/models/sth5800/*.js`, `src/models/shared/materials.js`, `src/ui/detailScenes/*.js`, `docs/sth5800-spec.md`, `docs/sth5800-osint-verified.md`)를 1차 검증 결과와 대조한 **전체 불일치 목록 및 담당별 수정 사항**입니다.

### 5.1 마스터 불일치 감사표 (Master Discrepancy Matrix)

| ID | 심각도 | 대상 파일 / 위치 | 현재 시뮬레이터 구현 상태 (문제점) | 검증된 실제 아키텍처 / 팩트 | 담당 대상 |
|---|---|---|---|---|---|
| **D-01** | 🔴 **상** | `src/models/sth5800/loadingHandling.js` (`buildInputLoaderModule`, `buildInputPickerModule`, `buildOutputPickerModule`, `buildOutputUnloaderModule`) | ① Load/Unload **Working Stage(Load Plate / Unload Plate / 언로딩 안착부)**가 없음. ② 32-피커가 전면 스토커 베이(`Z=+0.75`) 깊은 내부로 `0.44m` 직접 하강 픽업. ③ `shuttleTray`와 `unloadArmGroup`이 스토커 칸막이 벽을 관통하며 **Stocker ↔ Stocker**로 직선 이동. | 세메스 특허(`KR101327454B1`, `KR101452095B1`, `KR100815131B1`): **Tray Transfer(`제1/제2 언로딩암`·멀티 트랜스퍼)**가 C-Tray를 **`Stocker ↔ Load/Unload Working Stage ↔ Empty Stacker`**로 이송하고, 피커는 Working Stage에 클램핑된 트레이에서만 픽앤플레이스. | `model-sth5800` |
| **D-02** | 🔴 **상** | `src/data/handlerSpecs.js` (`TIMING_PRESETS` L17–50) | `std-3bin`에서 `testTimeSec: 58.0, indexTimeSec.sth5800: 5.6`으로 29,000 UPH를 역산 맞춤. `dram-fast (40s)`에서 `40.4k UPH` 표기, `short-screen (10s)`에서는 P&P 병목 상한 없이 `~118k UPH` 산출 위험. `5.6s` 인덱스 타임의 미공개 추정 여부 미표기. | `29,000 UPH @ 3BIN, 512P`(트레이당 `63.56s`) vs `STH-5700F 40,000 UPH @ 1BIN, 512P`(`46.08s`)는 **3BIN 언로더 다중 정차 P&P 병목**이 원인. `UPH = 3600*P / max(T_test + T_index, T_pp_ceiling(bin))` 모델로 보정 및 `indexTimeSec`에 `[동급 추정]` 명시 필요. | `handlerSpecs.js` (+ UPH 엔진) |
| **D-03** | 🔴 **상** | `src/models/sth5800/carrierVision.js` (`LOOP_POINTS` L213–240) & `src/models/sth5800/thermalTestChambers.js` (`soak/desoak` L249, L1065 & `flipperArm` L601) | ① 순환 트레이 7매(`Y=1.165, Z=-0.42`)가 소크/디소크 랙 내 정적 버퍼 트레이 5매와 **직접 3D 관통 충돌**. ② `sampleLoopPose`가 `X=-1.10 → 0.00 → +1.10` 이동 중 사선 틸트하여 수평 에어락 셔터(`X=±0.565`)를 관통. ③ `flipperArm` 회전(`stage 4~5`)이 순환 트레이 스플라인 틸트와 비동기. | ① 소크/디소크 통과 경로와 버퍼 슬롯의 Y/Z 간섭 제거(최하단/최상단 진입 슬롯 비움). ② 트레이가 테스트 사이트 중앙(`X=0`) 진입 완료 후에만 `flipperArm`과 **동일 위상 변수**로 `0° → -90°` 직립 및 `-90° → 0°` 복귀(에어락 통과 시 `rotX === 0` 유지). | `model-sth5800` |
| **D-04** | 🟠 **중상** | `src/data/handlerSpecs.js` (L214, L221, L749, L808) & `docs/sth5800-osint-verified.md` (L89, L105, L149, L164) | ① `KR101877667B1`을 *90° 수직 도킹* 대표 특허로 인용(실제 핵심 청구항은 **푸셔 개별 히터 온도편차 피드백 제어**). ② `sth5800-output-unloader`에 7베이·벨트 엘리베이터 추정치가 포함됐음에도 `provenance: '공식 확인'` 과대 표기. ③ `US11448694B2`가 Google Patents 미조회. | ① 90° 수직 전환/도킹 근거는 **`KR20080088897A` + `KR101373489B1` + `Teradyne Vertical Plane(STH5600)` + `SANNER OEM Vertical Manipulator(T5833/T5503)`**로 정정하고, `KR101877667B1`은 **`pusher-matchplate` / 열균일도 제어** 특허로 재배치. ② `sth5800-output-unloader`의 provenance를 `'부분 공식 (3BIN 공식 · 7베이/벨트 추정)'`으로 수정. ③ `US11892500B2 (US20230010924A1)`, `US20220065920A1`, `US10471606B2` 반영. | `handlerSpecs.js` (+ docs) |
| **D-05** | 🟠 **중상** | `src/models/shared/materials.js` (L330) & `src/models/sth5800/dockingUtilityControl.js` (L139) | Advantest 테스터 명판이 STH-5800에서도 **`T5503HS2`**로 하드코딩 출력됨. | STH-5800 검증 주력 Advantest 페어링은 **`T5833 / T5503`**(삼성 SVS 332대 1:1 투입 + SANNER OEM Vertical Manipulator 공식 명시). `createTesterBrandTexture('advantest', 'T5833 / T5503')` 파라미터화로 M6242P(`T5503HS2`)와 STH-5800(`T5833 / T5503`) 구분 필요. | `model-sth5800` |
| **D-06** | 🟡 **중** | `src/models/sth5800/carrierVision.js` (L786–804) vs `loadingHandling.js` (L175–189) | `bottomVisionLeft/Right`(`Z=+0.56..+0.72, Y=0.994..1.096`)가 전면 스토커 상부 후면부(`Z=+0.62..+0.74, Y=0.96`) 바로 위에 근접/중첩되며, Working Stage 부재로 비행 스캔 경로 정합성 약화. | 전면 스토커(`Z=+0.66..+0.94`)와 테스트 트레이(`Z=+0.24..+0.56`) 사이에 **독립 Working Stage 데크(`Z=+0.56..+0.70`)** 및 비충돌 **Bottom-Up 비전 포켓** 배치로 공간 간섭 완전 해소. | `model-sth5800` |
| **D-07** | 🟡 **중** | `src/data/handlerSpecs.js` (L678, L714) vs `src/models/sth5800/loadingHandling.js` vs `src/ui/detailScenes/*.js` | ① 피커 노즐 수 불일치: `handlerSpecs.js` L678 `"16개 이상"`, `docs/sth5800-spec.md` `"8~16연"`, 메인 3D `loadingHandling.js` **`4×8 = 32`개/헤드(총 64)**, `detailScenes/loadingScene.js` `2×4 = 8`개, `unloadingScene.js` `2×3 = 6`개. ② 온도 균일도 불일치: `handlerSpecs.js` L714 `±1.5°C` vs `detailScenes/soakScene.js` L551 `±1.0°C` (실제는 공식 미공개). | ① `handlerSpecs.js` 설명을 **`32-피커 멀티 갱 헤드×2 (총 64 피커 · STH-5600 64-Picker 계보 기반 [동급 추정])`**으로 통일하고, Detail 3D 팝업에는 "매크로 확대 섹션(2×4 / 2×3 대표 어레이)"임을 명시. ② 온도 균일도 표기를 `±1.0~1.5°C [동급 추정 · 공식 미공개]`로 일원화. | `handlerSpecs.js` & `detail-3d` |
| **D-08** | 🟡 **중** | `src/ui/detailScenes/loaderScene.js`, `soakScene.js`, `unloadingScene.js`, `zoneContent.js` | ① `loaderScene.js`: `US11892500B2` 보정 체결부/가이드 블록 디테일 부재 및 상부 셔틀이 **Bay1 Stocker → Bay2 Empty Stocker**로 직접 수평 이동(Working Stage 미표현). ② `soakScene.js`: STH-5800에서 `US20220065920A1` 가이드 온도조절부·90° 전환 출구 미구분 및 `±1.0°C` 확정 표기. ③ `unloadingScene.js`: DESOAK 출구(`+X`) → BIN 스토커(`-X`)가 좌우 반전 배치. ④ `zoneContent.js`: `KR101327454B1` Working Stage / `KR101877667B1` 개별 푸셔 히터 언급 누락. | 아래 **5.3 `detail-3d` 수정 항목** 참조: 로더 Working Stage 명확화, 소크 가이드 온도조절 및 추정 라벨 통일, 언로더 좌→우 동선 일치(또는 명확한 카메라 각도/라벨 정합), `zoneContent.js` 최신 특허 기반 설명 보강. | `detail-3d` |
| **D-09** | 🟡 **중** | `src/models/sth5800/thermalTestChambers.js` (L825) | 수직 512P 소켓 어레이(`test-site-512p-vertical-sockets`)는 정확히 `32×16 = 512`개이나, 푸셔 페데스탈(`pusher-horizontal-pedestals`)은 `16×8 = 128`개이며 개별 푸셔 히터(KR101877667B1) 시각 요소 부재. | `pusherPins`를 `32×16 = 512` InstancedMesh(동일 1 draw call, 성능 영향 0)로 일치시키고, 매치플레이트 후면에 `KR101877667B1` 개별 히터 존(Zone Thermal Equalization) 리드/LED 표현 추가 권장. | `model-sth5800` |
| **D-10** | 🟢 **중하** | `docs/sth5800-spec.md` (전체) | 3D 모델이 90° 후면 수직 도킹·전면 7베이 공용 스토커·32×2 멀티 피커로 고도화된 반면, `docs/sth5800-spec.md`는 여전히 구버전 **하부 수평 도킹(`Y:0.22..0.86`)·하강 `-Y` 푸셔·좌3/우4 분리 스태커·8~16노즐**을 기술해 팀 참조 문서로서 심각한 혼선 유발. | `docs/sth5800-spec.md`를 현재 3D 아키텍처 + 본 심층 감사 결과에 맞춰 전면 개정(또는 본 문서 `deep-audit-sth5800.md`를 정본 기준으로 링크). | 문서 유지보수 |

---

### 5.2 `model-sth5800` 구체적 수정 지시서 (`src/models/sth5800/*.js` & `materials.js`)

1. **Working Stage(Load Plate / Unload Plate) 및 올바른 Tray Transfer 구현 (`loadingHandling.js`)**:
   - 전면 7베이 스토커 상단 후방(`Z = +0.56..+0.68, Y = 0.96..1.02`)에 좌측 **Load Working Stage (`Load Plate` + 4코너 C-Tray Adjust 클램프)** 및 우측 **Unload Working Stage (`언로딩 안착부` 3BIN 스테이지)**를 배치한다.
   - `shuttleTray` 및 `unloadArmGroup`의 이동 경로를 **Stocker ↔ Stocker**에서 **`Load Stocker(STK1/2) ↔ Load Working Stage ↔ Empty Stocker(STK3)`** 및 **`Empty Stocker(STK3) → (제1 언로딩암) → Unload Working Stage → (제2 언로딩암) → BIN Stocker(STK4~7)`**로 변경하여 스토커 격벽 관통을 제거한다.
   - `input-picker`와 `output-picker`의 픽업/드롭 좌표를 스토커 깊은 내부(`dropStroke = 0.44m, Z = +0.75`)에서 **Working Stage 상면(`Y = 1.00, Z = +0.62`, 스트로크 축소)**으로 수정한다.
   - 스토커 엘리베이터(`buildStockerBayFrame`)의 가이드 블록 양측에 **`US11892500B2` 회전 보정 체결부(Corrective Fastener Pivot)** 조인트 디테일을 추가한다.
2. **Test Tray 순환·에어락·90° Flipper 완전 동기화 및 충돌 제거 (`carrierVision.js`, `thermalTestChambers.js`)**:
   - `soak-chamber` 및 `desoak-chamber`의 6단 랙(`rackGroup`)에서 최하단 통과 슬롯(`slot 0`)의 정적 버퍼 트레이를 비워 순환 트레이(`LOOP_POINTS[2]`, `[4]`)가 버퍼 트레이와 관통하지 않도록 분리한다.
   - `sampleLoopPose(tNorm)`에서 90° 틸트(`rotX: 0 → -Math.PI/2`)가 일어나는 구간을 **테스트 사이트 내부(`X ≈ 0, |scaled - 3.0| < 0.35`)로 엄격히 제한**하여 에어락 셔터(`X = ±0.565`) 통과 시 트레이가 항상 수평(`rotX = 0`)을 유지하도록 한다.
   - `thermalTestChambers.js`의 `flipperArm.rotation.x`를 독립적인 `stage === 4 || stage === 5` 조건 대신, **현재 테스트 사이트에 위치한 순환 트레이의 틸트 각도와 동일 위상 함수**로 구동시켜 3D 동기화를 확보한다.
   - `pusher-horizontal-pedestals` 인스턴스 수를 `16×8 (128)` → **`32×16 (512)`**(1 draw call 유지)로 상향해 수직 512P 소켓 매트릭스와 1:1 정합시킨다.
3. **Advantest 테스터 명판 모델명 정확화 (`materials.js`, `dockingUtilityControl.js`)**:
   - `createTesterBrandTexture(brand, modelOverride)`로 확장하여 STH-5800 후면 수직 헤드에서는 **`ADVANTEST T5833 / T5503`**(실제 삼성 SVS 332대 1:1 투입 + SANNER OEM Vertical Manipulator 검증 모델)이 표시되도록 수정한다(M6242P는 기존 `T5503HS2` 유지).
4. **Bottom-Up 비전 스테이션 클리어런스 정리 (`carrierVision.js`)**:
   - `bottomVisionLeft/Right`를 Working Stage와 Test Tray 사이의 비충돌 광학 브리지 슬롯(`Y = 1.02..1.09, Z = +0.52` 부근, 스토커 후벽 `Z = +0.632`와 최소 `0.03m` 이격)으로 이동해 전면 스토커 상부 프레임과의 Z축 중첩을 해소한다.

---

### 5.3 `detail-3d` 구체적 수정 지시서 (`src/ui/detailScenes/*.js`)

1. **`loaderScene.js` (Zone 1 — 스토커·트레이 트랜스퍼)**:
   - STH-5800 모드에서 단순 수직 벨트 마스트에 **`US11892500B2` 트레이 가이드 블록 + 회전 보정 체결부(Corrective Fastener)** 및 상단 스택 분리 래치 디테일을 반영한다.
   - 상부 셔틀 동작 라벨 및 경로를 `Bay 1 Stocker → Load Working Stage(C-Tray Adjust 클램프) → Empty Transfer → Bay 2 Empty Stocker` 흐름으로 명확히 구분해 "Stocker ↔ Stocker 직접 이동" 오해를 제거한다.
2. **`loadingScene.js` & `unloadingScene.js` (Zone 2 & Zone 5)**:
   - UI 콜아웃/텔레메트리에 현재 디오라마의 `2×4 (8노즐)` 및 `2×3 (6노즐)`은 **STH-5800 32-피커 멀티 갱 헤드(총 64피커)의 매크로 확대 대표 단면**임을 명시한다.
   - `unloadingScene.js`에서 DESOAK 출구(`+X`)와 BIN 스토커(`-X`)의 좌우 배치가 메인 3D 모델과 반대인 점을 고려해, **좌측 DESOAK 출구 → 우측 Unload Plate(언로딩 안착부) → BIN1/BIN2/BIN3 스태커** 순서로 메인 모델과 동선 방향을 통일(또는 카메라 프리셋·라벨에 "후방/내부 시점" 명시)하고, `KR101327454B1`의 **언로딩 안착부(Unload Working Stage)** 경유 배출을 표시한다.
3. **`soakScene.js` (Zone 3 — 소크 챔버)**:
   - L551 텔레메트리의 `균일도 ±1.0°C` 하드코딩을 **`균일도 ±1.0~1.5°C [동급 추정]`**으로 변경해 `handlerSpecs.js` 및 공식 미공개 사실과 일관성을 맞춘다.
   - STH-5800 모드에서 수직 가이드 레일에 **`US20220065920A1` 가이드 부재 온도조절 라인** 시각 요소와 우측 출구 **90° 수직 전환(Flip/Exchange) 방향 표시**를 추가한다.
4. **`contactScene.js` (Zone 4 — 컨택부)**:
   - STH-5800 90° 수직 평면 컨택(`+Z → -Z` 수평 푸셔) 구현은 매우 우수하므로 유지하되, 매치플레이트/푸셔 구리 페데스탈에 **`KR101877667B1` 사이트별 개별 히터 온도 평준화** 콜아웃과 `T5833 / T5503 · Teradyne Magnum VU` 수직 로드보드 표기를 보강한다.
5. **`zoneContent.js`**:
   - 각 존의 STH-5800 설명 및 `specChips`에 공식 검증 항목(`[공식]`)과 특허·동급 추정 항목(`[특허/추정]`)을 구분 표기하고, `loader`(KR101327454B1·KR101452095B1·US11892500B2), `soak`(US20220065920A1·KR102662419B1), `contact`(KR101877667B1·KR102638649B1·SANNER T5833/T5503)의 정확한 특허 매핑을 반영한다.

---

### 5.4 `handlerSpecs.js` 구체적 수정 지시서 (`src/data/handlerSpecs.js`)

1. **`TIMING_PRESETS` 및 UPH 계산 모델 현실화 (L17–50)**:
   - `indexTimeSec.sth5800: 5.6`에 `// [동급 추정] 공식 미공개` 주석 및 UI 라벨 반영.
   - 각 프리셋에 `handlerCeilingUph: { m6242p: 42200, sth5800_1bin: 40000, sth5800_3bin: 29000 }` 개념을 도입해, `short-screen (10s)`에서도 `STH-5800`이 `29,000 UPH @ 3BIN` (또는 `40,000 UPH @ 1BIN`)의 물리적 P&P 소팅 천장을 초과하지 않도록 보정하고, `std-3bin`의 29,000 UPH 원인이 "테스트 시간 58s"가 아닌 **"3BIN 다중 정차 언로딩 P&P 병목(`~63.6s/tray`)"**임을 설명 텍스트에 정확히 반영한다.
2. **특허 인용 정정 및 출처 등급(`provenance`) 엄격화**:
   - `MACHINES.sth5800.dockingType` & `sth5800-vertical-docking` (L214, L221, L749): `KR101877667B1`을 도킹 근거에서 제거하고 **`KR20080088897A` · `KR101373489B1` · `SANNER OEM Vertical Manipulator (T5833/T5503)` · `Teradyne Vertical Plane (STH5600)`**로 정정.
   - `sth5800-pusher-matchplate` (L732): **`KR101877667B1`(푸셔 개별 히터 온도편차 제어)** 및 **`KR102638649B1`(2024 소자가압장치)** 인용 추가.
   - `sth5800-soak-chamber` & `sth5800-desoak-chamber` (L709, L768): **`US20220065920A1`(소크 가이드 온도조절)** 및 **`KR102662419B1`(2024 디소크 급속 회복 모듈)** 인용 추가, `±1.5°C`에 `[동급 추정]` 명시.
   - `sth5800-input-loader` & `sth5800-output-unloader` (L660, L808): `KR102568868B1 / US11892500B2 (US20230010924A1)` 및 **`KR101327454B1` / `KR101452095B1` (Stocker ↔ Working Stage 이송)** 반영. `sth5800-output-unloader`의 `provenance`를 `'공식 확인'` → **`'부분 공식 (3BIN 공식 · 7베이/벨트 추정)'`**으로 하향 정정.
   - `sth5800-input-picker` (L678): `"16개 이상의 패키지를 동시 흡착"` → **`"32-피커 멀티 갱 헤드(Input+Output 총 64피커 · 형제기 STH-5600 64-Picker 계보 기반 [동급 추정])"`**로 수정해 실제 3D 모델(`buildMultiPicker32Head`)과 일치시킨다.

---

## 6. 통합 1차 출처 레퍼런스 (Verified Primary Sources)

### 6.1 공식 제조사 · 파트너 · 팹 공시 1차 자료
1. **SEMES (세메스) 공식 홈페이지** — Memory Package Test Handler `STH-5800` (29,000 UPH @ 3BIN 512P, -60°C~+160°C, Vision Auto-Teaching, Vertical Head Docking, Advantest/Teradyne 호환, 2020.12 출시): `https://www.semes.com`
2. **Semirai (세미라이)** — SEMES `STH-5800` 공식 스펙 미러: `https://www.semirai.com`
3. **Komachine (코머신)** — SEMES `STH-5700F` 공식 스펙 (40,000 UPH @ 1BIN 512P, -40°C~+125°C, Vision Auto-Teaching, Vertical Head Docking): `https://www.komachine.com`
4. **All.biz** — 구 세크론(SECRON) `STH-5600` (`40,000~41,000 UPH @ 1BIN 256P`, **`64 Picker`** High Speed Multi Pick & Place, Double Device Detect, C-Tray 자동화) 및 `STH-5350`: `https://www.all.biz`
5. **㈜새너 (SANNER) 공식 사이트** — `Vertical Manipulator (STH-5800 Test Handler / Advantest Tester Head Docking 用, T5833 / T5503, SEMES OEM 위탁 제작)`: `https://www.sanner.co.kr`
6. **Teradyne (테라다인) 공식 문서** — Magnum V / VU 메모리 테스터 + `Vertical Plane Manipulator` + `TIU/DSA` (Secron **`STH5600`** 및 Techwing `TW322 / TW-S7 / TW350` 공식 연동 명시): `https://www.teradyne.com`
7. **Advantest (어드밴테스트) 공식 자료** — `T5833` Memory Test System (AS Platform, Final Test 최대 512P @ 8 I/O, 2.4 Gbps, ±75 ps, DRAM/NAND/MCP/NVM): `https://www.advantest.com`
8. **Reid-Ashman 공식 자료** — `PDT2300` Manipulator (Advantest `T5833`, `T5503HS/HS2`, Teradyne `Magnum V`, 최대 3,000 lbs / 1,361 kg): `https://www.reidashman.com`
9. **삼성전자 베트남 타이응우옌(SVS) 환경허가 제안서 언론 보도** — 한국산 신품 **`STH5800` 332대** + **`Advantest T5833` 332대** 1:1 투입 (총 1,612대, 투자금 40.8억 달러 규모): 마켓잉크(`https://www.market-ink.co.kr`), 데일리안(`https://www.dailian.co.kr`), 아세안데일리(`https://www.aseandaily.co.kr`)

### 6.2 검증 완료 특허 문헌 (USPTO / KIPRIS / Google Patents / Justia)
10. **`US11892500B2` / `US20230010924A1` (KR 우선권 `KR102568868B1`)** — *Elevator Unit for Transferring Tray and Test Handler Including Same* (SEMES Co., Ltd., Jin Ho Kang & Joo Hyun Seo, 2022-07-05 출원 / 2023-01-12 공개): 벨트/체인 권선 전동 부재 + 트레이 가이드 블록 + 회전 보정 체결부 — `https://patents.justia.com/assignee/semes-co-ltd`
11. **`US20220065920A1`** — *Chamber Module and Test Handler Including the Same* (SEMES Co., Ltd., Jun Seok Lee): 소크 챔버 수직 가이드 부재 + 승강 부재 + 가이드 부재 온도 조절부 + 테스트 챔버 + 디소크 챔버 — `https://patents.justia.com/inventor/jun-seok-lee`
12. **`US20200206172A1`** — *Substrate manufacturing apparatus including a test apparatus including a test handler module* (SEMES Co., Ltd. & Samsung Electronics) — `https://patents.justia.com`
13. **`US10471606B2`** — *Transfer unit of test handler and method of operating the same* (Samsung Electronics Co., Ltd.): 베이스 프레임 + 플로팅 어셈블리 + 이송 암 — `https://patents.google.com/patent/US10471606B2/en`
14. **`KR101877667B1`** — *반도체 패키지 테스트 방법* (세메스㈜, 곽수만·정현채·김진국, 존속만료 2037-02-28): 테스트 중 개별 패키지 온도 편차 기반 푸셔 유닛 히터 독립 피드백 제어 — `https://patents.google.com/patent/KR101877667B1/ko`
15. **`KR101327454B1`** — *테스트 핸들러용 트레이 이송장치 및 이를 이용한 트레이이송방법* (세메스㈜): 엠프티 스태커 + 언로딩 안착부(Working Stage) + 등급별 언로딩 스태커 + 제1/제2 언로딩암 — `https://patents.google.com/patent/KR101327454B1/ko`
16. **`KR101452095B1`** — *트레이 이송 장치* (세메스㈜, 김응수·권세민, 2013-03-27 출원 / 2014-10-17 등록): 로드/언로드 플레이트 + 다중 스태커(제1~제6) + 복수 독립 트랜스퍼 — `https://patents.google.com/patent/KR101452095B1/ko`
17. **`KR100815131B1`** — *트레이 로딩/언로딩장치 및 이를 포함하는 테스트 핸들러* (세크론/세메스, 2008 등록) — `https://patents.google.com/patent/KR100815131B1/ko`
18. **`KR20080088897A` (출원 `KR10-2007-0025176`)** — *테스트 핸들러 및 이를 이용한 테스트 트레이 이송 방법* (세메스/세크론): 수평 로딩 테스트 트레이의 90° 수직 반전/틸팅 이송 및 수평 복귀 — `https://patents.google.com/patent/KR20080088897A/ko`
19. **`KR101373489B1`** — *테스트 핸들러* (세메스㈜, 2012 출원 / 2014 등록): 소크·테스트·디소크 챔버 및 트레이 수직 이송·회전 구조 — `https://patents.google.com/patent/KR101373489B1/ko`
20. **`KR100693766B1`** — *테스트 트레이 및 테스트 트레이 인서트의 래치 개폐시스템* (세메스/세크론): 토글·스프링 탄발력 회전 래치 — `https://patents.google.com/patent/KR100693766B1/ko`
21. **`KR102037924B1`** — *테스트 핸들러용 테스트 트레이* (세메스㈜, 2013 출원 / 2019 등록): 본체·PCB·전기접속부·접속정렬부 기반 푸싱 정렬 — `https://patents.google.com/patent/KR102037924B1/ko`
22. **`KR102638649B1`** — *반도체소자가압장치 및 이를 포함하는 테스트 핸들러* (세메스㈜, 2024 등록): 고온/저온 균일 가압 푸셔 및 신속 교체형 매치플레이트 — `https://patents.google.com/patent/KR102638649B1/ko`
23. **`KR102662419B1`** — *온도 조절 모듈 및 이를 포함하는 테스트 핸들러* (세메스㈜, 2024 등록): 테스트 후 급속 상온 회복/디소크 온도 조절 모듈 — `https://patents.google.com/patent/KR102662419B1/ko`
24. **`KR101525462B1`** — *반도체 테스트를 위한 핸들러의 픽커 검사장치* (세메스㈜) & **`KR102548361B1`** — *피커 상태 진단 장치 및 이를 구비하는 반도체 소자 이송 시스템* (세메스㈜): 비전 카메라 기반 피커 피치·평탄도·진동·진공압 진단 — `https://patents.google.com/patent/KR101525462B1/ko`
25. **`KR101713031B1`** (*테스트핸들러용 픽앤플레이스장치*), **`KR101034343B1`** (*멀티 가변형 픽커 장치*), **`KR100901395B1`** (*버퍼 트레이 피치 조절*, 세크론), **`KR102041182B1`** (*반도체 패키지의 검사 방법*, 세메스), **`KR101210303B1`** (*반도체 소자 위치 보정 방법 및 이송 장치*), **`KR20200121188A`** (*핸드 티칭 기능 테스트 핸들러*), **`KR20190047899A`** (*트레이 수납 버퍼 및 트레이 이송 장치*, 세메스).

### 6.3 국내 공학 학술논문 및 산학협력 자료
26. **김영춘 외**, *「반도체 테스트 핸들러 픽커 검사장비 프레임에 대한 구조 및 피로해석」*, 한국산학기술학회논문지 (`kais99.org`)
27. **조수영 외**, *「반도체 테스트 핸들러를 위한 온도 제어기 개발」*, 대한전기학회논문지 (`dbpia.co.kr`)
28. **김재용 외**, *「반도체 테스트 핸들러 측정점간의 온도 편차 감소」*, 대한전자공학회논문지 (`dbpia.co.kr`)
29. **대한기계학회(KSME) – 세메스(SEMES)** 산학협력 오픈 이노베이션 챌린지(KSOIC) 반도체 후공정·정밀 핸들링 연구 프로그램 (`ksme.or.kr`, `semes.com`)
