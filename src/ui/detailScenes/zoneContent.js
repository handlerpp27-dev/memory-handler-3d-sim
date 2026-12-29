/**
 * Patent- & OSINT-Verified Korean engineering explanations, color-synced part legends,
 * operating sequences, and Advantest M6242/M6242P vs SEMES STH-5800 diffs for all 6 zones.
 * Calibrated against docs/deep-audit-m6242.md, docs/deep-audit-sth5800.md,
 * docs/deep-audit-papers-physics.md, and #163 stocker/tray-transfer audit.
 */

export const ZONE_CONTENT = Object.freeze({
  loader: {
    key: 'loader',
    badge: 'SUBSYSTEM 01 · MODULAR TRAY STOCKER & TRANSFER',
    titleKo: '스토커부 (공용 트레이 스토커 · 트레이 트랜스퍼)',
    titleEn: 'Timing-Belt Stocker · Side Pawls · Tray Transfer ↔ Working Set Stage',
    summaryKo:
      '실제 메모리 핸들러에서 P&P 픽커는 전면 스토커 위에서 직접 칩을 집지 않습니다! 공용 타이밍벨트·LM가이드 스토커가 4점 측면 홀딩 클로로 JEDEC 고객 트레이를 1장씩 분리하면, 트레이 트랜스퍼가 이를 전용 작업 스테이지(M6242 윈도우 스테이지 306 / STH-5800 로드 플레이트 70)로 이송하고 C-Tray Adjust 클램프로 고정해 픽업을 수행합니다.',
    specChips: {
      m6242p: ['9스토커 실물 확인 (SH4-913705 · ST1~ST9)', '타이밍벨트·측면 클로 + 언더덱 트랜스퍼(205)', '전용 로더 윈도우 셋 스테이지(306) · C-Tray Adjust'],
      sth5800: ['전면 7스토커 [동급 추정] (STK1~STK7)', '타이밍벨트·측면 클로 + 3-트랜스퍼 (KR101452095B1)', '전용 로드/언로드 플레이트(70/80) 직결 공급'],
    },
    legend: [
      { color: '#d8e1ec', name: '타이밍벨트 · 트윈 LM 리프트 [특허/표준]', desc: '양 기종 공용 저관성 타이밍벨트·풀리 Z축 승강 (Load ▲공급 / BIN ▼적재)' },
      { color: '#d1aa4e', name: '4점 측면 트레이 홀딩 클로 (Pawls)', desc: '상단 스택을 파지해 JEDEC 트레이 1장만 정밀 분리 (US6070731A·KR101327454B1)' },
      { color: '#ef4444', name: '광학 스택 높이·경사 감지 레이저', desc: '최상단 트레이 높이·유무·기울기(Tilt) 실시간 판별' },
      { color: '#f59e0b', name: '트레이 트랜스퍼 (스토커 ↔ 작업 스테이지)', desc: 'M6242 언더덱 포크(205·비산방지 커버) / STH-5800 상부 3-트랜스퍼(110/120)' },
      { color: '#38bdf8', name: '전용 셋 스테이지 & C-Tray Adjust', desc: 'P&P가 실제로 픽업하는 윈도우 스테이지(306)/로드 플레이트(70) 직각 밀착 고정' },
    ],
    steps: [
      { title: '타이밍벨트 승강 & 측면 홀딩 클로 단장 분리', desc: '타이밍벨트 리프트와 광학 높이 센서가 20단 JEDEC 스택을 1단 인덱싱하고, 4점 측면 홀딩 클로가 최상단 트레이 1장을 안전하게 분리합니다.' },
      { title: '트레이 트랜스퍼: 스토커 → 전용 작업 스테이지 이송', desc: '스토커끼리 옮기는 것이 아니라, M6242 언더덱 포크(205·US6522125B1 커버) 또는 STH-5800 제1 트랜스퍼(110)가 트레이를 전용 셋 스테이지로 이송합니다.' },
      { title: 'C-Tray Adjust 클램프 고정 & P&P 픽업', desc: '로더 윈도우 스테이지(306) / 로드 플레이트(70)에서 4코너 C-Tray Adjust 클램프가 트레이를 데이텀에 밀착 고정한 뒤 상부 P&P가 칩을 흡착합니다.' },
      { title: '빈 고객 트레이 배출 & 공트레이/언로드 순환', desc: '소진된 빈 고객 트레이는 작업 스테이지에서 공트레이 스토커 또는 언로드 플레이트(KR101452095B1 제2 트랜스퍼 120)로 즉시 반출됩니다.' },
    ],
    diff: {
      m6242p: '실물 매니페스트(GATT10006) 기준 9스토커(ST1~ST9, SH4-913705) + 언더덱 트레이 트랜스퍼 암(205, US6522125B1 비산방지 커버) ↔ 로더/언로더 윈도우 스테이지(306/406, US7642795B2) 구조.',
      sth5800: '7스토커[동급 추정](STK1~STK7) + KR101452095B1 3-트랜스퍼(Load Stocker→Load Plate 70→Unload Plate 80→BIN Stocker) 중첩 이송 구조. (참고: KR102568868B1/US11892500B2는 전면 스토커가 아닌 내부 디소크·열챔버 엘리베이터 특허)',
    },
  },

  loading: {
    key: 'loading',
    badge: 'SUBSYSTEM 02 · LOADING PICK & PLACE',
    titleKo: '로딩부 (Loading Gang P&P & Align)',
    titleEn: 'Multi-Plunger Variable-Pitch Gang Head · Mechanical Align · Latch Opener',
    summaryKo:
      '전용 작업 스테이지(윈도우 306 / 로드 플레이트 70)에 고정된 JEDEC 고객 트레이에서 다중 가변 피치 갱 피커(확대 뷰 2×4는 실제 16/32-노즐 헤드의 매크로 단면)가 BGA 패키지를 흡착해 기계식 정렬(Set Plate/버퍼)과 래치 오프너를 거쳐 512P 테스트 트레이에 안착시킵니다. M6242 기본형은 로딩 비전이 없으며, STH-5800 기본형은 COK 셋업용 소형 Vision Auto-Teaching 카메라를 탑재합니다.',
    specChips: {
      m6242p: ['표준 비전 없음 · 기계식 Set Plate 정렬', 'Replace Unit (N Pitch, SH4-913993) + Buffer Unit', 'Ionizer Kit (SH4-913885) · 0.3mm 비전은 M6245'],
      sth5800: ['SEMES 리니어 포털 · 32/64-피커 계보 (STH-5600)', '소형 Vision Auto-Teaching (COK·좌표 셋업 전용)', '공압 캠 가변피치 (KR20160001004A) · 로드 플레이트(70)'],
    },
    legend: [
      { color: '#38bdf8', name: '멀티 가변 피치 갱 헤드 & SMC 밸브', desc: '확대 2×4(실제 16/32노즐) · JEDEC→테스트 트레이 피치 실시간 확장' },
      { color: '#cbd5e1', name: '기계식 Set Plate / 정렬 버퍼 (표준)', desc: 'M6242 표준 기계식 테이퍼 포켓 정렬 · STH-5800 고속 생산 버퍼 (인라인 비전은 업그레이드 시 표시)' },
      { color: '#22c55e', name: '소형 오토티칭 카메라 (STH-5800 셋업용)', desc: 'COK 품종 교체 시 좌표 자동 학습 전용(양산 중 대기 상태 · M6242 기본형 미탑재)' },
      { color: '#d8e1ec', name: '512P 테스트 트레이 & 래치 오프너', desc: '하부 핀 상승으로 PEEK 인서트 이탈방지 래치를 자동 개방' },
      { color: '#d4dde8', name: 'FBGA 패키지 & SAC305 실버 솔더볼', desc: 'Sn-Ag-Cu 실버 솔더볼 · 소프트랜딩(Soft-Landing)으로 초박형 패키지·볼 손상 방지' },
    ],
    steps: [
      { title: '전용 작업 스테이지 다중 진공 흡착', desc: '스토커가 아닌 로더 윈도우(306)/로드 플레이트(70) 위의 JEDEC 트레이에서 좁은 피치 갱 노즐이 BGA 패키지를 동시 흡착합니다.' },
      { title: '기계식 정렬(Set Plate) & 가변 피치 확장', desc: '표준 양산 시 기계식 Set Plate·버퍼와 Replace Unit(M6242) / 공압 캠 레일(STH-5800)로 피치를 확장합니다. (인라인 비전 검사는 업그레이드 탭에서 CoaXPress OTF / AI 3D로 전환 시 활성)' },
      { title: '래치 오프너 개방 (STH-5800 오토티칭 대기)', desc: '하부 Latch Opener 핀이 상승해 PEEK 인서트 래치를 열어줍니다. STH-5800의 소형 오토티칭 카메라는 COK 교체·셋업 시에만 작동하고 양산 중에는 대기합니다.' },
      { title: '512P 인서트 정밀 안착 & 래치 잠금', desc: '정렬된 좌표로 패키지를 안착 후 SMC 밸브로 진공을 해제하고, 래치 오프너가 하강하면 스프링 래치가 패키지를 견고히 고정합니다.' },
    ],
    diff: {
      m6242p: 'M6242/M6243 기본형에는 로딩 비전 카메라가 없으며, 순수 기계식 Set Plate + Replace Unit(SH4-913993) + Buffer Unit + Ionizer(SH4-913885)로 최대 42,200 UPH를 달성합니다. (0.3mm 비전 정렬은 후속 M6245(2014) 도입)',
      sth5800: '고속 양산 중에는 기계식 버퍼·가변피치 32/64-피커로 로딩하고, 공식 Vision Auto-Teaching은 COK 교체 시 픽업·소켓 좌표를 자동 티칭하는 소형 셋업 카메라로 운용됩니다. (상시 인라인 고속 비전은 업그레이드 탭에서 비교 가능)',
    },
  },

  soak: {
    key: 'soak',
    badge: 'SUBSYSTEM 03 · THERMAL CONDITIONING',
    titleKo: 'SOAK부 (Soak Thermal Chamber)',
    titleEn: 'Vertical Soak Elevator · Heater & LN2 Cryo · Forced Convection',
    summaryKo:
      '칩이 적재된 금속 테스트 트레이를 단열 소크 챔버 내부의 다단 수직 엘리베이터(SEMES KR102568868B1/US11892500B2 래핑 커넥터·회전보정 파스너)로 단계별 이송하면서, 히터·LN2 증발기·원심 블로어의 강제 대류로 목표 온도까지 균일한 열평형을 맞춥니다.',
    specChips: {
      m6242p: ['표준 -10~+100°C ±1.5°C [공식]', '확장 -40~+125°C / 극저온 -55°C LN2 옵션 [공식]', '후면 LN2 인입 + Dry Air TH Unit + Exit Chamber'],
      sth5800: ['초광대역 -60°C ~ +160°C Tri-Temp [공식]', '균일도 ±1.0~1.5°C [동급 추정] · 이슬점 <-65°C', '가이드 일체 열제어(US20220065920A1) · US11892500B2'],
    },
    legend: [
      { color: '#d8e1ec', name: '다단 수직 소크 엘리베이터', desc: '충분한 열평형 체류(Soak) 시간 확보 · STH-5800 회전보정 파스너(US11892500B2)' },
      { color: '#f97316', name: '핀 히터 카트리지 (고온)', desc: '고온 테스트(+85~+160°C) 시 대류 공기를 급속 가열' },
      { color: '#38bdf8', name: 'LN2 극저온 증발 코일 (저온)', desc: '액체질소 기화 냉각으로 -55°C(M6242) / -60°C(STH-5800) 극저온 달성' },
      { color: '#cbd5e1', name: '고속 원심 블로어 & 층류 배플', desc: '트레이 전 단에 균일 풍속의 강제 대류 순환 (STH-5800 가이드 열라인 연동)' },
      { color: '#a78bfa', name: '3D 열대류 기류 (온도 실시간 연동)', desc: '현재 설정 온도에 따라 극저온 청색 ↔ 고온 적황색 실시간 변화' },
    ],
    steps: [
      { title: '로딩 완료 테스트 트레이 반입', desc: '게이트 셔터가 열리며 BGA 패키지가 고정된 금속 테스트 트레이가 소크 챔버 수직 엘리베이터 최하단 슬롯으로 진입합니다.' },
      { title: '다단 수직 인덱싱 체류 (Thermal Soak)', desc: '다단 수직 랙이 한 칸씩 상승하며 테스트 사이트 진입 전까지 칩 내부 접합부(Tj)까지 목표 온도로 완전히 열평형을 이룹니다.' },
      { title: '강제 대류 순환 (히터 / LN2 증발)', desc: '후면 원심 블로어가 히터 또는 LN2 증발 코일을 통과한 열풍/냉풍을 가이드 배플로 분배해 512개 전 소자에 균일하게 공급합니다.' },
      { title: '초건조 퍼지 & 컨택부(테스트 사이트) 출고', desc: 'Dry Air TH Unit / 초건조 GN2 양압 퍼지로 성에(Frost) 발생을 차단하며, 열평형이 끝난 최상단 트레이를 컨택부로 출고합니다.' },
    ],
    diff: {
      m6242p: '공식 -10~+100°C(±1.5°C) / 확장 -40~+125°C 및 실물 매니페스트(GATT10006) 확인 -55°C LN2 저온 유닛(후면 인입) + Dry Air TH Unit + Exit Chamber 구성.',
      sth5800: '공식 -60°C~+160°C 초광대역 Tri-Temp(±1.0~1.5°C [동급 추정]) + US20220065920A1 가이드 일체형 열제어 라인 및 KR102568868B1/US11892500B2 내부 열챔버 엘리베이터 회전보정 구조 적용.',
    },
  },

  contact: {
    key: 'contact',
    badge: 'SUBSYSTEM 04 · TEST SITE & ISC SOCKET',
    titleKo: '컨택부 (Test Site & ISC 실리콘 러버 소켓)',
    titleEn: 'Pusher · Match Plate · TFE Insert · ISC iSC Rubber Socket · Hi-Fix/TIU',
    summaryKo:
      '열안정화된 TFE 512P 테스트 트레이를 ISC(㈜아이에스시) 도전성 실리콘 러버 소켓(iSC) 매트릭스에 정렬하고, 푸셔·매치 플레이트가 10~25 gf/ball(512P DDR5/UFS 6.2~15.4 kN · LPDDR5X 315B 24~32 kN, 포고핀 대비 약 40% 저하중)로 0.10~0.25 mm 압축해 SAC305 BGA 솔더볼을 무손상(No Ball Damage)·초단경로(0.3~1.0 mm) 접촉시킵니다.',
    specChips: {
      m6242p: ['수평 하부 직결 도킹 (Bottom-Up · cbp N280220)', 'ISC iSC 실리콘 러버 소켓 (0.3~1.0mm · 10~25gf/ball)', 'T5588/T5503HS/T5833 · 512P(확장 768P) · 20~40+GHz'],
      sth5800: ['90° 수직 직립 평면 도킹 (KR20080088897A·SANNER)', 'ISC iSC 실리콘 러버 소켓 (Ni/Au 칼럼 · PI 프레임)', 'T5833/T5503 · Magnum VPM · 푸셔 히터(KR101877667B1)'],
    },
    legend: [
      { color: '#cbd5e1', name: '푸셔 블록 & 컴플라이언스 스프링', desc: '사이트별 탄성 보상 및 푸셔 히터 균열화(KR101877667B1)로 512P 평탄도 확보' },
      { color: '#c97438', name: '매치 플레이트 & 구리 가압 페데스탈', desc: 'TFE 균일 압착 푸셔로 6.2~15.4 kN(LPDDR5X 24~32 kN) 압착 및 열전달 보조' },
      { color: '#d4dde8', name: 'TFE 테스트 트레이 + SAC305 실버 BGA 볼', desc: 'Sn-Ag-Cu 실버 솔더볼 · ISC 러버 접촉으로 볼 스크래치 최소화(No Ball Damage)' },
      { color: '#f0c954', name: 'ISC 실리콘 러버 소켓 (iSC · Ni/Au 칼럼 · PI 프레임)', desc: '0.3~1.0mm 실리콘 시트 내 수직 Ni/Au 입자 칼럼 + PI 보강필름(KR101366171B1·CN104884964A) · iSP 포고핀(2~5mm·20~40gf) 대비 초고속·저하중' },
      { color: '#0d5c36', name: 'Hi-Fix / TIU 로드보드 (ENIG/Au 패드)', desc: '무납땜 직압착 ENIG 패드로 모듈형 러버 시트 고속 교체 및 20~40+GHz(224G WiDER-Coax) 전송' },
    ],
    steps: [
      { title: 'TFE 테스트 트레이 진입 & 소켓 가이드 1차 정렬', desc: '푸셔와 매치 플레이트가 전진하면서 테이퍼드 가이드 핀이 ISC CNC 금속 소켓 가이드 부싱에 삽입되어 서브밀리미터 정렬과 과압착 하드스톱을 확보합니다.' },
      { title: 'ISC 러버 소켓 0.10~0.25mm 압축 & 무손상 밀착', desc: '10~25 gf/ball 저하중으로 실리콘 엘라스토머와 수직 Ni/Au 도전 입자 칼럼이 Z축만 선택 도통하며, 포고핀(iSP)과 달리 SAC305 BGA 볼 손상(No Ball Damage)이 거의 없습니다.' },
      { title: '512P 초단경로(0.3~1.0mm) 고속 병렬 테스트', desc: '0.3~1.0mm 초단 신호 경로와 <30~50 mΩ 저저항으로 20~40+ GHz 고속 DDR5/LPDDR5X/HBM 신호를 무왜곡 인가하고 BIN 맵을 수집합니다.' },
      { title: '가압 해제 · 비연마 세정/패드 관리 & 출고', desc: '테스트 완료 즉시 푸셔가 후퇴하며, 러버 소켓은 비연마 클리닝 시트·인시추 패드 AOI·고속 시트 교체로 관리합니다. (금속 iSP 포고핀은 CRES 선별 UV 레이저 세정 적용)' },
    ],
    diff: {
      m6242p: '수평 하부 도킹(cbp N280220·US7642795B2): 하부 Hi-Fix 로드보드 위 ISC iSC 실리콘 러버 소켓(메모리 양산 주력, 포고 iSP 대비 40% 저하중)에 상부 푸셔가 하향(-Y) 가압해 512P(확장 768P)를 동시 컨택합니다.',
      sth5800: '90° 수직 직립 도킹(KR20080088897A·SANNER): TFE Insert Carrier가 90° 직립하고 수평 푸셔(+Z→-Z, KR101877667B1)가 후면 수직 TIU 로드보드 위 ISC iSC 러버 소켓 월에 정밀 밀착합니다.',
    },
  },

  unloading: {
    key: 'unloading',
    badge: 'SUBSYSTEM 05 · UNLOADING & BIN SORT',
    titleKo: '언로딩부 (Unloading Gang P&P & BIN Sort)',
    titleEn: 'RIGHT DESOAK/Exit Tray · UL Buffer · Vacuum/Fiber Check · BIN Sort',
    summaryKo:
      '우측 Exit/Desoak 챔버에서 상온 회복되어 출고된 테스트 트레이에서 다중 선택-진공 갱 소터(확대 2×3은 실제 16/32-노즐 헤드의 매크로 단면)가 칩을 동시 흡착해 전용 언로드 스테이지(윈도우 406 / 언로드 플레이트 80)의 BIN1·BIN2·BIN3 트레이로 고속 분류합니다. 표준 M6242·STH-5800 언로딩부는 인라인 비전 카메라 없이 노즐별 진공압 센서·광섬유 유무 감지 및 UL 버퍼 셔틀로 분류하며, 인라인 비전은 업그레이드 시 활성화됩니다.',
    specChips: {
      m6242p: ['우측 Exit Chamber 출고 · 표준 인라인 비전 없음', '개별 노즐 진공압·광센서 검증 · 언로더 윈도우(406)', '42,200 UPH 고속 복합 암 교대 분류 → ST4~ST9'],
      sth5800: ['우측 Desoak 출고 · 표준 인라인 비전 없음', '개별 노즐 진공압·광센서 + UL 버퍼 · 언로드 플레이트(80)', '29,000 UPH @ 3BIN 512P (1BIN STH-5700F 40k)'],
    },
    legend: [
      { color: '#22c55e', name: 'BIN1 PASS (양품 · 최단 동선)', desc: '전체의 ~90%+를 차지하는 양품을 우측 Exit 출구 최인접 스테이지에 배치' },
      { color: '#f59e0b', name: 'BIN2 RETEST (재검사 · 선택 드롭)', desc: '컨택 불량 의심 등 자동 재테스트 대상만 해당 노즐 진공 해제' },
      { color: '#ef4444', name: 'BIN3 FAIL (불량 · 선택 드롭)', desc: '전기적 결함 판정 패키지만 격리 배출' },
      { color: '#38bdf8', name: '6-노즐 선택 진공 갱 헤드 & SMC 밸브', desc: '혼합 BIN 동시 흡착 후 각 BIN 위치에서 일치하는 노즐만 독립 하강' },
      { color: '#d8e1ec', name: '우측 Exit/Desoak 출구 · UL 버퍼 · 진공/광센서 검증', desc: '표준 M6242·STH-5800 언로딩부는 인라인 비전 없음 — N2 출구·UL 버퍼·개별 진공압/광섬유 센서 검증 (인라인 비전은 업그레이드 시 활성)' },
    ],
    steps: [
      { title: '우측 Exit/Desoak 출고 & 래치 개방', desc: '우측 N2 에어커튼 출구를 통과해 상온 회복된 테스트 트레이가 도착하면 하부 Latch Opener가 인서트 래치를 열어줍니다.' },
      { title: '혼합 BIN 동시 진공 흡착 & 진공압·광센서 검증', desc: '다중 갱 소터(확대 2×3 / 실제 16~32노즐)가 PASS·RETEST·FAIL 혼합 패키지를 한 번에 흡착하고, 표준 언로딩부는 인라인 비전 없이 개별 노즐 진공압 센서·광섬유 유무 감지 및 UL 버퍼 셔틀로 BIN 매핑을 확인합니다. (하부 OTF/AI 3D 인라인 비전은 업그레이드 탭에서 활성)' },
      { title: '선택 진공 해제 (BIN1 → BIN2 → BIN3)', desc: '최단 동선의 BIN1에서 양품 노즐만, BIN2에서 재검 노즐만, BIN3에서 불량 노즐만 독립 하강해 전용 언로드 스테이지 트레이에 안착시킵니다.' },
      { title: '만재 BIN 트레이 스토커 반입 & 빈 테스트 트레이 복귀', desc: '가득 찬 BIN 고객 트레이는 트레이 트랜스퍼가 전면 BIN 스토커로 이송·적재하고, 빈 테스트 트레이는 하부 리턴 루프로 로딩부에 복귀합니다.' },
    ],
    diff: {
      m6242p: '우측 Exit Chamber 출고 트레이에서 인라인 비전 없이 개별 진공압·광센서 검증만으로 복합 암(Complex Arm) 언로더가 언로더 윈도우 스테이지(406)에 분류 적재 후 언더덱 트랜스퍼(205)로 9스토커 중 BIN 베이로 반입합니다.',
      sth5800: '우측 Desoak 출고 트레이에서 표준 인라인 비전 없이 개별 진공압·광센서 및 UL 버퍼 셔틀로 리니어 선택진공 소터가 언로드 플레이트(80)에 3BIN 분류(3BIN 멀티스톱으로 1BIN 40k 대비 29k UPH) 후 KR101452095B1 제3 트랜스퍼(130)로 BIN 스토커에 적재합니다.',
    },
  },

  'test-tray': {
    key: 'test-tray',
    badge: 'CARRIER ANATOMY · TFE 512P INSERT CARRIER',
    titleKo: '테스트 트레이 (TFE 512P Insert Carrier)',
    titleEn: 'TFE Multi-Layer Insert Carrier · Support Film · Inter-Frame · Recessed Latch',
    summaryKo:
      'JEDEC 고객 트레이와 달리 -60°C~+160°C 극한 온도와 512P 동시 컨택 하중을 견디는 TFE(㈜티에프이) 특허 기반 32×16(512P = 4×2 모듈 블록 × 8×8 포켓) 다층 정밀 캐리어입니다(확대 뷰 4×2 8포켓은 32×16 512P의 1/64 모듈러 인서트 단위 단면). 경질 아노다이징 Al 프레임에 2단 결합홀(151) 플로팅 PEEK 인서트, 초박형 지지 필름(131/133), 매개 프레임, 리세스 훅 래치가 일체 결합됩니다.',
    specChips: {
      m6242p: ['TFE COK 512P (32×16 · 4×2 블록 × 8×8 · 확장 768P 32×24)', '0.25~0.27mm 미세피치 · Support Film(131) · 매개 프레임', 'ESD 10⁵–10⁹ Ω/sq · 2단 결합홀(151) ±0.10~0.20mm 플로팅'],
      sth5800: ['TFE COK 512P (32×16 · 4×2 블록 × 8×8) · -60~+160°C', '리세스 훅 래치+토션스프링(90° 수직 직립 이탈 방지)', 'KR101794775B1 · WO2025211526A1 · US11892500B2 호환'],
    },
    legend: [
      { color: '#dce4ee', name: '아노다이징 Al 프레임 · 대류 슬롯 · 숄더 스크류', desc: '강제 대류 슬롯·데이텀 부싱·45° 노치·RFID 태그 및 2단 결합홀용 단차 숄더 스크류' },
      { color: '#d97706', name: 'TFE 지지 필름(131/133) & 매개 프레임 [특허]', desc: 'BGA 볼 관통홀(131)·릴리프홀(133) 초박형 필름 + 링형 금속 매개 프레임(KR101794775B1·WO2025211526A1)' },
      { color: '#474036', name: '플로팅 PEEK/PAI 인서트 · ESD 리브(119)', desc: 'ESD 10⁵–10⁹ Ω/sq 폴리머 · 2단 결합홀(151)과 하부 엘라스토머로 ±0.10~0.20mm 미세 플로팅' },
      { color: '#38bdf8', name: '리세스 훅 래치 · 토션스프링 · 오프셋 오프너', desc: '인서트 측면 리세스 홈에 일체 장착(동시 플로팅) · 하부 오프셋 핀이 캠 테일을 밀어 회전 개방' },
      { color: '#d4dde8', name: 'FBGA 패키지 & SAC305 실버 솔더볼', desc: 'Sn-Ag-Cu 실버 솔더볼이 지지 필름 관통홀(131)을 통해 ISC 러버 소켓 Ni/Au 칼럼에 직접 접촉' },
    ],
    steps: [
      { title: 'TFE 특허 6단 다층 구조 (Insert Carrier)', desc: '플라스틱 JEDEC 트레이는 극한 온도·미세 피치 컨택이 불가능하므로, TFE Insert Carrier는 Al 프레임 + 지지 필름(131/133) + 매개 프레임 + PEEK 포켓 + 리세스 래치의 다층 구조로 0.25~0.27mm 미세 피치 컨택 스트로크를 확보합니다.' },
      { title: '2단 결합홀(151) ±0.10~0.20mm 일체 플로팅', desc: '노출 코일스프링 대신 단차 숄더 스크류·2단 결합홀(151)·하부 엘라스토머 패드로 각 인서트가 ±0.10~0.20mm 미세 유동하며, 리세스 래치와 BGA가 인서트와 함께 움직여 간섭 없이 ISC 소켓에 자가정렬합니다.' },
      { title: '오프셋 래치 오프너 & 리세스 훅 래치 원리', desc: '평소에는 토션스프링 훅 래치가 90° 수직 직립(STH-5800) 시에도 패키지를 견고히 파지하고, 로딩/언로딩 시 수평 오프셋된 하부 오프너 핀이 각진 캠 테일을 밀어 올려 모멘트 암으로 부드럽게 개방합니다.' },
      { title: 'ESD 방전 경로 & 폐루프 고속 순환', desc: '매개 프레임의 ESD 방전 브리지와 ESD 차단 리브(119)가 정전기(10⁵–10⁹ Ω/sq)를 차단하며, 로딩→소크→ISC 컨택→Exit/디소크→언로딩 폐루프를 연속 순환합니다.' },
    ],
    diff: {
      m6242p: '수평 반송·수평 하부 도킹(512P/확장 768P, -55~+125°C)에 최적화된 TFE Memory Kit(Insert Carrier · Balanced Pusher · Magnet Picker)로 고속 평면 강성과 대류 슬롯 열균일성을 극대화합니다.',
      sth5800: '테스트 사이트 90° 수직 직립(-60~+160°C) 환경에서 BGA 이탈을 완벽히 막는 TFE 리세스 훅 래치·토션스프링과 KR102037924B1/US11892500B2 열챔버 엘리베이터 호환 가이드가 핵심입니다.',
    },
  },

  'ctray-direct': {
    key: 'ctray-direct',
    badge: 'NEXT-GEN ARCHITECTURE · ZERO-P&P C-TRAY DIRECT TEST',
    titleKo: 'C-Tray 직결 테스트 (무로딩·무언로딩 2-Step 512P)',
    titleEn: 'Open-Bottom Low-CTE C-Tray · 2-Step Interleaved ISC Socket · Direct-ATC · Virtual BIN',
    summaryKo:
      'Test Tray(14매/대 · 인서트 7,168개)와 Chamber 내 로딩·언로딩 P&P를 완전히 제거하고, 바닥이 관통 개방된 저CTE 내열 JEDEC C-Tray(CF-PEEK / Al-CFRP 하이브리드)를 8-Tray 뱅크로 직결 도킹하는 차세대 아키텍처입니다. 2× 피치 완화 ISC 러버 소켓 위에서 XYθ 스테이지가 1피치 2-Step 이동하며 상부 Direct-ATC 전도 푸셔로 국부 열제어 후 SEMI E142 가상 BIN Map으로 1BIN 직배출해 외부 1:N 고속 Sorter에서 일괄 분류합니다.',
    specChips: {
      m6242p: ['수평 직결 최적 · Test Tray 0매 (인서트 7,168개 제거)', '8-Tray 2-Step 512P (2×피치 완화 · 스텝 +1.3s)', 'CF-PEEK/하이브리드(CTE 15~18) · Direct-ATC 국부전도'],
      sth5800: ['90° 수직 적용 시 진공 리텐션/수평 챔버 전환 권장', 'Direct-ATC + Dry N₂(-75°C) 로드락 · -40~+125°C', 'SEMI E142 가상맵 + 2D DPM(0 ppm) + 1.1s Re-Plunge'],
    },
    legend: [
      { color: '#f97316', name: '상부 Direct-ATC 전도 푸셔 & Graphite TIM', desc: '래치가 없는 개방 상면에 직접 밀착해 칩만 국부 가열/냉각(열평형 6~15s · 트레이 열변위 55% 억제)' },
      { color: '#52493d', name: 'Open-Bottom 저CTE C-Tray + 0.4mm 지지 턱/PI', desc: 'JEDEC 322.6×135.9mm 호환 · CF-PEEK/Al-CFRP(CTE 15~18) · BGA 하부 완전 개방 · UHF RFID 내장' },
      { color: '#f59e0b', name: '중앙 데이텀 핀 & 진공 평탄화 클램프', desc: '중앙 기준 고정으로 최외곽 CTE 변위 50% 반감 + 진공/기계 클램프로 트레이 휨 78% 억제' },
      { color: '#f0c954', name: '2×피치 완화 ISC 실리콘 러버 소켓 (iSC)', desc: '10~20gf/ball 저하중 무손상 접촉(하중 -40%) · 2-Step 인터리브로 기존 Hi-Fix 배선 밀도 유지' },
      { color: '#22d3ee', name: '하부 6-DOF 비전 카메라 & Dry N₂ 커튼', desc: '포켓 기준 마크 XYθ ±8µm 보정 + 영하(-40~-55°C) 운전 시 이슬점 -75°C Dry N₂ 결로 차단' },
    ],
    steps: [
      { title: '진공 평탄화 클램프 체결 · 중앙 데이텀 & 6-DOF 비전 정렬', desc: 'OHT에서 직투입된 Open-Bottom C-Tray를 중앙 데이텀 핀에 고정해 열변위를 반감하고, 4점 진공 클램프로 휨을 210µm 러버 스트로크 이내로 평탄화한 뒤 하부 6-DOF 비전으로 ±8µm 정렬합니다.' },
      { title: 'Step 1 (짝수열 512P) · Direct-ATC 국부 전도 & ISC 러버 접촉', desc: '상부 래치가 없어 100% 개방된 칩 상면에 Direct-ATC 전도 푸셔가 밀착해 6~15초 만에 목표 온도로 제어하면서, 2× 피치 완화 ISC 러버 소켓에 저하중(17gf/ball) 무손상 컨택합니다.' },
      { title: 'XYθ 1피치 미세 스텝(+1.3s) → Step 2 (홀수열 512P) 연속 테스트', desc: '푸셔 미세 상승 후 XYθ 리니어 스테이지가 정확히 1포켓 피치만 이동해 나머지 홀수열 512P를 동일 소켓으로 연속 테스트합니다. PCB 배선 밀도와 국부 압력 한계를 동시에 해결합니다.' },
      { title: '현장 1.1s Auto Re-Plunge 구제 & SEMI E142 가상맵 1BIN 배출', desc: 'Contact Fail(황색) 감지 시 외부 Sorter로 보내지 않고 Chamber 내에서 1.1초 즉시 재압착해 ~78%를 구제한 뒤, SEMI E142 전자맵을 붙여 외부 1:N 고속 Sorter(2D DPM 전수 검증)로 직배출합니다.' },
    ],
    diff: {
      m6242p: 'M6242P 수평 하부 도킹 구조와 완벽히 정합되어 중력 방향 이탈 우려 없이 Open-Bottom C-Tray 직결 적용이 가장 유리합니다. (DRAM 2CH:1SRT 기준 UPH +9.6% · CapEx -16% · Test Tray 0매)',
      sth5800: 'STH-5800 90° 수직 사이트는 무래치 C-Tray에서 칩 낙하 위험이 있으므로, C-Tray 직결 채택 시 수평 테스트 사이트로 전환하거나 -60~+160°C 극한 대역은 탈착식 진공 카트리지(2안) 방식을 병행합니다.',
    },
  },
});

