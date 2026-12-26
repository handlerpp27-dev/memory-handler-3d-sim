# SEMES STH-5800 (및 STH 시리즈) 공개 출처 기반 기술 OSINT 검증 보고서

> **작성 원칙**: 본 문서는 **100% 공개 웹 출처**(공식 제조사 페이지, B2B 장비 카탈로그, OEM 협력사 공식 페이지, 언론/환경허가 공시 보도, Google Patents 공개 특허)만을 근거로 작성되었습니다. 미공개 수치는 추정하거나 기정사실화하지 않고 **「공개 검증 완료」**와 **「순수 미공개(확인 불가)」**를 엄격히 분리합니다.

---

## 1. 핵심 요약 (Executive Summary)

1. **STH-5800 공식 공개 사양은 극히 제한적(핵심 마케팅 스펙 위주)임**: 세메스(SEMES) 공식 웹사이트 및 장비 포털에 공개된 STH-5800 확정 수치는 **출시일(2020년 12월)**, **적용 분야(Memory Package)**, **생산성(29,000 UPH @ 3BIN, 512P)**, **온도 범위(-60℃ ~ +160℃)**, **비전 응용 오토 티칭(Auto Teaching)**, **수직형 헤드 도킹 시스템(Vertical Head Docking System)**, **대응 테스터(Advantest, Teradyne 등)** 뿐입니다.
2. **신규 확인된 핵심 산업·OEM 1차 근거**:
   - **OEM 도킹 매니퓰레이터 제조사 확인**: 국내 협력사 **㈜새너(SANNER)**가 세메스 OEM 위탁으로 **`Vertical Manipulator (STH-5800 Test Handler / Advantest Tester Head Docking 用, 대응 모델 T5833 / T5503)`**를 제작하고 있음이 공식 사이트에서 확인됨.
   - **실제 양산 라인 대규모 1:1 페어링 투입 확인**: 삼성전자 베트남 타이응우옌성 반도체 후공정 공장(SVS) 환경허가 제안서(언론 보도)에 **`STH5800` 332대**와 **어드밴테스트 테스터 `T5833` 332대**가 정확히 **1:1 매칭**으로 투입되는 내역이 공개됨.
3. **형제 모델(STH-5700F / STH-5600 / STH-5350) 계보에서 확인된 핵심 구조 단서**:
   - **STH-5700F**: `40,000 UPH (@1bin, 512P)`, `-40℃ ~ 125℃`, 비전 오토 티칭, 수직형 헤드 도킹(STH-5800에서 온도 범위가 `-60℃~+160℃`로 대폭 확장됨).
   - **STH-5600 (구 세크론/세메스)**: `40,000~41,000 UPH (@1bin, 256P)`, **High Speed Multi Pick & Place (`64 Picker`)**, Double Device Detect, C-Tray 물류 자동화.
4. **외형 치수(W×D×H), 중량(kg), 정확한 스토커/스태커 베이 수, 로더/언로더 피커(갠트리) 수량, 인덱스 타임(sec), 온도 정밀도(±℃), Soak/Desoak 트레이 용량, 유틸리티 스펙은 공개 출처에서 확인 불가(대외비)**.

---

## 2. 100% 공개 검증 완료 사양 (STH-5800 공식·직접 출처)

| 항목 | 검증된 공개 사실 (Verified Fact) | 출처 |
|---|---|---|
| **제조사 / 모델명** | 세메스㈜ (SEMES) / **STH-5800** (공시 문서 표기: `STH5800`) | SEMES 공식 홈페이지 (`semes.com`), Semirai (`semirai.com`) |
| **출시 시기** | **2020년 12월** (웨이퍼 프로버 `SEMPRO Prime`과 동시 출시) | SEMES 공식 연혁 (`semes.com`) |
| **적용 공정 / 대상** | 반도체 후공정 Final Test — **메모리 패키지 (Memory Package)** 테스트 핸들러 | `semes.com`, `semirai.com` |
| **생산성 (UPH) & 조건** | **29,000 UPH @ 3BIN, 512P** (512 Para 동시 테스트, 3BIN 분류 기준) | `semes.com`, `semirai.com` |
| **온도 대응 범위** | **-60℃ ~ +160℃** (이전 세대 STH-5700F `-40℃~125℃` 대비 저온/고온 확장) | `semes.com`, `semirai.com` |
| **티칭 기능** | **비전(Vision) 응용 오토 티칭 (Auto Teaching)** 탑재 | `semes.com`, `semirai.com` |
| **도킹 시스템** | **수직형 헤드 도킹 시스템 (Vertical Head Docking System)** | `semes.com`, `semirai.com`, `scribd.com` |
| **호환 테스터 (ATE)** | **Advantest**, **Teradyne** 등 글로벌 메모리 테스터 인터페이스 호환 | `semes.com`, `semirai.com` |
| **검증된 실도킹 테스터 모델** | **Advantest T5833**, **Advantest T5503** (전용 Vertical Manipulator 존재) | ㈜새너 공식 (`sanner.co.kr`), 삼성 베트남 환경허가 보도 (`market-ink.co.kr`) |
| **OEM 매니퓰레이터 협력사** | **㈜새너(SANNER)** — `Vertical Manipulator (STH-5800 Test Handler / Advantest Tester Head Docking 用, T5833 / T5503)` SEMES OEM 위탁 제작 | `sanner.co.kr` |
| **대규모 양산 투입 사례** | 삼성전자 베트남 타이응우옌성 후공정 공장(SVS) 환경허가 제안서: 한국산 신품 **STH5800 332대** + **T5833 테스터 332대** (1:1 페어링), MBT 챔버 DM1600 712대, MBT 소터 Eagle8800 136대 등 총 1,612대 | `market-ink.co.kr`, `dailian.co.kr`, `orangeboard.co.kr` |

---

## 3. STH 시리즈 형제·전세대 모델 공개 검증 비교 (세크론→세메스 계보)

세크론(SECRON)은 과거 삼성전자 계열 테스트 핸들러 전문사로 2013년 세메스(SEMES)에 흡수합병되었으며, STH 시리즈의 기술 계보를 형성합니다.

| 모델명 | 적용 패키지 | 공개 UPH 및 조건 | 온도 범위 | 공개된 핵심 기구·기능 사양 | 호환 테스터 | 출처 |
|---|---|---|---|---|---|---|
| **STH-5350 / STH-5380** | BOC, MCP, TSOP, TBGA, LGA, WLB | **19,000 UPH** (@1bin, 256P) | 미공개 | 연속 Lot 구현(**TMS: Tray Mapping System**), Double Device Detect, **C-Tray 물류 자동화** | Advantest 등 | `all.biz`, `KR20210105313A` (STH5300/5320/5350 언급) |
| **STH-5600 / STH-5600F** (2011년 전후 빈티지) | BOC(EML PKG 대응), MCP, TSOP, TBGA, LGA, WLB | **40,000 ~ 41,000 UPH** (@1bin, 256P) | 미공개 | **High Speed Multi Pick & Place (`64 Picker`)**, Double Device Detect, **C-Tray 물류 자동화** | Advantest, Teradyne, Verigy, Yokogawa | `all.biz`, `caeonline.com` |
| **STH-5700 / STH-5700F** | Memory Package (Final Test 등급 분류) | **40,000 UPH** (@1bin, 512P) | **-40℃ ~ +125℃** | **비전 응용 Auto Teaching**, **Vertical Head Docking System** | Advantest, Teradyne 등 | `komachine.com` |
| **STH-5800** (2020.12 출시) | Memory Package | **29,000 UPH** (@3BIN, 512P) | **-60℃ ~ +160℃** | **비전 응용 Auto Teaching**, **Vertical Head Docking System**, OEM Vertical Manipulator(T5833/T5503) | Advantest (T5833/T5503 검증), Teradyne 등 | `semes.com`, `semirai.com`, `sanner.co.kr`, `market-ink.co.kr` |

> **참고**: `STH-5500`, `STH-5400`, `STH-5200` 등 중간 번호 모델의 개별 상세 스펙시트는 공개 웹상에서 확인되지 않았습니다. 또한 해외 B2C 쇼핑몰/유튜브의 `STH-5700`/`STH-5800`은 인도 Sparnod Fitness사의 가정용 러닝머신 동명이인 모델이므로 필터링하여 제외했습니다.

---

## 4. 공개 특허 및 테스터 파트너 자료 기반 내부 아키텍처 검증

> ⚠️ **중요 구분**: 아래 특허들은 **세메스㈜(및 구 세크론㈜)**가 실제로 출원·등록한 테스트 핸들러 특허의 실시예입니다. 세메스 STH 시리즈의 **설계 철학과 기계적 토폴로지**를 강력하게 뒷받침하지만, 특허 실시예의 구체 수치를 곧바로 STH-5800 양산형 확정 제원으로 단정해서는 안 됩니다.

### 4.1 스토커/스태커(Stacker/Stocker) 및 트레이 이송 구조
- **KR101327454B1** (*테스트 핸들러용 트레이 이송장치 및 이를 이용한 트레이이송방법*, 세메스, 2007 출원 / 2013 등록):
  - 구성: **빈 트레이 적재부(엠프티 스태커)** + **언로딩 안착부** + **언로딩 적재부(등급별 복수의 스태커)** + 로딩부.
  - 구동: **제1 언로딩암**(엠프티 스태커에서 빈 C-Tray 픽업 → 언로딩 안착부 공급)과 **제2 언로딩암**(테스트 완료 소자가 채워진 트레이를 회수 → 등급별 복수의 언로딩 스태커로 분류·저장)의 2-암 분리 이송 구조.
- **KR100815131B1** (*트레이 로딩/언로딩장치 및 이를 포함하는 테스트 핸들러*, 세크론/세메스, 2008 등록):
  - 구성: **로딩부(검사 전 C-Tray)**, **엠프티 적재부**, **반도체 회수부**, **언로딩부**, 트레이 이송장치, 픽커장치.
- **KR101452095B1** (*트레이 이송 장치*, 세메스):
  - 구성: 검사 전 트레이(**제1 스태커**), 빈 트레이(**제2 스태커**), 검사 완료/분류 트레이(**제3 스태커** 및 등급 세분화 확장형 **제4~제6 스태커** 구조) 사이를 **복수의 트랜스퍼(제1, 제2, 제3 트랜스퍼)**가 수평·수직 구동 및 파지하여 고속 로드/언로드 수행.

### 4.2 로더/언로더 Pick & Place 및 피커 유닛 구조
- **STH-5600 공식 카탈로그(`all.biz`) 검증**: **High Speed Multi Pick & Place (`64 Picker`)** 구조 채택. 즉 단일 피커가 아니라 다수의 진공 흡착 피커가 매트릭스/어레이 형태로 동시에 대량 이송하는 구조.
- **KR101525462B1** (*반도체 테스트를 위한 핸들러의 픽커 검사장치*, 세메스): 복수 피커 간 간격(Pitch), 패드 평탄도, 진동, 진공압을 검사하는 장치 특허.
- **KR100901395B1** (*테스트 핸들러의 버퍼 트레이 피치를 조절하는 방법 및 장치*, 세크론) & **KR20160144701A** (*반도체 칩을 픽업하기 위한 피커*, 세메스): C-Tray와 Test Tray 간 피치(Pitch) 차이를 보정하는 버퍼/가변 피치 멀티 피커 메커니즘.

### 4.3 챔버 흐름 (Pre-heat/Soak → Test Site → Desoak) 및 온도 제어
- **KR20080088897A** (*테스트 핸들러 및 이를 이용한 테스트 트레이 이송 방법*, 세메스) & **KR101373489B1** (*테스트 핸들러*, 세메스, 2012 출원 / 2014 등록):
  - 테스트 트레이가 **소크 챔버(Soak Chamber, 예열/예냉)** → **테스트 챔버(Test Chamber, 테스터 도킹)** → **디소크 챔버(Desoak Chamber, 상온 복귀)**를 순차 순환하는 구조.
- **KR101877667B1** (*반도체 패키지 테스트 방법*, 세메스):
  - 로딩부에서 수평 상태이던 테스트 트레이가 **수직 방향(90°)으로 세워져** 소크 챔버에서 예열된 뒤 테스트 챔버로 이동하여 테스터와 전기적으로 접속(도킹)되는 공정 명시.
- **KR102037924B1** (*테스트 핸들러용 테스트 트레이*, 세메스, 2013 출원 / 2019 등록):
  - 반도체 소자가 안착되는 다수의 인서트를 구비한 테스트 트레이를 도킹된 테스터 장치의 테스트 보드 소켓 쪽으로 **푸싱(Pushing)**하여 전기적 접속.
- **KR102065972B1** (*테스트 핸들러*, 세메스, 2018 출원 / 2020 등록 — STH-5800 개발 시기 일치): 급속 온도 변환(Rapid Thermal Conversion) 테스트 핸들러 구조.
- **KR102185035B1 / KR102202079B1** (세메스): 테스트 핸들러 온도 교정 방법.
- **KR102638649B1** (*반도체소자가압장치 및 이를 포함하는 테스트 핸들러*, 세메스, 2024 등록) & **KR102662419B1** (*온도 조절 모듈 및 이를 포함하는 테스트 핸들러*, 세메스): 수직 승강 및 온도 조절 플레이트 접촉 기반 1·2차 온도 조절(Soaking/Recovery) 및 소자 가압 구조.

### 4.4 수직형 헤드 도킹 (Vertical Head Docking) 기하학 분석 — 90° 후면 수직평면 도킹 vs 하부 상향 도킹
공개된 세메스·협력사·테스터 제조사 자료를 교차 검증한 결과:
1. **세메스 공식 문구**: `수직형 헤드 도킹 시스템 (Vertical Head Docking System)` (`semes.com`, `semirai.com`, `komachine.com`).
2. **세메스 OEM 매니퓰레이터 (`sanner.co.kr`)**: `Vertical Manipulator (STH-5800 Test Handler / Advantest Tester Head Docking 用, T5833 / T5503)`.
3. **테라다인 공식 문서 (`teradyne.com`)**: Teradyne Magnum V / VU 메모리 테스터는 **Vertical Plane Manipulator**를 사용하여 **도킹 평면이 수직(90° 직립, Side-Docking / Vertical Plane Docking)**인 메모리 테스트 핸들러(문서 내 **Secron/Techwing 핸들러** 명시)와 도킹하며, 이를 하부 상향("head-under") 또는 상부 하향("head-over") 수평 평면 도킹과 명확히 구분함.
4. **Reid-Ashman (`reidashman.com`)**: Advantest `T5503HS/HS2`, `T5833` 및 Teradyne `Magnum V`용 중량 테스트 헤드(최대 3,000 lbs / 1,361 kg) 매니퓰레이터 `PDT2300` 시리즈 공급.
5. **세메스 자사 특허 (`KR101877667B1`, `KR102037924B1`)**: 테스트 트레이를 **수직(90°)으로 세운 상태**로 소크/테스트 챔버로 이송한 뒤, 도킹된 테스터의 테스트 소켓 방향으로 트레이를 푸싱하여 접속.
- **종합 판단**: 세메스가 STH-5800의 기계 도면(CAD)을 공개하지는 않았으나, **자사 수직 트레이 특허(`KR101877667B1`) + Teradyne의 Secron/Techwing용 Vertical Plane(90° 수직면) 도킹 정의 + Sanner의 T5833/T5503용 OEM Vertical Manipulator**가 모두 일관되게 **후면 수직면(90° 직립) 테스트 헤드 도킹** 아키텍처를 가리킵니다. (단, 정확한 도킹면 높이·중심선 좌표·푸싱 스트로크는 미공개.)

### 4.5 비전 응용 오토 티칭 (Vision Auto Teaching)
- STH-5800 및 STH-5700F의 공식 핵심 기능으로 명시(`semes.com`, `komachine.com`).
- 세메스 공개 특허군(**KR101076741B1** 테스트 핸들러 비전검사, **KR101132141B1** 비전 카메라 티칭 좌표 편차 보정, **KR101842114B1 / KR101329322B1 / KR101964964B1** 티칭 지그 및 비전 기반 로봇 자동 티칭)에 따르면, 비전 카메라와 기준 마크/티칭 지그를 이용해 실제 좌표와 설정 좌표 간 오차를 자동 계측·보정하는 원리를 채택하고 있습니다. (STH-5800 전용 카메라 대수·해상도·보정 정밀도 μm 수치는 미공개.)

---

## 5. 순수 미공개 / 공개 출처 미확인 항목 (Genuinely Unpublished)

한국어·영어·일본어 웹, 세메스 공식 사이트, B2B 카탈로그(Komachine, Semirai, All.biz, EC21, TradeKorea), 중고 장비 마켓(SurplusGlobal, Moov, CAE Online, Machinio), 협력사(Sanner, Reid-Ashman, Esmo, Tomotech, TSE), 언론/환경허가 공시, Google Patents 전수 탐색 결과 **STH-5800에 대해 공개되지 않은 항목**은 다음과 같습니다:

| 체크리스트 항목 | 공개 여부 | 비고 |
|---|---|---|
| **정확한 스토커/스태커 베이(Bay) 수** (총 수량 및 Load/Empty/Good/Fail/Retest 배분) | ❌ **미공개** | 특허상 복수 스태커(로딩+엠프티+등급별 복수 언로딩, 예: 제1~제6 스태커 개념) 및 공식 3BIN 기준만 확인. 6/7/8/10/12 베이 여부 및 모듈러 옵션 미공개 |
| **스토커당 적재 트레이 수량 (Trays per Stocker)** | ❌ **미공개** | C-Tray 자동화 지원만 확인, 적재 매수 미공개 |
| **로더 / 언로더 P&P 갠트리 수 및 피커(노즐) 수량** | ❌ **미공개 (STH-5800)** | 전세대 `STH-5600`만 **64 Picker (High Speed Multi P&P)** 확인. STH-5800의 정확한 갠트리 수(1 vs 2)·노즐 수는 미공개 |
| **정확한 인덱스 타임 (Index Time, sec)** | ❌ **미공개** | 공식 문서는 `29,000 UPH @ 3BIN, 512P`만 공개하며, Zero-test-time 인덱스 타임(sec) 및 UPH 산출 기준 테스트 타임은 미공개 |
| **최대 지원 BIN 수 (3BIN / 4BIN / 8BIN 등)** | ⚠️ **부분 공개** | UPH 벤치마크 조건으로 **3BIN**이 명시되어 최소 3BIN 이상임은 확정이나, 최대 지원 BIN 수는 미공개 |
| **외형 치수 (W × D × H mm)** | ❌ **미공개** | 세메스 공식 카탈로그 대외비 |
| **장비 중량 (Weight, kg)** | ❌ **미공개** | 세메스 공식 카탈로그 대외비 |
| **온도 정밀도 (Temperature Accuracy, ±℃)** | ❌ **미공개** | 범위(`-60℃ ~ +160℃`)만 공개, 정밀도(예: ±1~3℃) 미공개 |
| **Soak / Desoak 챔버 트레이 수용량 (슬롯 수)** | ❌ **미공개** | Soak → Test → Desoak 3단 챔버 구성만 특허로 확인, 슬롯 매수 미공개 |
| **유틸리티 사양 (전력 kVA/전압, CDA, LN2/냉각수, 배기)** | ❌ **미공개** | 베트남 SVS 환경허가 보도에서도 STH5800 개별 소비전력·유틸리티는 미공개 |

---

## 6. 현재 시뮬레이터 가정 vs OSINT 검증 결과 델타(Delta) 분석

현재 시뮬레이터 기준값(`7 stockers, 1 loader + 1 unloader picker, 5.6s index, 3.60×2.20×1.90m, 90° rear vertical docking`)과의 항목별 비교 및 권장 조치:

| 항목 | 현재 시뮬레이터 가정 | OSINT 검증 결과 | 판정 / 델타(Delta) 및 시뮬레이터 반영 권고 |
|---|---|---|---|
| **Parallelism & UPH** | (참고) 5.6s index 가정 | **검증됨**: `29,000 UPH @ 3BIN, 512P` (STH-5800)<br>`40,000 UPH @ 1bin, 512P` (STH-5700F) | **중요 델타 (병목 이해)**: 512P 기준 29,000 UPH는 **트레이당 평균 사이클 약 63.6초**(`3600 / (29000/512)`), 1BIN 40,000 UPH는 **약 46.1초**에 해당. **테스트 사이트 기계적 인덱스 타임(~5~6s 추정)과 달리 전체 UPH 병목은 로더/언로더 P&P 소팅 시간(특히 3BIN 분류 시 40k→29k로 하락)**임. UI/스펙 표기 시 공식 `29,000 UPH (@3BIN, 512P)`를 명시하고, `5.6s`는 "가정치(미공개)"로 라벨링 권장 |
| **Loader & Unloader P&P 구성** | `1 loader + 1 unloader picker` | **STH-5800 미공개**, 단 전세대 **STH-5600은 `64 Picker` 멀티 P&P 검증** | **구조적 델타**: 단일 노즐 피커로는 29,000 UPH 달성 불가. 갠트리(유닛) 수는 로더 1 + 언로더 1(또는 듀얼)로 표현하되, 각 헤드는 **멀티 피커 어레이(예: 16/32/64-picker gang head)**로 모델링/표기해야 실제 STH 아키텍처와 부합 |
| **Stocker / Stacker 수** | `7 stockers` | **STH-5800 정확한 수량 미공개**.<br>특허상 Loading + Empty + 복수 Unloading(BIN별) 구조, 벤치마크 최소 `3BIN` 확인 | **합리적 가정(미확정)**: 예컨대 Load(1~2) + Empty(1) + Good/Fail/Retest 3~4 BIN = 6~7 베이는 특허 토폴로지 및 3BIN 조건과 모순 없음. 단 **확정 사양이 아닌 가정치(Estimated)**로 명확히 표기 필요 |
| **Vertical Head Docking** | `90° rear vertical docking` | **강력 부합**: SEMES 공식 `Vertical Head Docking`, Sanner OEM `Vertical Manipulator (T5833/T5503)`, Teradyne `Vertical Plane Manipulator (Secron/Techwing용 90° 수직면 도킹)`, SEMES `KR101877667B1`(수직 테스트 트레이) | **유지 권장 (검증 근거 강화)**: 90° 후면 수직면 도킹 구조는 공개 근거와 높은 정합성 보유. 연동 테스터 모델 예시로 **Advantest T5833 / T5503** 및 **Teradyne Magnum**을 실제 검증 사례로 반영 가능 |
| **온도 범위** | (확인 필요) | **검증됨**: **`-60℃ ~ +160℃`** (STH-5800 공식) | 시뮬레이터 온도 설정/UI 표시 범위를 공식 **`-60℃ ~ +160℃`**로 고정 권장 |
| **외형 치수 & 중량** | `3.60 × 2.20 × 1.90 m` | **미공개** (공식 치수·중량 없음) | 동급 512P 메모리 핸들러 체급의 합리적 가정치로 유지하되, 문서/UI에 **「공식 미공개 — 추정 치수」**임을 명시 권장 |
| **주요 기능 (UI/문서 반영)** | — | **검증됨**: 비전 응용 Auto Teaching, 2020년 12월 출시, Memory Package Final Test | 시뮬레이터 장비 정보 카드에 공식 검증 스펙으로 반영 가능 |

---

## 7. 출처 목록 (References & URLs)

### 공식 제조사 · 장비 포털 · B2B 카탈로그
1. **SEMES (세메스) 공식 홈페이지** — Test Handler `STH-5800` 제품 소개 및 2020년 12월 출시 연혁 (`https://www.semes.com`)
2. **Semirai (세미라이)** — SEMES `STH-5800` 사양 요약 (29,000 UPH @ 3BIN·512P, -60℃~160℃, Vision Auto Teaching, Vertical Head Docking, Advantest/Teradyne 인터페이스) (`https://www.semirai.com`)
3. **Komachine (코머신)** — 세메스 `STH-5700F` 사양 (40,000 UPH @ 1bin·512P, -40℃~125℃, 비전 오토 티칭, 수직형 헤드 도킹, Advantest/Teradyne) (`https://www.komachine.com`)
4. **All.biz** — 구 세크론(SECRON) `STH-5600` (40,000~41,000 UPH @ 1bin·256P, **64 Picker** High Speed Multi Pick & Place, Double Device Detect, C-Tray 자동화) 및 `STH-5350` (19,000 UPH @ 1bin·256P, TMS) (`https://www.all.biz`)
5. **CAE Online** — 중고 반도체 장비 DB 내 `SEMES STH-5600` (2011 빈티지) 등재 (`https://www.caeonline.com`)

### OEM 협력사 · 테스터 / 매니퓰레이터 공식 자료
6. **㈜새너 (SANNER)** — 반도체 장비 페이지: `Vertical Manipulator (STH-5800 Test Handler / Advantest Tester Head Docking 用, T5833 / T5503, SEMES OEM 위탁 제작)` (`https://www.sanner.co.kr`)
7. **Teradyne (테라다인)** — Magnum V / VU 메모리 테스터 및 `Vertical Plane Manipulator` 문서 (수직면 사이드 도킹, Secron/Techwing 핸들러 연동) (`https://www.teradyne.com`)
8. **Reid-Ashman** — `PDT2300` 매니퓰레이터 사양 (Advantest T5503HS/HS2, T5833, Teradyne Magnum V 대응, 최대 3,000 lbs / 1,361 kg) (`https://www.reidashman.com`)
9. **Advantest (어드밴테스트)** — `T5833` 및 `T5503` 메모리 테스트 시스템 공식 자료 (`https://www.advantest.com`)

### 언론 보도 · 공시 기반 양산 투입 사례
10. **마켓잉크 (Market-Ink)** — 「삼성전자, MBT 챔버 712대, 테스터 332대…베트남行 장비 목록 공개」 (삼성베트남반도체 SVS 타이응우옌 공장 환경허가 제안서: `STH5800` 332대, `T5833` 332대, `DM1600` 712대, `Eagle8800` 136대) (`https://www.market-ink.co.kr`)
11. **데일리안 (Dailian)** / **오렌지보드 (Orangeboard)** — 삼성전자 베트남 타이응우옌 반도체 후공정 공장 한국산 신품 장비 1,612대 도입 관련 보도 (`https://www.dailian.co.kr`, `https://www.orangeboard.co.kr`)

### 공개 특허 문헌 (Google Patents — 세메스㈜ / 구 세크론㈜)
12. **KR101877667B1** — *반도체 패키지 테스트 방법* (세메스㈜, 수직 테스트 트레이 소크→테스트 챔버 도킹) — `https://patents.google.com/patent/KR101877667B1/ko`
13. **KR102037924B1** — *테스트 핸들러용 테스트 트레이* (세메스㈜, 2013 출원 / 2019 등록, 테스트 소켓 푸싱 접속) — `https://patents.google.com/patent/KR102037924B1/ko`
14. **KR101327454B1** — *테스트 핸들러용 트레이 이송장치 및 이를 이용한 트레이이송방법* (세메스㈜, 엠프티 스태커 + 복수 등급별 언로딩 스태커 + 제1/제2 언로딩암) — `https://patents.google.com/patent/KR101327454B1/ko`
15. **KR101452095B1** — *트레이 이송 장치* (세메스㈜, 복수 스태커 및 다중 트랜스퍼 트레이 이송) — `https://patents.google.com/patent/KR101452095B1/ko`
16. **KR100815131B1** — *트레이 로딩/언로딩장치 및 이를 포함하는 테스트 핸들러* (세크론/세메스, 로딩부·엠프티적재부·회수부·언로딩부·픽커) — `https://patents.google.com/patent/KR100815131B1/ko`
17. **KR101373489B1** — *테스트 핸들러* (세메스㈜, 2012 출원 / 2014 등록, 소크/테스트/디소크 챔버 및 트레이 승강·이송) — `https://patents.google.com/patent/KR101373489B1/ko`
18. **KR102065972B1** — *테스트 핸들러* (세메스㈜, 2018 출원 / 2020 등록, 급속 온도 변환 테스트 핸들러) — `https://patents.google.com/patent/KR102065972B1/ko`
19. **KR102638649B1** — *반도체소자가압장치 및 이를 포함하는 테스트 핸들러* (세메스㈜, 2024 등록) — `https://patents.google.com/patent/KR102638649B1/ko`
20. **KR102662419B1** — *온도 조절 모듈 및 이를 포함하는 테스트 핸들러* (세메스㈜, 수직 접촉식 1·2차 온도 조절) — `https://patents.google.com/patent/KR102662419B1/ko`
21. **KR101525462B1** — *반도체 테스트를 위한 핸들러의 픽커 검사장치* (세메스㈜) — `https://patents.google.com/patent/KR101525462B1/ko`
22. **KR101076741B1** — *테스트 핸들러의 반도체 소자 비전검사 시스템 및 그 방법* (세메스㈜) — `https://patents.google.com/patent/KR101076741B1/ko`
23. **KR20210105313A** — *DUT 맵이 서로 다른 반도체 테스터와 핸들러 사이의 인터페이싱을 위한 장치* (STH5300/5320/5350 언급) — `https://patents.google.com/patent/KR20210105313A/ko`
24. **US11448694B2 / US20210003631A1** — *Semiconductor package test apparatus* (Semes Co., Ltd.) — `https://patents.google.com/patent/US11448694B2/en`
