# Advantest M6242 / M6243 (및 M6xxx · M4841 형제 아키텍처) 심층 기술 감사 보고서

- **문서 위치**: `docs/deep-audit-m6242.md`
- **조사 범위**: **Advantest M6242 / M6243** 다이내믹 메모리 테스트 핸들러 및 동세대·형제 아키텍처(**M6241 / M6245 / M6541 / M5241 / M4841 / M4871**)에 대한 다중 1차 출처(USPTO/JPO/WIPO/CNIPO Google Patents, SEC Form 20-F, 미국 관세청 CBP Ruling, 공식 제품/체인지킷 브로슈어, Advantest Technical Report 맥락, 실장비 매니페스트 및 현장 스페어파트·C.O.K 카탈로그) 교차 검증 및 현재 3D 시뮬레이터(`handlerSpecs.js`, `model-m6242p`, `detail-3d`) 정밀 괴리 감사
- **출처 표기 규약 (Strict Provenance Tagging)**:
  - **`[공식/특허/논문 확인]`**: Advantest 공식 문서/발표, SEC Form 20-F, 미국 CBP 관세 판례(`N280220`), Advantest Corporation 단독 양수 특허(US/JP/WO/CN), 실물 장비 매니페스트(`GAT Asset GATT10006`), 현장 스페어파트·C.O.K 카탈로그(`SYSTA`, `TOMO TECH`, `Hiroi Asia`, `Reid-Ashman`)에서 직접 검증된 사실.
  - **`[동급 추정]`**: NDA 설치 매뉴얼·내부 기계 도면 비공개(Tier D)로 인해 직접 수치가 공개되지 않아, Advantest 특허 일반 구조·형제기(M4871/M4841/M6245) 공식 사양·반도체 테스트 물리 법칙(접촉 하중, 사이클 타임 역산 등)으로부터 공학적으로 도출한 추정치.

---

## 0. 총괄 요약 (Executive Summary) & 모델 계보 교차 검증

### 0.1 Advantest M6xxx / M48xx 핸들러 계보 및 핵심 제원 대조

| 모델명 | 발표 / 세대 | 대상 소자 | 최대 처리량 (UPH) | 동시 측정 (Para) | 온도 범위 및 정밀도 | 핵심 아키텍처 특징 | 출처 구분 |
|---|---|---|---|---|---|---|---|
| **M6241** | 전세대 (2000년대 중반) | DRAM (BGA/CSP/QFP/SOIC) | ~20k 급 (M6242의 1/2 이하) | 128~256P급 | M6242 대비 온도 정밀도 25% 낮음 | SCARA 기반 로보틱스, 기존 메모리 핸들러 플랫폼 | `[공식/특허/논문 확인]` (Advantest, EE Times, CAE) |
| **M6242 / M6243** | **2008-05-29 발표** (2011-07 한국 천안 ATK 공장 양산 1호기 출하) | **양산 DRAM** (DDR2/DDR3/DDR4, BGA, CSP, TSOP1) | **최대 42,200 UPH** (M6241 대비 2배+) | **표준 512P** / **SEC 20-F 최대 768P** / 실물 **256P 키트** (`SH4-913259`) | **−10~+100°C (±1.5°C)**, 표준 **−40~+125°C**, LN2 옵션 **−55~+125°C** | 최적화된 **복합 암(Complex Arm)**, 실물 **9 Stockers**, **수평 하부 도킹(Horizontal Bottom-Up)**, 대형 HMI | `[공식/특허/논문 확인]` (Advantest, SEC 20-F, EE Times, Evertiq, CBP N280220, GATT10006) |
| **M6245** | 2014년 말 발표 (후속) | 차세대 DDR / Flash (0.3mm 미세 피치) | 고스루풋 고속 양산 | 512P급 | **−20~+100°C (±1.0°C)**, 확장 −40~+125°C (**Dual-Fluid Design**) | **0.3mm 볼 피치 비전 정렬(Visual Alignment System)** 최초 본격 도입, 자동 재검사(Auto-Retest) | `[공식/특허/논문 확인]` (Advantest, Kipost, Industrie.de) |
| **M5241** | 최신 (AI 메모리 세대) | AI 메모리 / DDR5 / 고밀도 패키지 | **최대 46,000 UPH** | **최대 512P** | 표준 −40~+125°C (확장 옵션) | **수직 도킹(Vertical Docking)**, T5801 연동 | `[공식/특허/논문 확인]` (Advantest) |
| **M4841** | 형제 SoC/MCU 플랫폼 | 차량용 SoC / MCU / DSP (BGA/CSP/QFP) | **최대 18,500 UPH** (Test ≤ 3s) | **16 ~ 32P** | 표준 −40~+125°C (옵션 **−55~+175°C**) | **ATC 2.0 (Active Thermal Control)** 발열 보상, 멀티사이트 병렬 | `[공식/특허/논문 확인]` (Advantest, Dempa Digital) |
| **M4871** | 형제 SoC/Fine-Pitch 플랫폼 | QFP/LGA/CSP/QFN/BGA | **최대 15,000 UPH** (`Index ~0.87s` @ 0s test) | 표준 16P (옵션 32P) | 25~125°C (±1.0°C, T-Pusher) | **본체 ~2,050 kg + 칠러 ~1,035 kg**, 칠러 `1530×1030×1765 mm`, **표준 6 스토커(최대 10)**, CDA `0.49~0.69 MPa`, 3상 200-220V | `[공식/특허/논문 확인]` (Advantest M4871 브로슈어 / JAD Group) |

> **모델명 `M6242P` 판정 (`[공식/특허/논문 확인]` vs 미확인)**:
> - Advantest 공식 웹사이트, SEC Form 20-F, 미국 관세청 CBP Ruling `N280220`, 글로벌 브로커 어디에서도 `M6242P`는 공식 카탈로그 모델명으로 확인되지 않는다. 공식 모델명은 **`M6242 / M6243`** 이다 `[공식/특허/논문 확인]`.
> - 실장비 매니페스트(`GAT Asset GATT10006`, S/N `810108421`)에서 확인된 시스템 소프트웨어 품번이 **`PHDL62-42PAWS`** 이므로, `M6242P`는 현장·고객사 내부 파생 호칭일 가능성이 높으나 공식 표기는 `M6242 / M6243` 기반으로 명시해야 한다 `[공식/특허/논문 확인]`.

---

## 1. Stocker & Tray Transfer / Buffer / Replace Unit 심층 분석

### 1.1 정확한 스토커 수 (8 vs 9?) 및 구성
- **실장비 확인치 — 9 Stockers `[공식/특허/논문 확인]`**:
  - 대만 반도체 자산 매각 전문사 **GAT Asset Taiwan Limited**의 실물 Advantest M6242 구성 명세서(`Asset ID: GATT10006`, S/N `810108421`)에 **`Tray Stocker: 9 Stockers`** 및 **`Standard Loader Stocker (P/N: SH4-913705)`** 가 명시되어 있다.
- **Advantest 특허 매거진 아키텍처 `[공식/특허/논문 확인]`**:
  - `US20080106293A1` / `US7642795B2` (Advantest Corp., Takashi Hashimoto), `CN100520426C`, `WO2007007406A1`의 IC 매거진부(`200`)는 **시험 전 IC 스토커(`STK-B`, 통상 2베이)**, **빈 트레이 스토커(`STK-E`, 통상 2베이)**, **시험 후 분류 스토커(`STK-1`~`STK-8`, 최대 8개 카테고리)** 로 구성된 모듈형 매거진 배열을 기술한다.
  - 형제기 **M4871** 공식 브로슈어에서도 표준 6 스토커 → 옵션 최대 10 스토커 확장 구조가 확인된다 `[공식/특허/논문 확인]`.
- **9개 스토커의 기능 배분 `[동급 추정]`**:
  - `GATT10006`에는 총 `9 Stockers`만 기재되고 베이별 배분은 비공개(Tier D)이다. 다만 `STK-B` / `STK-E` / `STK-1~n` 특허 구조와 표준 메모리 양산 BIN 구성을 교차하면, **`Load 2 + Empty 1 + Unload/BIN 6` (예: Good×3~4, Retest×1, Fail×1~2)** 또는 **`Load 2 + Empty 2 + Unload/BIN 5`** 배분이 가장 유력하다 `[동급 추정]`.

### 1.2 스토커 엘리베이터 구동 방식 (Timing Belt / Chain / Ball-Screw / Pneumatic?)
- **특허 검증 — 하부 침입형 수직 엘리베이터 + 볼스크류(Ball-Screw) 구동 `[공식/특허/논문 확인]`**:
  - `US7642795B2` / `US20080106293A1`, `CN100520426C`, `WO2007077807A1`, `JP4222442B2`에서 각 스토커는 상하가 개방된 프레임형 **트레이 지지체(`203`, Tray Support Frame)** 와 그 하부에서 내부로 침입해 적층된 **커스터머 트레이(`KST`) 스택만** 상하로 승강시키는 **엘리베이터(`204`)** 로 구성된다.
  - 회전 운동을 직선 승강으로 변환하는 기구로 **볼스크류(ボールねじ / Ball-Screw)** 구동 실시례가 Advantest 핸들러 특허에 명시되어 있다 `[공식/특허/논문 확인]`.
- **현장 스페어파트 검증 — 타이밍 벨트(Timing Belt) 실재 확인 `[공식/특허/논문 확인]`**:
  - 국내 반도체 중고·스페어파트 카탈로그 **SYSTA (`systa.kr`)** 실재고 데이터에서 Advantest M6243용 정품 타이밍 벨트 **`YBT-017507`** 및 **`YBT-017508` (`[ADVANTEST] M6243 TIMING BELT`)**, 와셔 **`YGR-020910-1`**, 포토 마이크로 센서 **`DCB-ES16431X01`** 이 확인되었다.
  - 이는 M6242/M6243의 승강 전동(서보/스테핑 모터 ↔ 볼스크류 풀리 전동) 또는 수평 트레이 이송 암/셔틀 구동부에 **타이밍 벨트가 실제로 병용**됨을 입증한다. 따라서 M6242를 "순수 직결 볼스크류 전용(벨트 무사용)"으로 단정하는 것은 부정확하며, **볼스크류 + 타이밍 벨트 감속/이송 전동 병용 구조**로 기술하는 것이 정확하다 `[공식/특허/논문 확인]` / `[동급 추정]`.

### 1.3 측면 클램핑 클로 / 파울(Side Clamping Claws / Pawls / 爪)
- **특허 검증 `[공식/특허/논문 확인]`**:
  - Advantest 특허 **`JP4417470B2`**, **`JP4054473B2`**, **`JPH11297791A`** (*トレイ移送アーム、電子部品ハンドリング装置および電子部品試験装置*), **`US6522125` / `US20010054891`** (발명자 Makoto Sagawa, *Tray transfer arm, electronic component testing apparatus and tray transfer method*), **`US6237783`** (*Apparatus for storing customer trays*), **`US6070731` / `US6354792`** (*IC receiving tray storage device and mounting apparatus*)에서 두 층위의 클로/파지 기구가 확인된다:
    1. **스토커 프레임 내 측면 지지 클로(Retractable Claws / Hooks / 爪)**: 엘리베이터(`204`)가 트레이 스택을 승강할 때, 최상단(또는 지정단) 트레이를 분리하거나 하부 트레이 교체 중 상부 스택을 일시 파지·지지하여 트레이 기울어짐(Tilt)·낙하·잼(Jam)을 방지한다.
    2. **트레이 이송 암(`205`) 파지 클로 및 클램프(Gripping Claws / Clamp)**: 이송 암 양측의 가동 클로가 커스터머 트레이(`KST`) 외곽 플랜지를 물리적으로 맞물려(Engage) 클램핑함으로써, 고속 X축 수평 주행 중 트레이 이탈과 위치 틀어짐을 방지한다.
  - 또한 Advantest 공식 Change Kit 항목인 **`C-Tray Adjust`** 가 고객 트레이 외형 치수 공차에 맞춰 가이드 폭과 클램프 데이텀을 기계적으로 정밀 구속한다 `[공식/특허/논문 확인]`.

### 1.4 Tray Transfer Arm의 정확한 주행 경로 (`Stocker ↔ Load/Unload Stage` vs `Stocker ↔ Stocker`?)
- **핵심 특허 검증 — `Stocker ↔ Base Substrate Window (Setting Elevator)` 경로가 주축! `[공식/특허/논문 확인]`**:
  - Advantest의 핵심 특허군(`US20080106293A1 / US7642795B2`, `CN100520426C`, `US6522125 / US20010054891`, `WO2007007406A1`)은 커스터머 트레이(`KST`) 이송 시퀀스를 다음과 같이 명확히 정의한다:
    1. **스토커 상승**: 시험 전 스토커(`STK-B`) 내부 엘리베이터(`204`)가 적층된 커스터머 트레이를 들어 올려 최상단 트레이를 이송 높이에 맞춘다.
    2. **스토커 → 로더 윈도우 하부 이송 (`Stocker → Loader Window Stage`)**: X축으로 왕복 주행하는 **트레이 이송 암(`205`, Tray Transfer Arm)** 이 스토커에서 커스터머 트레이 1매를 파지해 장비 베이스 기판(`105`)의 **로더 윈도우(Window Portion)** 직하에 위치한 **트레이 세팅 엘리베이터(Tray-Setting Elevator)** 로 수평 이송한다.
    3. **윈도우 상면 노출**: 트레이 세팅 엘리베이터가 커스터머 트레이를 위로 밀어 올려 베이스 기판 상면 개구부(Window)에 노출시키면, 상부 로더 X-Y P&P가 디바이스를 픽업해 테스트 트레이(`TST`)로 옮긴다.
    4. **빈 트레이 회수 및 언로더 윈도우 공급**: 비워진 커스터머 트레이는 세팅 엘리베이터 하강 후 이송 암(`205`)이 회수하여 **빈 트레이 스토커(`STK-E`)** 로 반납하거나, 직접 **언로더 윈도우(Unloader Window)** 하부 세팅 엘리베이터로 이송한다.
    5. **만재 BIN 트레이 회수 (`Unloader Window Stage → Post-Test Stocker`)**: 언로더 윈도우에서 특정 카테고리 IC가 가득 찬 커스터머 트레이는 세팅 엘리베이터 하강 후 이송 암(`205`)이 해당 **시험 후 분류 스토커(`STK-1~n`)** 상부로 옮겨 엘리베이터(`204`)에 적재한다.
  - **결론**: Advantest 구조에서 Tray Transfer Arm(`205`)은 단순히 스토커 간(`Stocker ↔ Stocker`)에 트레이를 던지는 기구가 **아니라**, **전면 스토커 열(Magazine) ↔ 장비 데크의 로더/언로더 윈도우 세팅 스테이지(Working Stage)** 사이를 중계하는 **기판 하부/후방 X-Y 트레이 셔틀**이다. (`Stocker → Stocker` 이동은 빈 트레이 재고 이동 등 예외적 보조 동작에 불과하다.)

### 1.5 `Buffer Unit`, `Replace Unit (N Pitch) SH4-913993`, `Ionizer Kit SH4-913885`의 정확한 역할
| 부품 / 유닛명 | Advantest 코드 | 1차 출처 | 검증된 정확한 공학적 역할 | 출처 구분 |
|---|---|---|---|---|
| **`Buffer Unit` & `UL Buffer`** | 매니페스트 항목 (`Device Carrying Unit`) / C.O.K 품목 (`UL Buffer`) | `GAT Asset GATT10006`, `TOMO TECH` M6242 C.O.K, `JP4222442B2`, `US7495463B2`, `US5307011A` | ① **언로더 버퍼(UL Buffer)**: 테스트 후 희소 카테고리(Retest/특수 Fail BIN) 디바이스를 임시 적재하거나, 만재 커스터머 트레이 교체 중에도 언로더 P&P가 멈추지 않도록 완충하는 **패키지 전용 C.O.K 버퍼 스테이지**. ② `US7495463B2`에서는 언로딩 버퍼가 테스트 트레이 리턴 경로와 충돌하지 않도록 가동 공간 밖으로 대피(Retract)하여 사이클 타임을 단축함. | `[공식/특허/논문 확인]` |
| **`Replace Unit (N Pitch)`** | **`SH4-913993`** | `GAT Asset GATT10006`, `US5290134A` | 단순 유지보수 예비품이 아니라, Advantest 핸들러 용어에서 **"피치 변환/이적재 치환 유닛(N Pitch = Narrow Pitch / 다중 피치 변환 스테이지·헤드)"**. JEDEC 고객 트레이(`C-Tray`)의 조밀한 피치와 테스트 트레이(`TST`)의 넓은 소켓 피치 사이의 X/Y 간격 차이를 기계적으로 치환(Replace/Pitch-Convert)하고, 패키지 품종 전환 시 해당 N-Pitch 전용 모듈을 교체 장착하는 어셈블리. | `[공식/특허/논문 확인]` (`SH4-913993` 코드·명칭) / `[동급 추정]` (내부 링크 상세) |
| **`Ionizer Kit` & SW** | **`SH4-913885`** / **`SH8-110192`** | `GAT Asset GATT10006`, M4871 ESD Spec (`<±30V~<±100V`) | 고속 트레이 마찰·진공 흡착·건조공기(`Dry Air TH Unit`) 퍼지 환경에서 누적되는 정전기(ESD)를 중화하는 이오나이저 바/노즐 키트(`SH4-913885`) 및 이온 밸런스/알람 감시 소프트웨어(`SH8-110192`). 로더/언로더 및 트레이 이송 구간에 설치되어 DRAM 게이트 산화막 ESD 파괴 및 칩 튐(Jumping) 방지. | `[공식/특허/논문 확인]` |
| **현장 개조 유닛 (`P-turn`, `Vibrator`, `Picker 개선`)** | 애프터마켓 개조 키트 | `Hiroi Asia (寬亞科技)` M6242/M6243 Mod 카탈로그 | ① **P-turn 개조**: 테스트/고객 트레이 방향 전환·이송부에서 발생하는 패키지/트레이 크랙 방지. ② **Vibrator 증설**: 포켓 안착 불량(미세 걸림) 해소용 진동 정렬 보조. ③ **Picker 개선**: 고속 금속 피커(Metal Picker) 타격에 의한 박형 BGA/CSP 패키지 크랙 저감. | `[공식/특허/논문 확인]` |

---

## 2. Loading & Unloading P&P Robots 심층 분석

### 2.1 암 기구학 (X/Y Gantry vs Dual Complex Arm)
- **공식 발표 — 최적화된 복합 암 메커니즘 (`Optimized Complex Arm Mechanisms`) `[공식/특허/논문 확인]`**:
  - 2008년 5월 29일 Advantest 공식 발표 및 EE Times 보도(*"Advantest Doubles Dynamic Test Handler Throughput"*)에 따르면, M6242는 전작 M6241(SCARA 기반) 대비 처리량을 2배 이상(**최대 42,200 UPH**, SEC Form 20-F 원문: *"shortens the time between tests to approximately half"*)으로 끌어올리기 위해 **테스트 후 양품/불량품 고속 분류에 최적화된 복합 암 메커니즘("optimized complex arm mechanisms")** 을 도입했다.
- **특허 기구학 — 로더/언로더 분리형 X-Y 컨베이어(갠트리) + 병진 액추에이터 `[공식/특허/논문 확인]`**:
  - `US20080106293A1 / US7642795B2`에서는 로더부(`300`)에 X-Y 컨베이어(`304`), 언로더부(`400`)에 X-Y 컨베이어(`404`)가 독립 배치된다.
  - `US7495463B2` (Advantest Corp., *System and method for transferring trays within a test handler*)는 **로딩 피커와 언로딩 피커를 물리적으로 분리된 구역에서 독립 구동**하여 상호 충돌 위험을 원천 차단하고 모션 제어를 단순화·고속화하는 아키텍처를 청구한다.
  - `US20080074118A1` (*Pick-And-Place Mechanism Of Electronic Device, Electronic Device Handling Apparatus And Suction Method Of Electronic Device*)은 진공 흡착 헤드 지지 기구와 병진 액추에이터(Translatory Actuator) 기반 픽앤플레이스 헤드를 개시한다.
  - **공학 해석 `[동급 추정]`**: M6242의 "복합 암(Complex Arm)"은 순수 원통좌표 SCARA 로봇이 아니라, **고강성 X-Y 직교 갠트리 레일 위에서 복수의 독립 가동 캐리지/암과 가변 피치 Z-헤드가 교대·병렬(Ping-Pong / Parallel) 동작**하여 이동 중 피치 변환과 이적재를 중첩(Overlap)시키는 고속 복합 직교 메커니즘으로 해석된다.

### 2.2 피커(노즐) 개수 (16 / 32 / 64?)
- **공개 현황**: Advantest 공식 자료, SEC 20-F, `GATT10006` 어디에도 M6242의 정확한 헤드당 피커(노즐) 개수는 공개되지 않았다 (**Tier D**).
- **특허 및 처리량 역산 기반 공학 추정 `[동급 추정]`**:
  - `JP4222442B2` 및 `US5290134A`는 가동 헤드 1기에 복수 본의 진공 흡착 헤드를 배열(통상 1×8, 2×4, 2×8, 4×4 등)하는 멀티-피커 구조를 기술한다.
  - **42,200 UPH 물리 사이클 검산**: `42,200 UPH = 11.72 devices/sec` (연속 평균). 512P 테스트 트레이 1장을 채우고(Load) 비우는(Unload) 허용 병렬 시간은 약 `43.68 s`이다(단, 256P 기준 `21.84 s`, 768P 기준 `65.52 s`).
    - 만약 로더/언로더가 **16-피커(2×8) × 듀얼 암(총 32 피커)** 으로 동작한다면, 512 DUT 이적재에 `512 / 16 = 32` 스트로크(암당 16스트로크 × ~1.5~2.0s/스트로크 = `24~32s`)가 소요되어 42,200 UPH에 여유 마진을 두고 도달 가능하다.
    - 8-피커 단일 암이라면 64스트로크(`~96~128s`)가 필요해 42,200 UPH 달성이 물리적으로 불가능하다.
  - 따라서 M6242 실기의 피커 총수는 **로더 16~32 피커, 언로더 16~32 피커(또는 32~64 피커급 멀티 헤드)** 영역으로 추정된다 `[동급 추정]`.

### 2.3 가변 피치 기구 (Variable Pitch Mechanism) & 진공/블로우 제어
- **가변 피치 메커니즘 `[공식/특허/논문 확인]`**:
  - Advantest 원천 특허 **`US5290134A`** (*Pick and place for automatic test handler*)는 상·하부 가이드에 장착된 다수의 진공 흡착 노즐(Suction Inlets) 사이에 **간격 가변 기구(Spacing/Pitch Adjustment Mechanism) 및 가변 스토퍼**를 결합하여, JEDEC 고객 트레이(`C-Tray`)의 좁은 피치와 테스트 트레이(`TST`)의 정밀 소켓 피치 차이를 이동 과정에서 동적으로 변환하는 기구를 개시한다.
  - 실장비 `GATT10006`의 **`Replace Unit (N Pitch) SH4-913993`** 가 이 협피치/다중피치 변환 모듈에 대응한다.
- **진공 흡착 / 블로우 제어 `[공식/특허/논문 확인]`**:
  - `US20080074118A1` 및 `US5290134A`의 진공 흡착 헤드는 개별 진공 라인(Vacuum)과 해제용 공기 분사(Air Blow) 솔레노이드 밸브, 진공압 센서를 통해 각 노즐의 칩 흡착/낙하/이중안착 여부를 판별한다.
  - 현장 개조(`Hiroi Asia`)에서 금속 피커 충격에 의한 패키지 크랙을 줄이기 위해 **탄성 컴플라이언스 스프링 및 비금속/완충 패드 개선 피커**가 적용됨이 확인되었다.

### 2.4 듀얼 언로더 (`UL-1`/`UL-2`) 배치 및 BIN 분류 경로
- **확인된 사실 `[공식/특허/논문 확인]`**:
  - `GATT10006` 매니페스트에는 `Device Carrying Unit` 하위에 **`Loader Pick & Place`**, **`Unloader Pick & Place`**, **`Buffer Unit`** 이 기재되어 있다.
  - `TOMO TECH` C.O.K 카탈로그에는 M6242용 **`Latch UL Opener`** 및 **`UL Buffer`** 가 명시되어, 언로더 측에 전용 래치 오프너와 언로더 버퍼가 존재함이 확인된다.
  - `JP4222442B2` 및 `US7495463B2`는 언로더부에서 테스트 결과(Pass / Retest / Fail 등 다중 카테고리)에 따라 선택적 진공 흡착·배출을 수행하되, 빈도가 낮거나 트레이 교체 중인 BIN은 **언로더 버퍼(`UL Buffer`)** 에 임시 적재해 처리량 저하를 막는 경로를 기술한다.
- **미확인 / 추정 영역 `[동급 추정]`**:
  - 현재 시뮬레이터가 구현한 **"좌/중앙 `UL-1 (Pass Priority)` + 우측 `UL-2 (Multi-BIN RT/NG)` 독립 2기 언로더 + 2개 언로드 베드(`Unload Bed 1/2`)"** 는 M6242의 42,200 UPH 고속 분류를 설명하는 유력한 공학적 모델이나, **Advantest 공식 문서나 매니페스트에서 언로더 대수가 `2기(UL-1/UL-2)`로 확증된 바는 없다** (`[동급 추정]`으로 격하 표기 필요).

---

## 3. Test Tray & Carrier Loop 심층 분석

### 3.1 512P / 768P 테스트 트레이 구조 (Al Frame, Stiffener, Insert, Latch)
- **병렬도(Parallelism) 3단계 공식 검증 `[공식/특허/논문 확인]`**:
  1. **256 para**: 실물 매니페스트 `GATT10006`의 **`256 Para Match Plate Base (SH4-913259)`** 로 현장 실운용 확인.
  2. **512 para**: Advantest 공식 제품 페이지, Lync Semi, Bridge Tronic, SEC Form 20-F 표준 카탈로그 스펙.
  3. **768 para**: **Advantest SEC Form 20-F** 공식 연차보고서 원문: *"The M6242 test handler for test systems for memory semiconductors, including DDR3-SDRAM, can handle up to **768** semiconductors at a time."*
- **프레임 및 구조 재료 현장 검증 `[공식/특허/논문 확인]`**:
  - 한국 정밀가공·C.O.K 전문사 **TOMO TECH (`tomotech.co.kr`)** 카탈로그에 M6300/M6500/**M6242/M6243 SERIES** 전용 가공 부품으로 **`TEST TRAY`**, **`STIFFENER`**, **`AL(Duralumin) SB FRAME`**, **`SOCKET GUIDE (4DT, 8DT, 12DT)`** 가 명시되어 있다.
  - 즉, 테스트 트레이 및 보강 구조는 극한 온도(`-55~+125°C`) 열변형과 512P/768P 동시 가압 하중을 견디기 위한 **고강성 두랄루민(Al Alloy) 프레임 + 스티프너(Stiffener)** 구조이다 `[공식/특허/논문 확인]`.
  - *(타사 특허 혼용 주의)*: `US20090153168A1` (512-chip 정방형 Hi-Fix 및 테스트 트레이 매트릭스)는 Advantest가 아닌 **미래산업(Mirae Corp.)** 특허이므로 Advantest M6242의 1차 근거로 인용해서는 안 된다.

### 3.2 인서트(Insert) 및 래치(Latch) 유지 기구
- **특허 및 공식 Change Kit 검증 `[공식/특허/논문 확인]`**:
  - Advantest 특허 **`CN100520426C`** (*Insert, tray, and electronic component handling device*) 및 **`JP4222442B2`** (*電子部品試験装置用インサート*)는 테스트 트레이 프레임 내부에 다수의 모듈형 **인서트(Insert)** 를 **미세 유동(Floating)** 가능하게 장착하고, 각 인서트 포켓에 IC 패키지를 위에서 눌러 고정하거나 회전 개방하는 **래치 / 압착 부재(Latch / Pressing Member)** 를 구비한 구조를 상세 기술한다.
  - Advantest 공식 Change Kit 목록의 **`Latch Opener`** 및 `TOMO TECH`의 **`Latch UL Opener`** 가 로딩/언로딩 스테이션에서 인서트 래치를 일괄 개폐한다.
  - 플로팅 인서트는 `-55~+125°C` 열팽창 편차를 흡수하고, 테스트 사이트 진입 시 매치 플레이트/소켓 가이드 핀(`Socket Guide 4DT/8DT/12DT`)에 의해 각 사이트가 독립적으로 미세 자가정렬되도록 설계된다 `[공식/특허/논문 확인]`.

### 3.3 순환 루프 (Load → Soak → Contact → Desoak/Exit → Unload → Empty Return)
- **특허 및 실장비 검증 `[공식/특허/논문 확인]`**:
  - `US5307011A`, `US7495463B2`, `US7642795B2`, `GAT Asset GATT10006` 교차 결과, M6242 테스트 트레이(`TST`)의 순환 경로는 다음과 같다:
    1. **Loader Stage (`300`)**: `Set Plate` 정렬 및 `Latch Opener` 개방 상태에서 커스터머 트레이(`KST`) → 테스트 트레이(`TST`)로 미검사 IC 로딩.
    2. **Soak Chamber (`101`)**: 로딩 완료 테스트 트레이가 단열 셔터를 통해 수평 진입, 내부 수직 엘리베이터 스택을 단계별 통과하며 열평형 달성.
    3. **Test Chamber (`102`)**: 테스트 트레이가 **수평 자세 그대로** 테스트 사이트로 수평 슬라이드 인덱싱되어 하부 Hi-Fix 소켓 위에 위치, 상부 푸셔 하향 가압으로 256/512/768P 동시 컨택 테스트 수행.
    4. **Exit / Unsoak Chamber (`103`)**: 시험 완료 트레이가 우측 `Exit Chamber` (`GATT10006` 공식 명칭; 특허상 `Unsoak Chamber`)로 수평 진출 후 수직 엘리베이터에서 상온 복귀(가열/환기·결로 방지).
    5. **Unloader Stage (`400`)**: `Latch UL Opener` 개방 후 언로더 P&P가 BIN 판정 결과에 따라 커스터머 트레이 및 `UL Buffer`로 고속 분류 배출.
    6. **Empty Return Loop**: 비워진 테스트 트레이가 리턴 셔틀/컨베이어(및 `Hiroi Asia`에서 확인된 트레이 방향전환/이송부 **`P-turn`** 구간)를 거쳐 다시 Loader Stage로 복귀.
- **미확인 영역 (Tier D)**: Soak / Exit 챔버 내부의 정확한 테스트 트레이 수용 매수(예: 6단 vs 8단 vs 10단) 및 테스트 트레이 외형 치수(mm)는 공개 문헌에서 미확인이다 `[동급 추정]`.

---

## 4. Thermal Chamber & Horizontal Contact Site 심층 분석

### 4.1 Soak / Test / Exit(Unsoak) 챔버 온도 사양, 기류, LN2 / 히터 / 제상(Defrost)
- **공식 및 실장비 검증 사양 `[공식/특허/논문 확인]`**:
  - **공식 온도 정밀도**: **`±1.5°C`** (설정 범위 **`-10°C ~ +100°C`** 기준, 전작 M6241 대비 정밀도 약 **25% 향상** — Advantest 공식, SEC Form 20-F, Lync Semi, ChipMOS). *(참고: 일부 연도 SEC 20-F에는 `±2.0°C` 범위 표기 병존; 후속 M6245는 Dual-Fluid로 `-20~+100°C ±1.0°C` 달성)*
  - **표준 운전 온도 대역**: **`-40°C ~ +125°C`** (CAE Online, Bridge Tronic, ChipMOS, SemiStar).
  - **극저온 확장 옵션**: **`-55°C ~ +125°C`** (`-55 Low Temp Unit` 옵션, `GAT Asset GATT10006`, Bridge Tronic).
  - **실장비 확인 열제어 하드웨어·SW (`GATT10006`)**:
    - 챔버 구성: **`Soak Chamber` / `Test Chamber` / `Exit Chamber`** (3분할 단열 챔버)
    - 극저온 냉각 계통: **`-55 Low Temp Unit`**, **`LN2 Valve / LN2 Inlet (Rear Side)`** (**후면 인입** 확인!)
    - 제습/결로 방지 계통: **`Dry Air TH Unit`**, **`Air Flow Meter`**
    - 열제어 SW 옵션: **`Minimum Setting Temp Software (SH8-110200)`**, **`Temperature Measurement Software (SH8-110190)`**
  - **열제어·결로 방지 메커니즘 (`US20120169363A1`, `US5307011A`, `US7642795B2`)**:
    - 고온 시 핀-튜브 전기 히터 + 강제 대류 순환 팬으로 테스트 트레이 층간 균일 온도장을 형성하며, 일부 Advantest 매치 플레이트/푸셔 블록에는 온도 제어 공기를 DUT에 직접 공급하는 통기공(Air-Passage Holes)이 설계된다.
    - 저온(`-10°C ~ -55°C`) 시 후면 인렛으로 유입된 **액체질소(LN2)** 를 계량 밸브/매니폴드를 통해 증발 분사하고, **`Dry Air TH Unit`** 이 저이슬점 건조 공기를 챔버 및 출구에 양압 공급하여 성에(Frost) 생성을 억제한다.
    - 시험 완료 트레이는 **`Exit Chamber` (Unsoak Chamber)** 에서 상온 근접 온도까지 복온(저온 후 가열, 고온 후 냉각) 및 결로 방지 퍼지를 거친 뒤 언로더로 배출된다.
  - **참고 유틸리티 기준 (형제기 M4871 공식 사양 `[공식/특허/논문 확인]`)**:
    - M6242의 kVA/CDA/LN2 정량 소비량은 비공개(Tier D)이나, 동사 형제기 M4871은 `CDA 0.49~0.69 MPa`, `핸들러 전원 3상 200~220V 30A` (칠러 별도 50A×3) 기준을 사용한다.

### 4.2 512P Horizontal Bottom-Up Contact, 푸셔 하중(kN) 공학 검산, Match Kit
- **수평 하부 도킹 및 하향 가압 구조 `[공식/특허/논문 확인]`**:
  - **미국 관세청 CBP Ruling `N280220` (2016-09-16)**, `GAT Asset GATT10006` (`Test Head Stand`), `Advantest US7642795B2` / `US20080106293A1`에서 M6242의 컨택 구조가 **100% 수평 하부 도킹(Horizontal Bottom-Up Docking)** 임이 검증된다:
    - 대형 ATE 테스트 헤드가 핸들러 `Test Chamber (102)` **직하부(underneath)** 에 수평 배치되어 상향으로 도킹된다.
    - 상부의 **Z-axis Drive Unit / Drive Plate** 가 탄성 지지된 **Match Plate + Adapter + Pusher** 어셈블리를 수직 하향(`-Y`)으로 눌러, 수평 정지된 테스트 트레이 내 256/512/768개 DUT의 솔더볼/리드를 하부 **Hi-Fix / Socket Board** 컨택터에 동시 압착한다.
  - **공식 Change Kit & 현장 C.O.K 부품 `[공식/특허/논문 확인]`**:
    - Advantest 공식 Change Kit: `Match Plate`, `Set Plate`, `Latch Opener`, `Stocker`, `C-Tray Adjust`.
    - 실장비 `GATT10006`: **`256 Para Match Plate Base (SH4-913259)`**.
    - 현장 C.O.K (`TOMO TECH` / `Hiroi Asia`): **`MP Base and Matchplate`**, **`Pusher Base`**, **`Socket Guide (4DT, 8DT, 12DT)`**, **`Hi-Fix (CCN, SBC)`**, **`DSA`**, **`Pogo Tower`**.
- **512P / 768P 푸셔 가압 하중 (kN / kgf) 정량 물리 검산 `[동급 추정]`**:
  - M6242의 절대 푸셔 하중(kN)은 사내 매뉴얼 비공개(Tier D)이나, Advantest 컨택터 기술 자료에 공개된 **핀당 접촉 하중 `10 ~ 35 gf/pin`** (`[공식/특허/논문 확인]`)을 양산 DRAM FBGA 패키지에 적용하면 총 가압력은 물리적으로 정확히 산출된다:
    $$F_{\text{total}} = N_{\text{para}} \times N_{\text{balls/DUT}} \times f_{\text{pin}}$$
    | 병렬도 ($N_{\text{para}}$) | 대표 패키지 볼 수 | 핀당 하중 ($f_{\text{pin}}$) | 사이트당 하중 (DUT당) | **총 푸셔 가압 하중 (kgf / kN)** | 비고 |
    |---|---|---|---|---|---|
    | **256P** (`SH4-913259`) | FBGA-78 (DDR3/4) | 20 ~ 30 gf/pin | 1.56 ~ 2.34 kgf (15.3 ~ 23.0 N) | **400 ~ 600 kgf (3.9 ~ 5.9 kN)** | 실장비 256P 키트 |
    | **512P** (표준 최대) | FBGA-78 (DDR3/4) | 15 ~ 25 gf/pin | 1.17 ~ 1.95 kgf (11.5 ~ 19.1 N) | **600 ~ 1,000 kgf (5.9 ~ 9.8 kN)** | 표준 DDR 양산 |
    | **512P** (표준 최대) | FBGA-96 (x16 DDR4) | 20 ~ 30 gf/pin | 1.92 ~ 2.88 kgf (18.8 ~ 28.2 N) | **983 ~ 1,475 kgf (9.6 ~ 14.5 kN)** | 고핀수 512P 양산 |
    | **768P** (SEC 20-F 최대) | FBGA-78 | 15 ~ 25 gf/pin | 1.17 ~ 1.95 kgf (11.5 ~ 19.1 N) | **900 ~ 1,500 kgf (8.8 ~ 14.7 kN)** | 초고병렬 확장 |
  - **핵심 결론**: 512P BGA 동시 컨택의 실제 총 푸셔 하중은 **약 6 ~ 15 kN (0.6 ~ 1.5톤급, 600 ~ 1,500 kgf)** 이며, 엘라스토머(저하중 10~15 gf/pin) 사용 시 ~4~7 kN, 포고핀(25~35 gf/pin) 사용 시 ~10~17 kN 범위가 물리적으로 타당하다 `[동급 추정]`.

### 4.3 Horizontal Docking with T5503HS / T5833 / T5588
- **호환 메모리 테스터 실증 목록 `[공식/특허/논문 확인]`**:
  - **Advantest T5588 / T5587 / T5383**: `GAT Asset GATT10006`의 `Test Head Stand (T5588/T5587/T5383)` 및 EE Times(2008-05-29) M6242 출시 기사에서 직접 확인.
  - **Advantest T5503 / T5503HS / T5503HS2**: `CAE Online` 중고 번들 리스팅, `SemiStar Corp`, `Bridge Tronic`, `TOMO TECH`에서 M6242/M6243 직결 테스트 셀 확인.
  - **Advantest T5593 / T5501 / T5386**: `TOMO TECH` Hi-Fix / DSA 연동 목록에서 확인.
  - **Advantest T5833 / T5833ES**: Advantest 모바일/NAND/MCP 통합 메모리 테스터로, **Reid-Ashman `PDT2300` 시리즈** 중하중 매니퓰레이터 호환 목록에 `T5503HS / T5503HS2 / T5833`이 함께 등재되어 수평 하부 도킹(및 타사 수직 도킹) 테스트 셀 구성을 지원함이 확인됨.
- **도킹 인프라 `[공식/특허/논문 확인]`**:
  - **Test Head Stand / Manipulator** (예: Reid-Ashman `PDT2300` 또는 Turbodynamics 다축 백래시-프리 매니퓰레이터, X/Y/Z/θ/Tumble 6축 정렬) + **Match Kit** + **Hi-Fix (High-Fidelity Tester Access Fixture)** + **Pogo Tower / DSA**.
  - `GATT10006`에서 핸들러↔테스터 통신 인터페이스로 **`GP-IB I/F Cable`** 이 확인되었으며, eBay 분해 부품 기록에서 M6242 내부 전원장치 **`BPL-03558`** 및 **`NEC FC-98`** 계열 산업용 제어 PC가 확인되었다.

---

## 5. 현재 시뮬레이터 대비 정밀 괴리 감사 (Discrepancy Audit vs Current Simulator)

`src/data/handlerSpecs.js`, `docs/m6242p-osint-verified.md`, `docs/m6242p-spec.md`, `src/models/m6242p/*`, `src/ui/detailScenes/*` 전체를 1차 출처와 대조하여 **총 14건의 구체적 기계·치수·물리·출처 불일치**를 식별하였다.

### 5.1 괴리 항목 마스터 일람 및 수정 지침

| # | 대상 영역 | 현재 시뮬레이터 구현 (파일·라인) | 1차 출처 검증 사실 | 심각도 | 구체적 수정 요구사항 (`model-m6242p` / `detail-3d` / `handlerSpecs.js`) |
|---|---|---|---|---|---|
| **01** | **스토커 베이 수 (`8` vs `9`)** | `handlerSpecs.js` (L59, L204, L222, L371), `frontHandling.js` (`M6242P_BAY_CENTERS` 8개, `ST1~ST8`), `zoneContent.js` (L18, L35) → **8베이** 고정 | 실물 매니페스트 `GATT10006` **`Tray Stocker: 9 Stockers`** (`SH4-913705`) 확인 `[공식/특허/논문 확인]` | **높음 (구조 불일치)** | ① `handlerSpecs.js`: `DEFAULT_STOCKER_CONFIG.m6242p` 및 `STOCKER_PRESETS`를 **9베이(`ST1~ST9`)** 로 확장(예: `LD×2, EMP×1, GD×4, RT×1, NG×1`). ② `frontHandling.js` & `geometryUtils.js`: `bayW`를 `0.37m`·피치 `0.39m`로 재계산해 9개 베이 배치(`X: -1.56..+1.56`). ③ `zoneContent.js`: `전면 9베이(ST1~ST9)`로 동기화. |
| **02** | **트레이 이송 경로 (`Stocker↔Stocker` 오류)** | `frontHandling.js` (L128-140: `activeTray`가 ST1↔ST2↔ST3 상단에서 직접 슬라이드), `loaderScene.js` (L247-315: Bay 1 상단에서 바로 픽업 후 Bay 2로 직접 슬라이드) | 특허 `US6522125`, `US7642795B2`, `CN100520426C`: **Tray Transfer Arm(`205`)** 이 스토커 엘리베이터(`204`) ↔ **베이스 기판 로더/언로더 윈도우 하부 트레이 세팅 엘리베이터** 사이를 왕복 중계하며, **측면 클로(Claws/爪)** 로 트레이를 파지·지지 `[공식/특허/논문 확인]` | **높음 (핵심 기구 오류)** | ① `detail-3d` (`loaderScene.js`): Bay 1과 Bay 2 뒤/측면에 **Substrate Window & Tray-Setting Elevator 스테이지**를 추가하고, `Tray Transfer Arm (205)`가 `Stocker Elevator → Window Setting Elevator → Empty Stocker` 경로로 이송하며 **측면 유지 클로(Claws)** 가 개폐되는 모션 구현. ② `frontHandling.js`: 전면 스토커 열 뒤쪽(`Z ≈ +0.58`)에 로더/언로더 윈도우 세팅 스테이지 및 하부 X축 `Tray Transfer Arm` 궤적 추가. ③ `zoneContent.js`: 윈도우 세팅 엘리베이터·이송 암·측면 클로 설명 반영. |
| **03** | **512P 테스트 트레이 크기 구역별 70% 왜곡 버그** | `frontHandling.js` (`transferInTray` `0.46×0.30m`, `unloadTray1/2` `0.48×0.32m`, `loadTray` `0.54×0.34m`), `thermalTestSite.js` (`soakTrays`/`desoakTrays` `0.58×0.38m`, `siteTray` **`0.78×0.50m`**) | 동일한 순환 **512P 테스트 트레이** 가 구역마다 물리 치수가 변할 수 없음 (0.46m → 0.78m는 **+70% 크기 왜곡**!) | **높음 (3D CAD 결함)** | `model-m6242p` (`frontHandling.js`, `thermalTestSite.js`): 모든 512P 테스트 트레이 인스턴스(`loadTray`, `transferInTray`, `soakTrays`, `siteTray`, `desoakTrays`, `unloadTray1/2`, `returnTrayA/B`)를 단일 공용 상수(예: `width: 0.56, depth: 0.36, height: 0.028`)로 통일하고, 테스트 사이트 Hi-Fix 소켓 배열(`arrW/arrD`)과 셔틀 레일 폭을 이에 맞춰 정합. |
| **04** | **512P 푸셔 컨택 하중 물리 오류 및 모듈 간 충돌** | `docs/m6242p-spec.md` (L46: `사이트당 0.4~1.0N`, 총 `300~500 kgf` 자체 산술 모순), `thermalTestSite.js` (L755: `300..500 kgf`), `contactScene.js` (L593: **`1,850 kgf`**) | 핀당 `10~35 gf/pin` × 78~96볼 × 512P = **사이트당 11~28 N**, 총 **`600 ~ 1,500 kgf` (`6 ~ 14.7 kN`)** `[공식/특허/논문 확인]` + `[동급 추정]` | **높음 (물리/정량 오류)** | ① `contactScene.js`: M6242P 512P 기준 `forceKg` 최대치를 `1,200 kgf (~11.8 kN)`(예: 512P × 78-ball × 30 gf)으로 보정하고 kN 병기. ② `handlerSpecs.js` 및 `thermalTestSite.js` 주석: `300~500 kgf`·`0.4~1.0 N/site` 제거 → **`512P 기준 약 6~15 kN (600~1,500 kgf, 15~30 gf/pin 기준 [동급 추정])`** 으로 통일. |
| **05** | **비전 정렬(Vision Auto-Teaching) M6242 vs M6245 세대 혼동** | `handlerSpecs.js` (L275: `align-vision-unit` `provenance: '공식 확인'`), `frontHandling.js` (L825-975: 듀얼 상부 비전 카메라 기본 장착), `loadingScene.js` (L77-155: 하부 텔레센트릭 비전 + 헤드 오토티칭 카메라/그린 레이저 기본 장착) | **0.3mm 비전 정렬 시스템은 2014년 후속작 `M6245`의 공식 사양** `[공식/특허/논문 확인]`. 2008년 `M6242`의 공식 정렬 Change Kit는 기계식 **`Set Plate` + `Latch Opener` + `C-Tray Adjust` + `Replace Unit (N Pitch)`** 임! | **높음 (사실 오표기)** | ① `handlerSpecs.js`: `m6242p-align-vision-unit`에서 `Set Plate / Latch Opener`만 `[공식 확인]`으로 유지하고, 광학 비전 정렬/오토티칭은 **`[M6245 후속·동급 확장 옵션]`** 으로 명확히 분리 표기. ② `loadingScene.js` & `zoneContent.js`: `isM62` 기본(`baseline`)에서는 기계식 `Set Plate (Preciser)` 정렬을 중심으로 강조하고, 헤드 오토티칭 카메라(`autoTeachPod`)는 STH-5800 전용 또는 M6242 `available` 업그레이드 티어(M6245급)로 조건부 표시 권장. |
| **06** | **듀얼 독립 언로더(`UL-1`/`UL-2`) 출처 과대 표기** | `handlerSpecs.js` (L354-367: `Unloader 1 + Unloader 2` + `Unload Bed 1/2`를 **`provenance: '공식 확인'`** 으로 마킹) | 1차 출처 확인 사실은 **"복합 암 메커니즘"** 과 **`Unloader Pick & Place / Buffer Unit`** 까지이며, 독립 2기(`UL-1/UL-2`) 구성은 공개 미확정(Tier D) `[동급 추정]` | **중간 (출처 왜곡)** | `handlerSpecs.js`: `m6242p-unload-complex-arm`의 `provenance`를 **`공식 확인(복합 암) · 동급 추정(UL-1/2 2기 분할)`** 으로 정정하고, `UL Buffer`(`TOMO TECH` C.O.K 확인)의 역할을 스펙 칩에 명시. |
| **07** | **시그널 타워 4단 vs 실물 3단(Green/White/Red)** | `dockingUtilityControl.js` (L741-746: 4단 Blue/Green/Amber/Red), `handlerSpecs.js` (L397: `4단 시그널 타워`) | 실물 매니페스트 `GATT10006`에 **`Signal Tower (Green/White/Red)` 3단** 명시 `[공식/특허/논문 확인]` | **중간 (실물 불일치)** | ① `dockingUtilityControl.js`: M6242 기본 시그널 타워를 실물 기준 **3단(Green / White / Red)** 으로 변경(또는 4단 옵션 주석). ② `handlerSpecs.js`: `Signal Tower (Green/White/Red) [실물 확인]`으로 정정. |
| **08** | **LN2 인입 위치 및 유틸리티 구성 불일치** | `dockingUtilityControl.js` (L455-510: 좌측 하부 내부에 독립 LN2 실린더 탱크 내장; 후면 인렛 포트 없음), `handlerSpecs.js` (L398: `SECS/GEM · E84 OHT`만 기재) | `GATT10006` 실물 확인: **`LN2 Valve / LN2 Inlet (Rear Side)`**(후면 외부 배관 인입), **`Dry Air TH Unit`**, **`Air Flow Meter`**, **`GP-IB I/F Cable`**, **`Backup Hard Disk (SH4-914468)`**, **`BPL-03558` PSU**, **`NEC FC-98`** 제어 PC `[공식/특허/논문 확인]` | **중간 (실물 불일치)** | ① `dockingUtilityControl.js`: 내부 실린더 탱크 대신 **후면(`Z = -0.98`) 외부 `LN2 Inlet` 플랜지 + 극저온 밸브 매니폴드**, **`Dry Air TH Unit`**, **`Air Flow Meter`**, **`GP-IB` 포트**를 3D 반영. ② `handlerSpecs.js`: `m6242p-thermal-utility-unit` 및 `m6242p-control-hmi-safety` 스펙에 실물 확인 부품 코드 추가. |
| **09** | **스토커 엘리베이터 구동계 이분법 오류** | `loaderScene.js` (L19-20, L74-117), `zoneContent.js` (L18, L23, L35): M6242P = `볼스크류 전용`, STH-5800 = `타이밍벨트`로 대비 | `SYSTA` 실물 M6243 스페어파트 카탈로그에서 **`YBT-017507 / YBT-017508` 타이밍 벨트** 및 **`DCB-ES16431X01` 포토센서** 확인 `[공식/특허/논문 확인]` | **중간 (구동계 오류)** | `loaderScene.js` & `zoneContent.js`: M6242P 볼스크류 상/하단 전동부에 **타이밍 벨트 풀리 전동(`YBT-017507/08` 반영)** 을 추가하고, `zoneContent.js`의 단순 이분법 문구를 "볼스크류 + 타이밍 벨트 전동 병용"으로 정정. |
| **10** | **모델명 표기 `M6242P` 및 지원 패키지/칩 각인 시대 불일치** | `enclosure.js` (`ADVANTEST M6242P`), `loaderScene.js` (`DDR5-6400`), `loadingScene.js` (`LPDDR5X`), `contactScene.js` (`HBM/DDR5`), `testTrayScene.js` (`DDR5-6400`) | 공식 모델명은 **`M6242 / M6243`** (2008년 발표, **DDR2/DDR3/DDR4 BGA/CSP/TSOP1** 양산용; DDR5/AI 메모리 수직 도킹은 `M5241`) `[공식/특허/논문 확인]` | **중간 (고증 불일치)** | ① `handlerSpecs.js` & `enclosure.js`: `Advantest M6242 / M6243 (Sim Profile: M6242P)` 병기. ② `detail-3d` (`loaderScene.js`, `loadingScene.js`, `contactScene.js`, `testTrayScene.js`): `isM62` 분기 시 칩 마킹을 **`DDR3/DDR4 FBGA-78/96`** 으로 교체(`HBM/DDR5`는 미래 혁신 티어 또는 STH-5800에 배치). |
| **11** | **챔버 명칭(`Desoak` vs `Exit Chamber`) 및 온도 옵션(`-55°C`) 누락** | `handlerSpecs.js` (L339: `desoak-chamber`), `soakScene.js` (L490) & `zoneContent.js` (L74: `-10~+100°C / -40~+125°C`만 표기, **`-55°C` 옵션 누락**; Soak 랙 **6단** vs 메인 3D **8단** 불일치) | `GATT10006` 실물 명칭은 **`Exit Chamber`** (특허 `Unsoak Chamber`), 저온 옵션 **`-55 Low Temp Unit` (`-55~+125°C`)** 공식/실물 확인 `[공식/특허/논문 확인]` | **낮음~중간** | ① `handlerSpecs.js` & `zoneContent.js`: `Exit (Desoak/Unsoak) Chamber` 병기 및 **`-55~+125°C (-55 Low Temp Unit, LN2)`** 3단 온도 옵션 명시. ② `soakScene.js`와 `thermalTestSite.js`의 수직 랙 단수를 통일하고 "내부 슬롯 수 `[동급 추정]`" 주석 표기. |
| **12** | **피커(노즐) 개수 3D 씬 간 불일치** | 메인 3D `frontHandling.js`/`geometryUtils.js`: **2×8=16 스핀들 × 2암 (32)**, `loadingScene.js`: **2×4=8노즐**, `unloadingScene.js`: **2×3=6노즐** | 공식 피커 수는 Tier D(비공개). 42,200 UPH 달성을 위해 실기는 16~32+ 멀티 피커 추정 `[동급 추정]` | **낮음~중간** | `detail-3d` (`loadingScene.js`, `unloadingScene.js`, `zoneContent.js`): 디테일 뷰가 교육용 대표 섹션(`Representative 2×4 / 2×3 Section`)임을 UI 배지/범례에 명시해 메인 3D(16×2)와의 혼동 해소. |
| **13** | **`Buffer Unit` & `Replace Unit (N Pitch)` 기능 미구현/오배치** | `frontHandling.js`: `loadBuffer`/`unloadBuffer`가 칩 이동 없는 단순 왕복 판넬; `geometryUtils.js` (L1217): `Replace Unit SH4-913993`을 헤드 하부 시저 링크로만 명명 | `TOMO TECH`에서 **`UL Buffer`** 는 패키지별 교체 C.O.K 유닛, `JP4222442B2`·`US7495463B2`에서는 희소 카테고리 임시 보관/충돌 회피 가동 버퍼. `SH4-913993`은 협피치(N-Pitch) 변환 유닛 `[공식/특허/논문 확인]` | **낮음~중간** | `model-m6242p` (`frontHandling.js`) & `unloadingScene.js`: `UL Buffer` 위에 실제 임시 대기 중인 Retest/Fail 칩 인스턴스가 적재·방출되는 시퀀스를 추가하고, `Replace Unit (N Pitch) SH4-913993`의 피치 치환 기능을 툴팁/설명에 정확히 반영. |
| **14** | **추정치(치수·Index Time·반복정밀도)의 `provenance: '공식 확인'` 일괄 마킹** | `handlerSpecs.js`: `exterior-enclosure` (`3.80×2.15×1.96m`), `soak-chamber` (`8단 랙`), `pusher-match-kit` (`트윈-컬럼`), `align-vision-unit` (`±0.02mm`), `TIMING_PRESETS` (`3.7s Index Time`) 등이 모두 `공식 확인` 맥락으로 노출 | 외형 치수, 중량, Index Time(`3.7s`), ±0.02mm, 8단 랙, 트윈-컬럼 구조는 모두 공개 출처 미확인(**Tier D**) `[동급 추정]` | **중간 (신뢰도 관리)** | `handlerSpecs.js`: 각 모듈 `specs` 항목별 또는 `provenance` 필드에 **`[공식 확인]`** 과 **`[동급 추정]`** 을 분리 표기(예: `3.80×2.15×1.96m [추정]`, `Index Time 3.7s [역산 추정]`, `최대 512P / SEC 20-F 768P [공식 확인]`). |

---

## 6. 1차 출처 및 특허·카탈로그 종합 레퍼런스 (Complete Citations)

### A. 공식 1차 문헌 · 정부 공시 · 보도자료 (`[공식/특허/논문 확인]`)
1. **Advantest Corporation — Official Product & Change Kit Pages (`M6242 / M6243`, `M6245`, `M5241`, `M4841`, `T5503HS2`, `T5833`)**:
   - M6242/M6243: 42,200 UPH (M6241 대비 2배+), BGA/CSP/TSOP1, 최대 512 para, ±1.5°C (−10~+100°C, 정밀도 25% 향상), 최적화된 복합 암(complex arm), 대형 디스플레이 UI, Change Kit (`C-Tray Adjust`, `Match Plate`, `Stocker`, `Set Plate`, `Latch Opener`).
   - M6245: 0.3 mm 볼 피치 Visual Alignment System, Dual-Fluid Thermal Design (−20~+100°C ±1.0°C).
   - M4841 / M4871: 18,500 UPH (16~32P, ATC 2.0, −40~+125°C / −55~+175°C) 및 M4871 실측 치수·중량(본체 ~2,050 kg, 칠러 ~1,035 kg, `1530×1030×1765 mm`, 6~10 스토커, CDA 0.49~0.69 MPa, `Index ~0.87s`).
   - M5241: 46,000 UPH, 512P, Vertical Docking, T5801 연동.
2. **Advantest Corporation SEC Form 20-F (U.S. SEC EDGAR)**:
   - M6242 최대 42,200 UPH, 테스트 간 전환 시간 기존 모델 대비 약 1/2 단축, **최대 768 semiconductors at a time** (DDR3-SDRAM 등), 표준 512 para 및 ±1.5°C(−10~+100°C) 공시.
3. **EE Times (2008-05-29)** — *"Advantest Doubles Dynamic Test Handler Throughput"*: M6242 출시 공식 발표, T5588 연동, 42,200 UPH, 복합 암 메커니즘.
4. **Evertiq (2011-07-04)** — *"Advantest starts test handler manufacturing in South Korea"*: Advantest Korea(ATK) 천안 공장 M6242 현지 생산 1호기 출하(월산 10대 규모).
5. **U.S. Customs and Border Protection (CBP) New York Ruling Letter `N280220` (2016-09-16)**: Advantest M6242 / M4841 / M4742 관세 분류(HTSUS 9030.82.0000), 독립 테스터 도킹 및 핸들링 동작 기술.

### B. Advantest 단독 양수 핵심 특허군 (`[공식/특허/논문 확인]`)
6. **US7642795B2 / US20080106293A1** (Advantest Corp., Inv. Takashi Hashimoto) — *Drive Method And Drive Circuit Of Peltier Element, Attaching Structure Of Peltier Module And Electronic Device Handling Apparatus*: Soak(`101`)/Test(`102`)/Unsoak(`103`) 챔버, 하부 테스트 헤드 도킹, Match Plate 탄성 지지 Adapter/Pusher + Z-axis Drive Plate, `STK-B`/`STK-E`/`STK-1~8`, 엘리베이터(`204`), 트레이 이송 암(`205`), 로더(`300`)/언로더(`400`) X-Y 컨베이어(`304`/`404`).
   - URL: https://patents.google.com/patent/US7642795B2/en / https://patents.google.com/patent/US20080106293A1/en
7. **US7495463B2** (Advantest Corp.) — *System and method for transferring trays within a test handler*: 로딩 피커/언로딩 피커 독립 구역 분리(충돌 방지), 언로딩 버퍼(가동 대피 공간)를 통한 언로딩 시간 단축 및 테스트 트레이 순환 제어.
   - URL: https://patents.google.com/patent/US7495463B2/en
8. **US6522125 / US20010054891** & **JP4417470B2 / JP4054473B2 / JPH11297791A** (Advantest Corp., Inv. Makoto Sagawa 등) — *Tray transfer arm, electronic component testing apparatus and tray transfer method (トレイ移送アーム、電子部品ハンドリング装置および電子部品試験装置)*: 스토커 엘리베이터 ↔ 베이스 기판 윈도우 세팅 엘리베이터 간 트레이 이송 암 및 파지 클로(爪)/클램프 기구.
9. **US6237783 / US6070731 / US6354792 / US5644705** (Advantest Corp.) — *Apparatus for storing customer trays / IC receiving tray storage device and mounting apparatus*: 커스터머 트레이(`KST`) 스토커 지지 프레임, 엘리베이터, 측면 유지 클로/후크 기구.
10. **US20080074118A1** (Advantest Corp.) — *Pick-And-Place Mechanism Of Electronic Device, Electronic Device Handling Apparatus And Suction Method Of Electronic Device*: 진공 흡착 헤드 지지 기구, 병진 액추에이터, 흡착/해제 제어.
    - URL: https://patents.google.com/patent/US20080074118A1/en
11. **US5290134A / US5307011A / US5227717A / US5865319A** (Advantest Corp.) — *Pick and place for automatic test handler / Loader and unloader for test handler / Contact assembly / Automatic test handler system*: 가변 피치 흡착 노즐 기구, 듀얼 리셉터클 이송 암, 언로드 버퍼, Soak/Test/Unsoak 챔버 테스트 트레이 순환 원천 아키텍처.
12. **WO2007007406A1 / WO2007077807A1 / JP4222442B2 / CN100520426C** (Advantest Corp.) — 분류 스토커·빈 트레이 이송 제어, 테스트 헤드 착탈 장치, 볼스크류 승강, 테스트 트레이 플로팅 인서트·래치 및 언로더 버퍼 구조.
    - URLs: https://patents.google.com/patent/WO2007007406A1/en , https://patents.google.com/patent/JP4222442B2/ja , https://patents.google.com/patent/CN100520426C/en
13. **US20120169363A1** (Advantest Corp.) — Production IC test handler thermal regulation: LN2 및 압축공기 계량 밸브·매니폴드 기반 실시간 온도 제어.

### C. 실장비 매니페스트 · 현장 스페어파트 · C.O.K · 매니퓰레이터 카탈로그 (`[공식/특허/논문 확인]`)
14. **GAT Asset Taiwan Limited (`Asset ID: GATT10006`, S/N `810108421`)**: 실물 M6242 구성표 — `Tray Stocker: 9 Stockers`, `Standard Loader Stocker (SH4-913705)`, `Replace Unit (N Pitch) (SH4-913993)`, `256 Para Match Plate Base (SH4-913259)`, `Ionizer Kit (SH4-913885)` / `SW (SH8-110192)`, `System SW (PHDL62-42PAWS)`, `Min Setting Temp SW (SH8-110200)`, `Temp Measurement SW (SH8-110190)`, `Backup HDD (SH4-914468)`, `Soak / Test / Exit Chamber`, `Loader P&P / Unloader P&P / Buffer Unit`, `-55 Low Temp Unit`, `LN2 Valve / LN2 Inlet (Rear Side)`, `Dry Air TH Unit`, `Air Flow Meter`, `Test Head Stand (T5588/T5587/T5383)`, `GP-IB I/F Cable`, `Signal Tower (Green/White/Red)`.
15. **SYSTA (`systa.kr`) 스페어파트 카탈로그**: Advantest M6243 정품 부품 — **`YBT-017507` / `YBT-017508`** (`M6243 Timing Belt`), **`YGR-020910-1`** (Washer), **`DCB-ES16431X01`** (Photo Micro-Sensor).
16. **TOMO TECH (`tomotech.co.kr`) C.O.K & 정밀가공 카탈로그**: M6300/M6500/M6242/M6243용 `SOCKET GUIDE (4DT, 8DT, 12DT)`, `TEST TRAY`, `STIFFENER`, `AL(Duralumin) SB FRAME`, M6242 Change Kit (`Test Tray`, `Pusher Base`, `Latch UL Opener`, **`UL Buffer`**), Hi-Fix (`CCN`, `SBC`), `DSA`, `Pogo Tower` (T5593/T5501/T5588/T5503/T5386).
17. **Hiroi Asia (`hiroiasia.com`) M6242 / M6243 현장 개조 카탈로그**: `MP Base and Matchplate`, `P-turn`, `Vibrator`, `Picker` 개선 솔루션.
18. **eBay / Broker 분해 부품 기록 & 리스팅 (`CAE Online`, `Bridge Tronic`, `Lync Semi`, `ChipMOS`, `SemiStar`, `Moov`)**: M6242 적출 전원장치 **`BPL-03558`**, **`NEC FC-98`** 산업용 제어 PC, −40~+125°C 표준 / −55~+125°C 옵션, T5503HS/T5588 연동.
19. **Reid-Ashman (`reidashman.com`) & Turbodynamics**: `PDT2300` 시리즈 테스트 헤드 매니퓰레이터 — Advantest `T5503HS / T5503HS2 / T5833` 공식 호환 목록.
