# Advantest M6242 / M6242P / M6243 메모리 테스트 핸들러 공개 출처(OSINT) 기술 검증 보고서

- **작성 목적**: Advantest **M6242 / M6242P / M6243** 다이내믹 메모리 테스트 핸들러의 공개 출처(공식 자료, SEC 공시, 미국 세관 판례, 중고 장비 매니페스트, 애프터마켓 자료, 공개 특허) 기반 실사양 전수 조사 및 시뮬레이터 가정치와의 차이(Delta) 검증
- **검증 원칙**:
  - 오직 공개 웹 출처(영문·일문·국문·중문)만 사용
  - 추정·창작 수치 일절 배제
  - **100% 검증된 공개 사실(Tier A / B / C)** 과 **공개 출처에서 확인 불가(NDA/설치 매뉴얼 비공개, Tier D)** 항목을 엄격히 분리

---

## 1. 핵심 요약 (Executive Summary) & 출처 신뢰도 등급

| 등급 | 의미 | 대표 출처 |
| --- | --- | --- |
| **Tier A** | **100% 공식 1차 출처 검증** | Advantest 공식 제품/Change Kit 페이지, Advantest SEC Form 20-F, EE Times(2008-05-29 출시 발표), Evertiq(2011-07-04 천안 공장 출하 발표), 미국 관세국경보호청 CBP Ruling `N280220`(2016-09-16) |
| **Tier B** | **실장비 매니페스트 / OSAT / 브로커 2차 검증** | GAT Asset 실장비 구성표 `GATT10006`(S/N `810108421`), Lync Semi, Bridge Tronic, CAE Online, ChipMOS, SemiStar Corp, Hiroi Asia, TOMO TECH, Moov |
| **Tier C** | **Advantest 동시대 핸들러 구조 특허** | `US20080106293A1` / `US7642795B2`, `US20080074118A1`, `WO2007007406A1`, `WO2007077807A1`, `JP4222442B2`, `CN100520426C` *(주의: 특허는 M6242 모델명을 직접 명시하지 않고 Advantest IC 핸들러 일반 아키텍처를 기술함)* |
| **Tier D** | **공개 미확인 (비공개 영역)** | 외형 치수(W×D×H mm), 중량(kg), 정확한 Index Time(초), 전력(kVA)/CDA/LN2 정량 소비량, 로더/언로더 정확한 유닛·노즐 수, 챔버별 트레이 수용 매수, 스토커별 기능 배분 및 적재 매수 |

### 모델명 검증 결과 (`M6242` / `M6242P` / `M6243`)
1. **`M6242 / M6243` (Tier A 검증)**: Advantest 공식 제품 문서에서는 `M6242 / M6243`을 단일 제품군으로 병기한다. `M6242`는 **2008년 5월 29일** 공식 발표되었으며(전작 `M6241`의 후속, 후속 세대는 `M6245`), **2011년 7월** Advantest Korea(ATK) **천안 공장**(월산 10대 규모, 일본 군마 공장과 병행)에서 한국 현지 생산 1호기가 출하되었다.
2. **`M6242P` (공개 공식 모델명 미확인 — Tier D)**: Advantest 공식 웹사이트, SEC Form 20-F, CBP 관세 판례(`N280220`), 주요 글로벌 중고 장비 브로커 어디에서도 `M6242P`라는 독립 카탈로그 모델명은 확인되지 않았다.
   - 단, GAT Asset 실장비 매니페스트(`GATT10006`)의 **시스템 소프트웨어 품번이 `PHDL62-42PAWS`** 로 기록되어 있어, `M6242P`는 고객사·현장 내부 호칭 또는 특정 패키지/옵션/소프트웨어 파생 표기일 가능성이 있으나 공식 공개 문헌상 정의는 **미확인**이다.
   - *(참고: 일반 웹 검색에서 `M6242P`는 Puig 오토바이 핸들바 부품코드, OKI RTC IC `MSM6242B` 등 무관한 품목과 충돌한다.)*
3. **`M6242` vs `M6243` 차이 (Tier D)**: 공식 문헌에 병기될 뿐 두 세부 모델 간의 공식 기술 차이표는 공개되어 있지 않다.

---

## 2. 검증 항목별 상세 결과 (Target Checklist)

### 2.1 스토커(Stocker) 베이 수 및 구성
- **검증된 사실 (Tier B — 실장비 구성표)**:
  - GAT Asset의 실물 Advantest M6242 매니페스트(`GATT10006`, S/N `810108421`)에 **`Tray Stocker: 9 Stockers`** 및 **`Standard Loader Stocker (SH4-913705)`** 가 명시되어 있다.
- **검증된 사실 (Tier A — 공식 Change Kit 및 트레이 규격)**:
  - Advantest 공식 Change Kit 항목에 `C-Tray Adjust`, `Match Plate`, `Stocker`, `Set Plate`, `Latch Opener`가 포함된다.
  - 입출력 트레이는 표준 **JEDEC Tray (Customer Tray / C-Tray)** 를 사용한다(CAE Online, Advantest 공식 자료).
- **참고 구조 (Tier C — Advantest 핸들러 특허 `US20080106293A1` / `US7642795B2` / `CN100520426C` / `WO2007007406A1`)**:
  - 특허에 기술된 Advantest IC 핸들러 매거진부는 시험 전 스토커(`STK-B`, 통상 2개), 빈 트레이 스토커(`STK-E`, 통상 2개), 시험 후 분류 스토커(`STK-1`~`STK-8`, 최대 8개 카테고리) 구조를 가지며, 각 스토커는 프레임형 트레이 지지체(`203`)와 하부 승강 엘리베이터(`204`)로 적층 트레이를 상하 이동시킨다.
- **공개 미확인 (Tier D)**:
  - M6242 실장비 **9개 스토커의 정확한 기능별 배분**(Load / Empty / Unload / Reject 각 몇 베이인지)
  - 스토커당 최대 **JEDEC 트레이 적재 매수**(trays per stocker) 및 자동 로더/언로더 교체 사양

### 2.2 로더(Loader) & 언로더(Unloader) P&P 유닛 수 및 암/버퍼 구조
- **검증된 사실 (Tier A — Advantest 공식 발표 / EE Times 2008-05-29)**:
  - M6242가 전작 M6241 대비 처리량을 2배 이상 끌어올린 핵심 원인으로 **테스트 후 양품/불량품 고속 분류를 위한 최적화된 복합 암 메커니즘("optimized complex arm mechanisms")** 이 공식 명시되어 있다.
- **검증된 사실 (Tier B — 실장비 매니페스트 `GATT10006` & 애프터마켓 개조 자료)**:
  - `GATT10006`의 `Device Carrying Unit` 구성 항목:
    - **Loader Pick & Place**
    - **Unloader Pick & Place**
    - **Buffer Unit**
    - **Replace Unit (N Pitch)** (`SH4-913993`)
  - Hiroi Asia(`hiroiasia.com`)의 M6242 현장 개조 메뉴에서 트레이 이송부 크랙 방지용 **P-turn 개조**, 디바이스 손상 저감용 **Vibrator 증설**, 금속 피커(metal picker)의 패키지 손상을 줄이기 위한 **Picker 개선 솔루션** 이 확인된다.
- **참고 구조 (Tier C — Advantest 특허 `US20080106293A1` / `US7642795B2` / `US20080074118A1`)**:
  - 로더부(`300`) 및 언로더부(`400`)에 X-Y 컨베이어(`304`, `404`)가 배치되어 커스터머 트레이(`KST`)와 테스트 트레이(`TST`) 간 디바이스를 이송하며, 진공 흡착 헤드(Suction Head)와 병진 액추에이터(Translatory Actuator) 기반 픽앤플레이스 메커니즘이 사용된다.
- **공개 미확인 (Tier D)**:
  - M6242 실장비의 **로더·언로더 정확한 로봇/유닛 대수**(예: 로더 1기 + 언로더 2기 `UL-1/UL-2` 여부)
  - 헤드당 **진공 노즐(피커) 개수**, 복합 암의 정확한 자유도·기구학(Kinematics), 버퍼 유닛 수용 용량

### 2.3 Index Time(초), 처리량(UPH), 동시 테스트 수(Parallelism)
- **검증된 사실 (Tier A — 100% 공식 수치)**:
  - **최대 처리량(Throughput)**: **42,200 devices/hour (UPH)** — Advantest 공식 제품 페이지, SEC Form 20-F, EE Times(2008-05-29), Lync Semi, ChipMOS 모두 동일 수치 확인. 전작 `M6241` 대비 **2배 이상**. *(참고: Bridge Tronic 중고 페이지에는 `~42,300` UPH로 근소하게 표기됨)*
  - **상대 핸들링 시간 단축 (SEC Form 20-F 원문 인용)**:
    > *"The maximum throughput is 42,200 semiconductors per hour through the use of a new high-speed handling technology that shortens the time between tests to approximately half of the time associated with Advantest's ordinary model."*
  - **동시 테스트 수(Parallelism)**:
    - 공식 카탈로그 / 브로커 표준 표기: **최대 512 para** (Advantest 공식, Lync Semi, Bridge Tronic, SEC Form 20-F 일부 연도).
    - Advantest **SEC Form 20-F** 후속 공시 원문: **최대 768 para** (*"The M6242 test handler for test systems for memory semiconductors, including DDR3-SDRAM, can handle up to **768** semiconductors at a time."*).
    - 실장비 매니페스트(`GATT10006`)에서는 **`256 Para Match Plate Base` (`SH4-913259`)** 가 확인되어, 체인지 키트 및 테스트 헤드 구성에 따라 256 / 512 / 최대 768 para까지 유연하게 구성됨이 검증된다.
  - **지원 패키지 (Tier A/B)**: **BGA, CSP, TSOP1** (주로 DRAM / DDR3-SDRAM 양산용).
- **공개 미확인 (Tier D)**:
  - **정확한 기계적 Index Time(초)** — Advantest 공식 문서, SEC 공시, 브로커 리스팅 어디에도 절대 수치(예: `3.7 s`)는 공개되어 있지 않다.
  - *(검산 참고 — 공개 스펙이 아닌 산술 관계)*: `42,200 UPH` 기준 총 사이클 타임(`Test Time + Index Time`)은 512-para 시 `43.68 s`, 256-para 시 `21.84 s`, 128-para 시 `10.92 s`, 64-para 시 `5.46 s`, 768-para 시 `65.52 s`이다. 공식 42,200 UPH 산출 시의 기준 Test Time 및 Para 수가 비공개이므로 UPH만으로 Index Time을 역산 확정할 수 없다.

### 2.4 외형 치수(W×D×H mm), 중량(kg), 유틸리티(전력/CDA/LN2/N2)
- **검증된 사실 (Tier B — 실장비 매니페스트 `GATT10006` & eBay 부품 출처)**:
  - **LN2 (액체질소) 냉각 계통**: `LN2 Valve / LN2 Inlet (Rear Side)` — **후면부(Rear Side) LN2 인렛** 확인.
  - **건조 공기(Dry Air / CDA) 계통**: `Dry Air TH Unit`, `Air Flow Meter` 장착 확인.
  - **제전(ESD) 계통**: `Ionizer Kit (SH4-913885)` 및 `Ionizer Software (SH8-110192)` 확인.
  - **제어/HMI/인터페이스**:
    - Advantest 공식 자료: 대형 메인 디스플레이 화면(테스트 시간, 챔버 온도, 시각화된 하드웨어 스위치 일괄 표시).
    - `GATT10006`: `Signal Tower (Green/White/Red)`, `GP-IB I/F Cable`, `Backup Hard Disk (SH4-914468)`, 시스템 SW `PHDL62-42PAWS`.
    - eBay 분해 부품 기록: M6242 적출 전원장치(`BPL-03558`), 산업용 제어 PC(`NEC FC-98` 계열) 확인.
- **공개 미확인 (Tier D — 설치 매뉴얼 / Site Preparation Guide 비공개)**:
  - **외형 치수 (W × D × H mm)** 및 풋프린트 면적 — 공개 출처 미발견
  - **장비 순중량 / 총중량 (kg)** — 공개 출처 미발견
  - **입력 전압·상수·소비전력(kVA)**, **CDA 유량(L/min)·압력(MPa)**, **LN2 소비량(L/hr)**, **N2 퍼지 정량 사양** — 공개 출처 미발견

### 2.5 온도 제어 범위 및 정밀도 (표준 vs 저온 옵션)
- **검증된 사실 (Tier A — 공식 정밀도)**:
  - **온도 제어 정밀도**: **±1.5°C** (설정 범위 **−10°C ~ +100°C** 기준; Advantest 공식 자료, SEC Form 20-F, Lync Semi, ChipMOS). 전작 M6241 대비 온도 정밀도 **약 25% 향상**. *(참고: 일부 연도 SEC Form 20-F에는 `±2.0°C` 범위 표기도 병존)*
- **검증된 사실 (Tier B — 브로커 / 실장비 매니페스트 / OSAT)**:
  - **표준 운전 온도 범위**: **−40°C ~ +125°C** (CAE Online, Bridge Tronic, ChipMOS, SemiStar).
  - **확장 저온 옵션**: **−55°C ~ +125°C** (`-55 Low Temp Unit` 옵션 + LN2 계통; GAT Asset `GATT10006`, Bridge Tronic).
  - **관련 소프트웨어 옵션 (`GATT10006`)**: `Minimum Setting Temp Software (SH8-110200)`, `Temperature Measurement Software (SH8-110190)`.

### 2.6 Soak / Test Site / Desoak(Exit) 챔버 구성 및 도킹 방향
- **검증된 사실 (Tier B & C — 실장비 매니페스트 `GATT10006` + Advantest 특허)**:
  - 챔버 유닛은 **3개 구역**으로 구성:
    1. **Soak Chamber** (특허 `101`): 시험 전 테스트 트레이(`TST`) 위 디바이스에 목표 고온/저온 열응력을 사전 인가.
    2. **Test Chamber** (특허 `102`): 온도 유지 상태에서 푸셔(Pusher)가 테스트 트레이의 DUT를 테스트 헤드 소켓에 압착 접촉.
    3. **Exit Chamber** (`GATT10006` 명칭) / **Unsoak Chamber** (특허 `103`): 시험 완료 후 디바이스를 상온 복귀(환기 또는 저온 시험 후 결로 방지 가열)시켜 언로더로 배출.
- **검증된 사실 (Tier A/B/C — 도킹 방향 및 연동 테스터)**:
  - **연동 Advantest 메모리 테스터**: **T5588**, **T5503 / T5503HS**, **T5587**, **T5383** (GAT Asset `Test Head Stand`, EE Times, Bridge Tronic, CAE Online, SemiStar, TOMO TECH).
  - **도킹 방식 (수평 하부 도킹 / Horizontal Bottom-Up Docking 확인)**:
    - CBP 관세 판례 `N280220`: 핸들러 자체 측정 기능 없이 독립형 테스터에 도킹되어 소켓에 DUT를 접촉·유지.
    - `gat-asset.com` / `semistarcorp.com` / `testandmeasurement.com` 및 Advantest 특허(`US20080106293A1` / `US7642795B2`): 테스터의 대형 **테스트 헤드가 핸들러 Test Chamber(`102`) 하부(underneath/below)에 위치**하며, Test Head Stand / 매니퓰레이터를 통해 **수직 상향(upward)**으로 Test Chamber 바닥의 **Hi-Fix / Match Plate / DSA** 인터페이스에 도킹된다. 핸들러 내부 푸셔는 상부에서 하향으로 DUT를 상향 소켓에 압착한다.
- **공개 미확인 (Tier D)**:
  - Soak / Test / Exit(Desoak) 각 챔버 내부의 **정확한 테스트 트레이 수용 매수(슬롯 수)**, 테스트 트레이 외형 치수 및 피치, 소크 체류 시간(초)

---

## 3. 실장비 확인 부품·옵션 코드 일람 (`GAT Asset GATT10006`, S/N `810108421`)

실물 M6242 매니페스트에서 확인된 공식 Advantest 옵션 및 파트 번호는 다음과 같다:

| 구분 | 항목명 | Advantest 코드 / 사양 |
| --- | --- | --- |
| 장비 본체 | M6242 Dynamic Test Handler | Asset ID `GATT10006`, S/N `810108421` |
| 시스템 SW | M6242 System Software | `PHDL62-42PAWS` |
| 온도 SW | Minimum Setting Temp Software | `SH8-110200` |
| 온도 SW | Temperature Measurement Software | `SH8-110190` |
| 제전 HW/SW | Ionizer Kit / Ionizer Software | `SH4-913885` / `SH8-110192` |
| 스토커 | Tray Stocker / Standard Loader Stocker | **9 Stockers** / `SH4-913705` |
| 이송/정렬 | Replace Unit (N Pitch) | `SH4-913993` |
| 테스트 사이트 | 256 Para Match Plate Base | `SH4-913259` |
| 저장장치 | Backup Hard Disk | `SH4-914468` |
| 챔버 구성 | Chamber Unit | Soak Chamber / Test Chamber / Exit Chamber |
| 이송 구성 | Device Carrying Unit | Loader Pick & Place / Unloader Pick & Place / Buffer Unit |
| 저온/유틸리티 | Low Temp & Cooling | `-55 Low Temp Unit`, `LN2 Valve / LN2 Inlet (Rear Side)`, `Dry Air TH Unit`, `Air Flow Meter` |
| 도킹/주변장치 | Interface & Accessories | `Test Head Stand (T5588/T5587/T5383)`, `GP-IB I/F Cable`, `Signal Tower (Green/White/Red)` |

---

## 4. 현재 시뮬레이터 가정치 대비 차이(Delta) 분석

| 항목 | 현재 시뮬레이터 가정치 | OSINT 검증 결과 | 판정 / Delta |
| --- | --- | --- | --- |
| **모델명** | `M6242P` | 공식 모델명은 **`M6242 / M6243`** (`M6242P`는 비공식; SW 코드 `PHDL62-42PAWS`만 확인) | **주의 (Unverified suffix)** — 문서/UI 표기 시 `M6242` 기반임을 명시 권장 |
| **스토커 베이 수** | **8 stockers** | 실장비 매니페스트(`GATT10006`) **`Tray Stocker: 9 Stockers`** 확인 *(특허 일반형은 STK-B/E + STK-1~8)* | **불일치 (Delta: 8 → 9)** — 실물 M6242 기준 **9 Stockers**로 재검토 필요 |
| **언로더 수** | **2 unloaders (`UL-1`, `UL-2`)** | 공식 발표는 "복합 암 메커니즘", 실장비 매니페스트는 `Loader P&P / Unloader P&P / Buffer Unit`만 표기. **정확한 대수(2기) 공개 미확인** | **공개 미검증 (Assumption)** — 특허 X-Y 컨베이어 구조와 정합하나 2기 확증 불가 |
| **Index Time** | **3.7 s** | **공개 출처 없음** (공식 발표는 최대 **42,200 UPH**, M6241 대비 전환시간 약 1/2 단축) | **공개 미검증 (Assumption)** — `42,200 UPH` 및 256/512/768 para와 함께 추정치로 명시 필요 |
| **외형 치수** | **3.80 × 2.15 × 1.96 m** | **공개 출처 없음** (NDA 설치 매뉴얼 비공개) | **공개 미검증 (Assumption)** — 단, **LN2 Inlet이 후면(Rear Side)** 및 **G/W/R 시그널 타워** 존재는 신규 확인 |
| **도킹 방향** | **수평 하부 도킹 (Horizontal Bottom-Up)** | **100% 일치 확인** (Test Chamber 하부에 T5588/T5503 테스트 헤드 배치 후 상향 도킹, 푸셔 하향 압착) | **일치 (Verified)** |
| **온도 범위 / 정밀도** | *(시뮬레이터 설정 참조)* | 표준 **−40~+125°C**, 저온 옵션 **−55~+125°C** (LN2), 정밀도 **±1.5°C** (−10~+100°C) | **검증 완료 (Verified)** |
| **동시 측정(Para)** | *(시뮬레이터 설정 참조)* | **256 para** (실장비 키트) / **최대 512 para** (공식 카탈로그) / **최대 768 para** (SEC Form 20-F) | **검증 완료 (Verified)** |

---

## 5. 검증 출처 목록 (Citations & URLs)

### Tier A — 공식 1차 출처 & 정부 공시
1. **Advantest 공식 제품 페이지 (`M6242 / M6243`)** — 42,200 UPH, BGA/CSP/TSOP, ±1.5°C (−10~100°C), 복합 암 메커니즘, 대형 화면 UI
   - 출처: `advantest.com` ([Advantest M6242/M6243 Product Reference](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG1OCxUTcKo-GNQmcAhR-Ab4_wWi9tBo9s_i6Zs29Hrp_yNPpRkcWLy_Xos8kx8pug5ciBmn9qCr_jHF0Cvenx8wBIH3b0LxummzZkn5LxlrUMWgXCKHZectMTaQLWJ0hPOyWJ0swyA5farWOrSgiyqir4WPeVM_llT8E2zkaHawW8CiGhH))
2. **Advantest 공식 Change Kit 페이지 (`M6242 / M6243`)** — C-Tray Adjust, Match Plate, Stocker, Set Plate, Latch Opener
   - 출처: `advantest.com` ([Advantest Change Kit Reference](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHkybl4rbXzVdQy9lKZtfXcwvrSx1WlA4f0nH-MAu7qBVR176VhmeKhLmUao-jBqjh4-W8ZrkCZXfJ0-3Gxr8Y7Mtj8S_fxY_5SwRMh2o1q4gq3C8fkGyoneLwMI1Dmf--81Y1stgAZrgv_MPWLEsl0rKfpVHzwuQ_jRJ6_76RlVkrpHk9fwUEvwA==))
3. **Advantest Corporation SEC Form 20-F (EDGAR)** — 최대 512 / 768 동시 측정, 최대 42,200 UPH, 전환시간 약 1/2 단축, ±1.5°C(−10~100°C)
   - 출처: `sec.gov` ([SEC Form 20-F (768 para / 42,200 UPH)](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGv4ei6rGd_1HP0t6cassqQHJ6sFBCmkejHF3ApupuewGFxAhntZsai0w9vPwI2VNq1cTzqfaDo1CHW8RDhsBcrtUAPK-2S6CFO4PnQpDRWHQjo-rtFukufPj7IY0yl81ijjiUPpDt3Ynmk3a8m4sceA9UfF2pCVFGTR0uS4DEZidsIOKzdY-yL)), ([SEC Form 20-F (512 para)](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG0xt5n59F99wpW-mttD-ub_qWMZRsUvQVzTl_GDzxMtSBCXVeGIbfUk4sVPO-oEUTKag27cTVWqsDHibnu6sBfMdVxEUgkZFHRN45uWJ01vfhsxmNC37vsHTTLE-AF2TADBJSzVyuy9tHcIEkadsusXAJKmsjNeMG1oiRfaO9F5Ow=))
4. **EE Times (2008-05-29)** — *"Advantest Doubles Dynamic Test Handler Throughput"*, M6242 공식 발표, T5588 연동, 42,200 UPH, M6241 대비 2배, 복합 암
   - 출처: `eetimes.com` ([EE Times Press Coverage](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFVMRV9qrZl8UwRxbbDYiAXr3eWZwARImocMze2Epy2riAaWjAykMygw7XXGUaLdCccHPX-d5-VYPXxzYYOxTQ3CUZ6lBTJ_vwvnGITu2lvbq7_gbM76GZ9DBmHw2Q4ITcGl2lT3yab2uWHtISQR91sR9LoephNNhzsfdEoGlp94Q==))
5. **Evertiq (2011-07-04)** — *"Advantest starts test handler manufacturing in South Korea"*, ATK 천안 공장 M6242 1호기 출하, 월 10대 생산능력
   - 출처: `evertiq.com` ([Evertiq Cheonan Report](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFBcdHKfdou1H3ZnZuXkoU7-SxXjPNgmBDqo4w6cE7gmQd_qmJjgvBMn312AR-1Gw-PsosFl2kZ-_gj7xcad5BudM7bMX9tmVwjieEsAKyTXjhMj35bZQ==))
6. **미국 관세국경보호청 CBP New York Ruling Letter `N280220` (2016-09-16)** — Advantest M6242 / M4841 / M4742 관세 분류(HTSUS 9030 / 9030.82.0000), 독립 테스터 도킹 및 핸들링 동작 기술
   - 출처: `cbp.gov` ([CBP Ruling N280220](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFWwImzu9njmpfedEpy_l2Cur-A9D7jLd7_VsOW7ZVAGzOUG8bVWfXpfV67HKNFBY_8QOXuptCOoOc6gkBEB4M-JkX3JHBu_LgpeHsBSg5ZEenb0IVgxGT9lOWW))

### Tier B — 실장비 매니페스트 / 중고 브로커 / OSAT / 애프터마켓
7. **GAT Asset Taiwan Limited (`GATT10006`, S/N `810108421`)** — `Tray Stocker: 9 Stockers`, Soak/Test/Exit Chamber, Loader/Unloader P&P + Buffer Unit, `-55 Low Temp Unit`, `LN2 Inlet (Rear Side)`, `Dry Air TH Unit`, `Test Head Stand (T5588/T5587/T5383)`, 공식 파트번호 일람
   - 출처: `gat-asset.com` ([GAT Asset M6242 Config Sheet](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGWNxvP45P2Eua2K0w8TT-uXXu5Iph4iEgMD7w_a_8raP23csxwVl3d3Re-nEl4SKfgc4g80ttSWcigNUYgddU3KhWEqhXH2vXmHuK5m-lfl9qwugU8dcsfjwiryucp9yXvrA==)), ([GAT Asset M6242 Subsystem Spec](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGQErJjKe1KZpVXWCzy_pxNpQEZwXMyP5489zywoP77FyNlMqCI7HOS6CuTZCl1CqdGI1fu82Yvtz6Jgh8Fogc_5v5PoCw8JEk17vmVxIFJi-jPPsbZYp989GUdKH0fFjV0ig==))
8. **Lync Semi** — M6242/M6243 사양 요약(BGA/CSP/TSOP1, 최대 512 para, 42,200 UPH, ±1.5°C, M6241 대비 정밀도 25% 향상)
   - 출처: `lyncsemi.com` ([Lync Semi M6242 Spec](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFcjpBt2UzmZHYhHEV2o0c9aN2HSitvNfnqcCbj3AIglCfuJ5yy-al-RYF1Focxg2WLSJUtonCoLMcZh6BQiEbM9T4F2ZNk_q6_Dl93B8KBRekDWTIxfbWS6mRNA3oZhZI4lU-1V0QF7Ge1YN-zMtRHY5v-8ds=))
9. **Bridge Tronic Global** — M6242 사양(BGA/CSP/TSOP1, 최대 512 para, −40~+125°C, 옵션 −55~+125°C)
   - 출처: `bridgetronic.com` ([Bridge Tronic M6242 Listing](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE02-Me-AjqoA_ouoVccN1JdICvq3HRYyvHmcIQwIDrO2wBE2GfZ-sgFlaYclTvdMyRxVUap7JBxthVofOZObuDua9BEYpEoeiyrQxcV6EmFNw2Tc1X7hNtX_n38RS9WRmBbA==))
10. **CAE Online** — M6242 / M6243 중고 리스팅(표준 JEDEC 트레이, −40~+125°C, T5503 번들, 2012~2013년식)
    - 출처: `caeonline.com` ([CAE Online M6242 Listing](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGBBflA7FQU_LfK4Soopc9ibMVhp3mMr86T-4G5ZWMUmkhrxKqw67NkdL5jWQeMRpQ50w0gbxNiqjPN7E2u-i5TnJFZf0JoAACAghQ1aBkTVeQujxVDyStriDiqq9_X4O-O1VTd7RCGcPTHgwJIlE2LGLbIzwO4))
11. **ChipMOS Technologies** — OSAT 메모리 테스트 장비 라인업(M6242/M6243, 42,200 UPH, ±1.5°C)
    - 출처: `chipmos.com` ([ChipMOS Equipment Spec](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGJInEVlinU0vVbCzz7VTvch2a4unTFfuyRn-tIdTiCm7j9D1KkVJviXxNAM7JQXNpJEVrh111vfOKhd_h6YHiuyttnMPJtVrfggjvE3P0UhyW7Ijnf7BTOiL2T_pswDYilipaQ3bd8Bp9tmlAv0CqIIA==))
12. **SemiStar Corp & TOMO TECH & Hiroi Asia** — T5588/T5503HS 테스트 셀 연동, DSA/Hi-Fix/Socket Guide 인터페이스, M6242 P-turn·Vibrator·Picker 현장 개조, M6243 MP Base/Matchplate
    - 출처: `semistarcorp.com` ([SemiStar Test Cell](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGBBKafMIkU__qLsDzsMk72_V_EUtJqrN34zC5-nLvSvnRmiarDqi3y_Pcr9RqcA0QhyqUsQFePCXIq_f7FJ30sJeUWXHrp-10hiURjaTvlxBVcTcZzodn5kdsTP3RcdosAqoCClrl_uMmMARl2l5mZooo7bcBdq_c=)), `tomotech.co.kr` ([TOMO TECH Interface](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE6lo5ewp0GoLixLSBfYhL_UhYZag9xH0HnmzmaOn09PgV5WYhtjMnQh2nP_EBJ8jekgX_VAsOQTRbKUwccWBXlNro-n9RO87kJ2-AO5kEfIy0ipR1H3YqYqG84IXF0Mjk=)), `hiroiasia.com` ([Hiroi Asia M6242/M6243 Mods](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFKuekLKtVggc49oOO0hbrwqu5w0PEs0P4P4KT8z4uc6-ATZXvGs6LSDtpqBbeIZj1dprSI3B-H2BnKL6wCn-qm_nTzMScRfXylb3JOpY6Ii7IPPHoFAmMoDJNYIbhQqysJfzlQSpJE))

### Tier C — Advantest 공개 특허 (구조 참고용; M6242 모델명 비명시)
13. **US20080106293A1 / US7642795B2** (Advantest Corp., 2008) — *Drive Method And Drive Circuit Of Peltier Element, Attaching Structure Of Peltier Module And Electronic Device Handling Apparatus*: Soak(`101`)/Test(`102`)/Unsoak(`103`) 챔버, Test Chamber 하부 테스트 헤드 도킹, 로더(`300`)/언로더(`400`) X-Y 컨베이어(`304`/`404`), `STK-B`/`STK-E`/`STK-1~8` 스토커 및 엘리베이터(`204`).
    - URL: https://patents.google.com/patent/US20080106293A1/en / https://patents.google.com/patent/US7642795B2/en
14. **US20080074118A1** (Advantest Corp., 2008) — *Pick-And-Place Mechanism Of Electronic Device, Electronic Device Handling Apparatus And Suction Method Of Electronic Device*: 진공 흡착 헤드, 병진 액추에이터, Hi-Fix 인터페이스.
    - URL: https://patents.google.com/patent/US20080074118A1/en
15. **WO2007007406A1** (Advantest Corp., 2005 출원 / 2007 공개) — *Electronic Component Test Equipment*: 분류 스토커·더미 저장부·빈 트레이 이송 제어.
    - URL: https://patents.google.com/patent/WO2007007406A1/en
16. **WO2007077807A1 & JP4222442B2** (Advantest Corp.) — 테스트 헤드 착탈 장치 및 전자부품 시험장치용 인서트.
    - URL: https://patents.google.com/patent/WO2007077807A1/ja / https://patents.google.com/patent/JP4222442B2/ja
17. **CN100520426C** (Advantest Corp.) — 커스터머 트레이(`KST`) ↔ 테스트 트레이(`TST`) 인서트·트레이·스토커(`201`/`202`) 구조.
    - URL: https://patents.google.com/patent/CN100520426C/en
18. *(타사 특허 구분 주의)* **US20090153168A1** (512-chip 정방형 Hi-Fix/테스트 트레이 매트릭스)는 Advantest가 아닌 **Mirae Corporation(미래산업)** 특허이므로 Advantest M6242 근거로 혼용하지 않음.
