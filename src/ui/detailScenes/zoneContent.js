/**
 * Structured Korean engineering explanations, part legends (color-synced to the 3D
 * close-up dioramas), operating sequences, and Advantest M6242P vs SEMES STH-5800
 * comparison highlights for all 6 subsystem detail popup zones.
 */

export const ZONE_CONTENT = Object.freeze({
  loader: {
    key: 'loader',
    badge: 'SUBSYSTEM 01 · MODULAR TRAY STOCKER',
    titleKo: '스토커부 (공용 트레이 스토커 · 엘리베이터)',
    titleEn: 'Modular Front Tray Stockers (Load · Empty · BIN) & C-Tray Adjust',
    summaryKo:
      '전면의 Load(ST1~2/STK1~2), 공트레이(ST3/STK3), BIN 분류(ST4~8/STK4~7) 베이는 모두 동일한 공용 수직 엘리베이터 스토커 하드웨어 모듈입니다. SW 레시피 할당에 따라 승강 방향(▲ 상승 공급 ↔ ⇅ 버퍼 ↔ ▼ 하강 적재)만 반전되며, C-Tray Adjust 정렬 클램프·광학 센서·상부 셔틀로 20단 JEDEC 고객 트레이를 정밀 공급·회수합니다.',
    specChips: {
      m6242p: ['전면 8베이 공용 스토커 (ST1~ST8)', '볼스크류(Ball-Screw) ▲공급 / ▼적재 전환', 'C-Tray Adjust 퀵체인지 COK'],
      sth5800: ['전면 7베이 공용 벨트 스토커 (STK1~STK7)', 'SW 역할 할당 (Load · Empty · 3BIN)', 'Non-Stop 연속 매거진 보충 · 회수'],
    },
    legend: [
      { color: '#d8e1ec', name: '공용 수직 엘리베이터 (▲/▼ 양방향)', desc: 'M6242P 볼스크류 / STH-5800 타이밍벨트 — Load ▲상승 공급, BIN ▼하강 적재' },
      { color: '#2b3340', name: '20단 JEDEC 고객 트레이 스택', desc: '카본 ESD 리브 트레이 + 45° Pin-1 챔퍼' },
      { color: '#38bdf8', name: 'C-Tray Adjust 정렬 클램프', desc: '최상단 트레이 X-Y 데이텀 직각 밀착 고정' },
      { color: '#ef4444', name: '광학 트레이 감지 레이저', desc: '최상단 높이·유무·경사(Tilt) 실시간 판별' },
      { color: '#f59e0b', name: '상부 트레이 이송 셔틀', desc: '트레이를 픽업 창으로 슬라이드 후 공트레이 배출' },
    ],
    steps: [
      { title: '공용 스토커 스택 적재 & 광학 스캔', desc: '20단 JEDEC 트레이 스택을 전면 스토커 베이에 투입하면 광학 레이저 센서가 최상단 높이와 수평을 실시간 감지합니다.' },
      { title: '역할별 양방향 Z축 정밀 승강 (▲ / ▼)', desc: '동일한 엘리베이터 모듈이 Load 베이에서는 ▲상승 공급(1단씩 밀어 올림), BIN 베이에서는 ▼하강 적재(완료 트레이 축적)로 동작합니다.' },
      { title: 'C-Tray Adjust 직각 정렬', desc: '4코너 공압 정렬 클램프가 트레이 외곽을 데이텀 기준면에 밀착시켜 픽업 좌표 오차(±0.1mm 이내)를 제거합니다.' },
      { title: '픽업 윈도우 이송 & 공트레이 순환', desc: '상부 리니어 셔틀이 트레이를 로딩/언로딩 픽업 창으로 공급하고, 빈 고객 트레이는 공트레이 전용 스토커(ST3/STK3)로 자동 회수합니다.' },
    ],
    diff: {
      m6242p: '전면 8베이(ST1~ST8: 기본 Load 2 + Empty 1 + Good 3 + Retest 1 + Fail 1) 모두 동일한 볼스크류 리프트 스토커 구조이며, 하단 🗄 스토커 패널에서 베이 역할을 실시간 재할당할 수 있습니다.',
      sth5800: '전면 7베이(STK1~STK7: 기본 Load 2 + 중앙 Empty 1 + 3BIN 4베이) 공용 타이밍벨트 스토커 구조로 저소음·고속 트레이 교체 및 유연한 Load/BIN 베이 재할당을 지원합니다.',
    },
  },

  loading: {
    key: 'loading',
    badge: 'SUBSYSTEM 02 · LOADING PICK & PLACE',
    titleKo: '로딩부 (Loading P&P & Vision)',
    titleEn: 'Variable-Pitch Picker · Vision Align · Latch Opener',
    summaryKo:
      '다중 가변 피치 진공 노즐이 JEDEC 고객 트레이에서 BGA 메모리 패키지를 동시 흡착한 뒤, 이동 중 피치를 확장하며 비전 카메라로 솔더볼/외곽 오차(ΔX·ΔY·Δθ)를 보정하고, 래치 오프너로 열린 테스트 트레이 인서트에 정밀 안착시킵니다.',
    specChips: {
      m6242p: ['Advantest 듀얼 복합 암 (Complex Arm)', '가변 피치 다중 진공 노즐', 'Set Plate + Latch Opener 정밀 안착'],
      sth5800: ['고속 X-Y-Z 리니어 서보 갠트리', 'Vision Auto-Teaching 자동 좌표 학습', '실시간 ΔX/ΔY/Δθ 비전 정렬'],
    },
    legend: [
      { color: '#38bdf8', name: '가변 피치 진공 노즐 & 호스', desc: 'JEDEC 좁은 피치 → 테스트 트레이 넓은 피치 실시간 확장' },
      { color: '#22d3ee', name: '비전 카메라 · 동축 링 LED', desc: '하부 BGA 볼 배열 및 ΔX/ΔY/Δθ 정밀 스캔' },
      { color: '#d8e1ec', name: '512P 테스트 트레이 프레임', desc: '고내열 알루미늄 캐리어 + 플로팅 PEEK 인서트' },
      { color: '#f59e0b', name: '래치 오프너 (Latch Opener)', desc: '하부 핀 상승으로 인서트 이탈방지 래치를 자동 개방' },
      { color: '#f0c954', name: 'BGA 패키지 & 골드 솔더볼', desc: '소프트랜딩(Soft-Landing)으로 볼 손상 방지' },
    ],
    steps: [
      { title: 'JEDEC 트레이 다중 진공 흡착', desc: '좁은 피치로 수축된 멀티 진공 노즐이 고객 트레이의 BGA 패키지를 S-Curve 감속으로 부드럽게 흡착합니다.' },
      { title: '이동 중 가변 피치 확장 & 비전 검사', desc: '피커가 비전 정렬 스테이션 상공을 통과할 때 시저/리드스크류 기구로 노즐 간격을 확장하고, 동축 링 LED·카메라가 ΔX·ΔY·Δθ를 보정합니다.' },
      { title: '테스트 트레이 래치 오프너 개방', desc: '안착 직전 하부의 Latch Opener 액추에이터 핀이 상승하여 PEEK 인서트의 스프링 래치를 양쪽으로 열어줍니다.' },
      { title: '인서트 정밀 안착 & 래치 잠금', desc: '보정된 위치로 BGA 패키지를 인서트에 안착 후 진공을 해제하고, 래치 오프너가 하강하면 래치가 패키지를 안전하게 고정합니다.' },
    ],
    diff: {
      m6242p: '듀얼 복합 암(Complex Arm) 고속 교대 이송으로 픽앤플레이스 유휴 시간을 은폐하여 최대 42,200 UPH 초고속 DRAM 로딩을 실현합니다.',
      sth5800: '고강성 X-Y-Z 리니어 서보 갠트리에 Vision Auto-Teaching을 결합해 COK 품종 교체 시 픽업·소켓 좌표를 자동 학습하여 셋업 시간을 단축합니다.',
    },
  },

  soak: {
    key: 'soak',
    badge: 'SUBSYSTEM 03 · THERMAL CONDITIONING',
    titleKo: 'SOAK부 (Soak Thermal Chamber)',
    titleEn: 'Vertical Soak Elevator · Convection Heater & LN2 Cryo',
    summaryKo:
      '칩이 적재된 금속 테스트 트레이를 단열 소크 챔버 내부의 다단 수직 엘리베이터 랙으로 단계별 이송하면서, 히터 카트리지·LN2 극저온 증발기 및 고속 원심 블로어의 강제 대류로 목표 온도(-60°C~+160°C)까지 ±1.0~1.5°C 균일 열평형을 맞춥니다.',
    specChips: {
      m6242p: ['표준 -10~+100°C (확장 -40~+125°C)', '챔버 온도 균일도 ±1.5°C', '다단 수직 소크 스택 + 고속 대류팬'],
      sth5800: ['초광대역 -60°C ~ +160°C Tri-Temp', 'LN2 극저온 증발 + 초건조 GN2 퍼지', '이슬점(Dew Point) < -65°C 결로 억제'],
    },
    legend: [
      { color: '#d8e1ec', name: '6단 수직 소크 엘리베이터', desc: '테스트 트레이를 1단씩 순차 이송하며 충분한 체류(Soak) 시간 확보' },
      { color: '#f97316', name: '핀 히터 카트리지 (고온)', desc: '고온 테스트(+85~+160°C) 시 대류 공기를 급속 가열' },
      { color: '#38bdf8', name: 'LN2 극저온 증발 코일 (저온)', desc: '액체질소 기화 냉각으로 -40~-60°C 극저온 달성' },
      { color: '#cbd5e1', name: '고속 원심 블로어 & 배플', desc: '트레이 전 단에 균일 풍속의 층류 강제 대류 순환' },
      { color: '#a78bfa', name: '3D 열대류 기류 (온도 연동)', desc: '현재 설정 온도에 따라 극저온 청색 ↔ 고온 적황색 실시간 변화' },
    ],
    steps: [
      { title: '로딩 완료 테스트 트레이 반입', desc: '게이트 셔터가 열리며 BGA 패키지가 고정된 금속 테스트 트레이가 소크 챔버 엘리베이터 최하단 슬롯으로 진입합니다.' },
      { title: '다단 수직 인덱싱 체류 (Thermal Soak)', desc: '6단 수직 랙이 한 칸씩 상승하며 테스트 사이트 진입 전까지 칩 내부 접합부(Tj)까지 목표 온도로 완전히 열평형을 이룹니다.' },
      { title: '강제 대류 순환 (히터 / LN2)', desc: '후면 원심 블로어가 히터 또는 LN2 증발 코일을 통과한 열풍/냉풍을 가이드 배플로 분배해 모든 트레이 512개 소자에 균일하게 불어줍니다.' },
      { title: '결로 방지 퍼지 & 테스트 사이트 출고', desc: '초건조 CDA/GN2 양압 퍼지로 성에(Frost) 발생을 차단하며, 열평형이 완료된 최상단 트레이를 컨택부(테스트 사이트)로 이송합니다.' },
    ],
    diff: {
      m6242p: '양산 DRAM에 최적화된 -10~+100°C(확장 -40~+125°C) ±1.5°C 콤팩트 고속 대류 챔버로 에너지 소비와 소크 대기 시간을 최소화합니다.',
      sth5800: '차량용·극한 신뢰성 메모리까지 대응하는 -60°C~+160°C 초광대역 Tri-Temp 챔버와 강화된 LN2/GN2 결로 억제 및 디소크(Desoak) 복원 시스템을 탑재합니다.',
    },
  },

  contact: {
    key: 'contact',
    badge: 'SUBSYSTEM 04 · TEST SITE & CONTACT',
    titleKo: '컨택부 (Test Site & Contact Interface)',
    titleEn: 'Pusher · Match Plate · Floating Insert · Pogo Socket · Hi-Fix',
    summaryKo:
      '열안정화된 테스트 트레이를 ATE 테스터의 512P 소켓 매트릭스에 정렬하고, 푸셔·플로팅 컴플라이언스 스프링·매치 플레이트가 균일 하중(수 톤급)으로 가압하여 BGA 골드 솔더볼과 포고핀(Pogo Pin)을 정밀 접촉시켜 고속 전기 테스트를 수행합니다.',
    specChips: {
      m6242p: ['수평 하부 직결 컨택 (Bottom-Up Hi-Fix)', 'Advantest T5503HS / HS2 직결', '최대 512P 동시 가압 · 트윈 컬럼 푸셔'],
      sth5800: ['90° 수직 직립 평면 컨택 (Vertical Plane)', 'Teradyne Magnum / Advantest 멀티 ATE', '수직 헤드 도킹 (Vertical Head Docking)'],
    },
    legend: [
      { color: '#cbd5e1', name: '푸셔 블록 & 컴플라이언스 스프링', desc: '사이트별 탄성 스프링으로 512P 전체 Coplanarity(평탄도) 확보' },
      { color: '#c97438', name: '매치 플레이트 & 구리 가압 페데스탈', desc: '패키지 상면을 수직 가압하고 열전달 보조' },
      { color: '#3b352d', name: '테스트 트레이 + 플로팅 PEEK 인서트', desc: '가이드 핀 삽입 시 ±0.3mm 자가정렬 후 BGA 지지' },
      { color: '#f0c954', name: 'BGA 솔더볼 ↔ 골드 포고핀 소켓', desc: '초단거리 저임피던스 전기적 접촉 인터페이스' },
      { color: '#0d5c36', name: 'Hi-Fix / TIU 멀티레이어 로드보드', desc: 'ATE 테스트 헤드와 직결되어 고속 512P 신호 인가' },
    ],
    steps: [
      { title: '테스트 트레이 진입 & 가이드 핀 1차 정렬', desc: '푸셔와 매치 플레이트가 전진하면서 테이퍼드 가이드 핀이 소켓 가이드 프레임 부싱에 삽입되어 서브밀리미터 정렬을 완료합니다.' },
      { title: '균일 가압 & BGA-포고핀 밀착 (Contact)', desc: '컴플라이언스 스프링이 탄성 압축되며 구리 가압 페데스탈이 BGA 패키지를 눌러 골드 솔더볼이 소켓의 골드 포고핀을 균일 하중으로 압착합니다.' },
      { title: '512P 고속 병렬 전기 테스트 (ATE Pulse)', desc: 'Hi-Fix / TIU 다층 로드보드를 통해 ATE 테스터가 초고속 전기·기능 패턴을 동시 인가하고 각 소자의 Pass/Retest/Fail BIN 결과를 수집합니다.' },
      { title: '푸셔 후퇴 & 트레이 출고', desc: '테스트 완료 즉시 푸셔가 부드럽게 후퇴해 접촉 하중을 해제하고, 테스트 트레이는 디소크(Desoak) 챔버로 인덱싱됩니다.' },
    ],
    diff: {
      m6242p: '수평 하부 도킹(Horizontal Bottom-Up): 테스트 트레이가 수평으로 놓이고 상부 푸셔가 하향(-Y) 가압하여 하부 Advantest T5503HS Hi-Fix 소켓 보드에 직결합니다.',
      sth5800: '90° 수직 직립 도킹(Vertical Plane): 테스트 트레이가 90° 수직으로 세워지고(래치가 칩 이탈 방지), 수평 푸셔(+Z→-Z)가 후면 수직 Teradyne/Advantest TIU 소켓 월에 밀착합니다.',
    },
  },

  unloading: {
    key: 'unloading',
    badge: 'SUBSYSTEM 05 · UNLOADING & BIN SORT',
    titleKo: '언로딩부 (Unloading & BIN Sorting)',
    titleEn: 'Desoaked Tray · Selective Sorting Picker · Multi-BIN Stockers',
    summaryKo:
      '디소크(Desoak)를 마치고 상온 회복된 테스트 트레이에서 ATE 테스트 판정 결과(BIN1 양품 · BIN2 재검 · BIN3 불량)에 따라 고속 소팅 피커가 메모리 패키지를 등급별로 선별 흡착하여 전용 BIN 고객 트레이 스태커로 자동 분류합니다.',
    specChips: {
      m6242p: ['언로딩 복합 암 → ST4~ST8 BIN 스토커 분류', 'Good 3 + Retest 1 + Fail 1 고속 분류', '복합 암 초고속 교대 언로딩 P&P'],
      sth5800: ['언로딩 소터 갠트리 → STK4~STK7 BIN 스토커', '29,000 UPH @ 3BIN 512P 표준 분류', 'Auto-Retest 자동 재검사 루프 지원'],
    },
    legend: [
      { color: '#22c55e', name: 'BIN1 PASS (양품 칩 · 스토커)', desc: '정상 출하용 양품 메모리 패키지 전용 트레이' },
      { color: '#f59e0b', name: 'BIN2 RETEST (재검사 칩 · 스토커)', desc: '컨택 불량 의심 등 자동 재테스트 대상 분리' },
      { color: '#ef4444', name: 'BIN3 FAIL (불량 칩 · 스토커)', desc: '전기적 결함 판정 패키지 격리 배출' },
      { color: '#38bdf8', name: '선별 소팅 피커 & 상태 LED 노즐', desc: '현재 흡착 중인 칩의 BIN 등급 색상으로 실시간 점등' },
      { color: '#d8e1ec', name: '디소크 완료 테스트 트레이 & 래치 오프너', desc: '언로딩 완료 후 빈 트레이는 하부 리턴 루프로 복귀' },
    ],
    steps: [
      { title: '디소크 트레이 진입 & 래치 개방', desc: '상온으로 회복된 테스트 트레이가 언로딩 스테이션에 도착하면 하부 Latch Opener가 인서트 래치를 열어 칩을 픽업 가능 상태로 해제합니다.' },
      { title: 'BIN 맵 기반 선별 흡착', desc: 'ATE로부터 수신한 512P BIN 맵에 따라 소팅 피커가 동일 등급(PASS / RETEST / FAIL) 칩만 선택적으로 진공 흡착합니다.' },
      { title: '전용 BIN 고객 트레이 고속 적재', desc: '노즐 상태 LED로 현재 등급을 표시하며 해당 BIN 베이(BIN1·BIN2·BIN3)의 고객 트레이 포켓에 정확히 안착시키고 실시간 수율을 집계합니다.' },
      { title: '만재 트레이 승강 교체 & 빈 테스트 트레이 복귀', desc: '가득 찬 BIN 고객 트레이는 엘리베이터가 하강해 배출하며, 비워진 테스트 트레이는 하부 리턴 셔틀을 통해 로딩부로 순환합니다.' },
    ],
    diff: {
      m6242p: '복합 암(Complex Arm) 듀얼 소팅 헤드와 ST4~ST8(Good×3, Retest×1, Fail×1) 다중 BIN 베이 구성으로 대량 DRAM 양산 시 병목 없는 고속 분류를 수행합니다.',
      sth5800: 'STK4~STK7 벨트 엘리베이터 기반 3BIN+ 고속 분류와 실시간 수율 모니터링, 그리고 BIN2 재검 대상 자동 재투입(Auto-Retest) 워크플로우에 최적화되어 있습니다.',
    },
  },

  'test-tray': {
    key: 'test-tray',
    badge: 'CARRIER ANATOMY · 512P TEST TRAY',
    titleKo: '테스트 트레이 (512P Carrier Tray)',
    titleEn: 'Anodized Frame · Floating PEEK Insert · Retention Latch · BGA',
    summaryKo:
      'JEDEC 고객 트레이와 달리 -60°C~+160°C 극한 온도와 수 톤급 512P 동시 컨택 하중을 견디며 설비 내부를 순환하는 핵심 정밀 캐리어입니다. 알루미늄 프레임 안에 ±X/Y 유동(Floating) PEEK 인서트와 스프링 이탈방지 래치가 결합되어 있습니다.',
    specChips: {
      m6242p: ['16×32 매트릭스 최대 512P 캐리어', '내열 알루미늄 프레임 + PEEK 인서트', 'Latch Opener 연동 고속 개폐 구조'],
      sth5800: ['-60~+160°C 열팽창 보정 플로팅 인서트', '90° 수직 직립 컨택 시 완벽한 칩 이탈 방지', 'RFID / 2D 바코드 트레이 이력 추적'],
    },
    legend: [
      { color: '#dce4ee', name: '아노다이징 알루미늄 캐리어 프레임', desc: '고강성 경량 프레임 · 정밀 데이텀 부싱 · 45° 오리엔테이션 노치 · RFID 태그' },
      { color: '#474036', name: '플로팅 PEEK / Torlon 인서트', desc: '초고내열 절연 폴리머 포켓 · 소켓 가이드 핀에 맞춰 ±0.3mm 자가정렬' },
      { color: '#cbd5e1', name: '±X/Y 플로팅 컴플라이언스 스프링', desc: '열팽창 편차를 흡수하고 각 인서트가 독립적으로 미세 유동하도록 지지' },
      { color: '#38bdf8', name: '듀얼 스프링 리텐션 래치 (Latch)', desc: '로딩/언로딩 시에만 열리고 반송·90° 수직 회전 중 패키지를 견고히 파지' },
      { color: '#f0c954', name: 'BGA 메모리 패키지 & 솔더볼 배열', desc: '인서트 하부 개구부를 통해 골드 솔더볼이 포고핀 소켓에 직접 노출' },
    ],
    steps: [
      { title: '왜 고객 트레이 대신 테스트 트레이를 쓰는가?', desc: '플라스틱 JEDEC 고객 트레이는 고온(+160°C)에서 변형되고 공차가 커서 512P 동시 소켓 접촉이 불가능하므로 전용 금속 캐리어에 옮겨 테스트합니다.' },
      { title: '플로팅 인서트(Floating Insert)의 자가정렬', desc: '알루미늄 프레임과 PEEK 인서트 사이에 미세 유동 스프링이 있어, -60~+160°C 열팽창이 생겨도 소켓 가이드 핀에 개별적으로 정확히 정렬됩니다.' },
      { title: '스프링 래치 & 래치 오프너 연동 원리', desc: '평소에는 듀얼 스프링 래치가 BGA 상면 가장자리를 눌러 90° 수직 회전(STH-5800)에도 칩이 빠지지 않으며, 하부 오프너 핀이 밀어 올릴 때만 개방됩니다.' },
      { title: '폐루프 순환 (Closed-Loop Circulation)', desc: '로딩 → 소크 → 컨택 → 디소크 → 언로딩을 거친 빈 테스트 트레이는 하부 리턴 트랙을 통해 다시 로딩부로 연속 순환합니다.' },
    ],
    diff: {
      m6242p: '수평 반송·수평 하부 컨택 구조에 맞춰 평면 강성과 초고속 셔틀 이송 경량화에 중점을 둔 512P 캐리어 프레임을 사용합니다.',
      sth5800: '테스트 사이트에서 90° 수직 직립 상태로 전환되므로, 극저온(-60°C) 수축 환경에서도 BGA 이탈을 완벽히 막는 강화 듀얼 스프링 래치와 광대역 열팽창 보정 인서트가 핵심입니다.',
    },
  },
});
