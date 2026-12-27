/**
 * 4-Tier Motor, Actuator & Sensor Upgrade / Removal Quantitative UPEH & Quality Model
 * Extracted from verified engineering spec `docs/motors-sensors-upeh-spec.md` (Schema v2.0.0).
 *
 * Powers the interactive Before -> After Analyzer inside SubsystemDetailModal & live simState.
 */

export const MECHATRONICS_TIER_ORDER = Object.freeze([
  'removed',
  'baseline',
  'available',
  'future',
]);

export const MECHATRONICS_TIERS = Object.freeze({
  removed: Object.freeze({
    id: 'removed',
    labelKo: '제거/단순화',
    shortKo: '제거',
    badgeKo: '제거 경고',
    color: '#EF4444',
    trl: '원가절감형',
  }),
  baseline: Object.freeze({
    id: 'baseline',
    labelKo: '현재 사양',
    shortKo: '현재',
    badgeKo: '기준선',
    color: '#64748B',
    trl: 'TRL 9 (현용)',
  }),
  available: Object.freeze({
    id: 'available',
    labelKo: '현존 고급 (TRL 9)',
    shortKo: '현존 고급',
    badgeKo: '즉시 적용 · TRL 9',
    color: '#10B981',
    trl: 'TRL 9 (즉시 적용)',
  }),
  future: Object.freeze({
    id: 'future',
    labelKo: '미래 혁신 (R&D)',
    shortKo: '미래 혁신',
    badgeKo: '미래 혁신 · TRL 5~7',
    color: '#8B5CF6',
    trl: 'TRL 5~7 (차세대)',
  }),
});

export const MECHATRONICS_MACHINE_BASELINES = Object.freeze({
  m6242p: Object.freeze({
    id: 'm6242p',
    name: 'Advantest M6242P',
    parallelism: 512,
    defaultTestTimeSec: 40.0,
    baseIndexTimeSec: 3.68,
    minIndexTimeSec: 1.10,
    baseJamRate: 0.0000833333, // 1 / 12,000
    mttrAssistMin: 1.8,
    lotsPerDay: 1.5,
    baseChangeoverMin: 45.0,
    baseRetestPct: 1.80,
    baseYieldPct: 97.20,
    basePlacementUm: 25.0,
    baseThermalC: 1.50,
  }),
  sth5800: Object.freeze({
    id: 'sth5800',
    name: 'SEMES STH-5800',
    parallelism: 512,
    defaultTestTimeSec: 58.0,
    baseIndexTimeSec: 5.56,
    minIndexTimeSec: 1.60,
    baseJamRate: 0.0000666667, // 1 / 15,000
    mttrAssistMin: 1.7,
    lotsPerDay: 1.5,
    baseChangeoverMin: 28.0,
    baseRetestPct: 1.45,
    baseYieldPct: 97.50,
    basePlacementUm: 18.0,
    baseThermalC: 1.20,
  }),
});

export const MECHATRONICS_MODULES = Object.freeze([
  {
    id: 'gantry_drive',
    key: 'gantry_drive',
    category: 'motor',
    categoryLabelKo: '모터',
    nameKo: 'P&P 갠트리 구동계 (X/Y축)',
    zoneKeys: Object.freeze(['loading', 'unloading']),
    linked3dModules: Object.freeze({
      m6242p: ['load-complex-arm', 'unload-complex-arm'],
      sth5800: ['input-picker', 'output-picker'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '단일 암 벨트+스텝 (1.0m/s, ±45µm)',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.95,
        deltaYieldPct: -0.15,
        deltaRetestPct: 0.15,
        jamRateMultiplier: 1.35,
        changeoverMinDelta: 2.0,
        placementUmDelta: 20.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -4.5,
        whyKo: '벨트 신율·백래시와 단일 암 병목으로 인덱스 +0.95s 지연 및 포켓 잼 35% 증가.',
      },
      baseline: {
        shortSpecKo: 'M6242P AC 서보+볼스크류 복합암 / STH-5800 철심 리니어모터 포털',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: 'M6242P 표준 AC 서보+볼스크류 복합암(2.5m/s, 2.5G) / STH-5800 표준 철심 리니어모터 포털 갠트리 구성.',
      },
      available: {
        shortSpecKo: '코어리스 리니어모터(5m/s, 5G)+0.1µm 스케일',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.45,
        deltaYieldPct: 0.12,
        deltaRetestPct: -0.10,
        jamRateMultiplier: 0.82,
        changeoverMinDelta: 0.0,
        placementUmDelta: -12.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 6.0,
        whyKo: 'Yaskawa SGLGW/Σ-X급 직접구동으로 백래시 0화, 정정시간 15ms→3ms 단축.',
      },
      future: {
        shortSpecKo: '6-DOF 자기부상 플래너 셔틀 (무접촉·무파티클)',
        trlLabel: 'TRL 6 (차세대 R&D)',
        deltaIndexSec: -0.85,
        deltaYieldPct: 0.25,
        deltaRetestPct: -0.18,
        jamRateMultiplier: 0.55,
        changeoverMinDelta: -3.0,
        placementUmDelta: -18.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 14.0,
        whyKo: '케이블·LM가이드 마찰을 완전 제거한 6-DOF 자기부상 이송으로 병렬 경로 최적화·파티클 제로 구현.',
        termsKo: [
          { term: '6-DOF MagLev (6자유도 자기부상)', desc: '평면 고정자 코일 위를 접촉 없이 X·Y·Z·Roll·Pitch·Yaw 6축으로 자율 주행하는 무마찰 이송 기술' },
          { term: '플래너 셔틀 (Planar Shuttle)', desc: '기계 가이드·케이블 없이 2D 평면 위에서 BIN별 경로로 독립 분기하는 소형 캐리어' },
        ],
        sourceKo: 'Beckhoff XPlanar / B&R ACOPOS 6D 공식 데이터시트 (14kg 가반하중·ISO Class 3) · IEEE Trans. Magnetics',
      },
    }),
  },
  {
    id: 'nozzle_z_pitch',
    key: 'nozzle_z_pitch',
    category: 'motor',
    categoryLabelKo: '모터',
    nameKo: '노즐 Z축 & 가변 피치 액추에이터',
    zoneKeys: Object.freeze(['loading', 'unloading']),
    linked3dModules: Object.freeze({
      m6242p: ['load-complex-arm', 'unload-complex-arm'],
      sth5800: ['input-picker', 'output-picker'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '고정 피치 + 공압 Z실린더 (충격 크랙)',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.60,
        deltaYieldPct: -0.35,
        deltaRetestPct: 0.25,
        jamRateMultiplier: 1.45,
        changeoverMinDelta: 12.0,
        placementUmDelta: 15.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -3.0,
        whyKo: '피치 변환 불가로 다회 픽업이 강제되고 공압 Z 충격이 초박형 FBGA 크랙을 유발.',
      },
      baseline: {
        shortSpecKo: '5상 스텝/소형 서보 가변피치 (45~75ms)',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: 'Oriental Motor 5상/AZ 또는 소형 서보 기반의 표준 가변 피치 픽커.',
      },
      available: {
        shortSpecKo: '개별 VCM 소프트랜딩(±0.05N)+직결 서보 피치',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.25,
        deltaYieldPct: 0.20,
        deltaRetestPct: -0.08,
        jamRateMultiplier: 0.85,
        changeoverMinDelta: -2.0,
        placementUmDelta: -5.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 3.8,
        whyKo: 'VCM 전류 비례 힘제어(F=ki·I)로 무충격 소프트랜딩 및 Z 정정 10ms 달성.',
      },
      future: {
        shortSpecKo: 'µN 폐루프 스마트 피에조/VCM 노즐 어레이',
        trlLabel: 'TRL 6 (차세대 R&D)',
        deltaIndexSec: -0.42,
        deltaYieldPct: 0.34,
        deltaRetestPct: -0.15,
        jamRateMultiplier: 0.68,
        changeoverMinDelta: -5.0,
        placementUmDelta: -9.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 8.5,
        whyKo: '마이크로뉴턴(µN) 폐루프 하중 제어와 초박형 HBM/칩렛 무손상 초고속 흡착(5ms) 실현.',
        termsKo: [
          { term: 'µN 폐루프 피에조/VCM', desc: '마이크로뉴턴(µN) 단위 초미세 하중을 실시간 제어해 초박형 칩을 충격 없이 안착(Soft Landing)하는 직동 액추에이터' },
          { term: 'HBM / 칩렛 (Chiplet)', desc: '다층 적층 초박형 고대역폭 메모리·이종 집적 다이(기존 공압 Z축 충격에 극도로 취약)' },
        ],
        sourceKo: 'IEEE/ASME Trans. Mechatronics (VCM Force-Controlled Soft Landing) · JEDEC JESD22-B112B',
      },
    }),
  },
  {
    id: 'vacuum_valve_sensor',
    key: 'vacuum_valve_sensor',
    category: 'sensor',
    categoryLabelKo: '센서',
    nameKo: '노즐별 진공압 센서 & 고속 솔레노이드 밸브',
    zoneKeys: Object.freeze(['loading', 'unloading']),
    linked3dModules: Object.freeze({
      m6242p: ['load-complex-arm', 'unload-complex-arm', 'thermal-utility-unit'],
      sth5800: ['input-picker', 'output-picker', 'thermal-utility'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '공유 압력스위치(10ms)+저속 밸브(15ms)',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.22,
        deltaYieldPct: -0.45,
        deltaRetestPct: 0.30,
        jamRateMultiplier: 1.85,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -1.8,
        whyKo: '개별 노즐 낙하·미흡착 미감지로 빈 포켓 테스트 및 트레이 충돌 잼 1.85배 폭증.',
      },
      baseline: {
        shortSpecKo: '노즐별 2.5ms 디지털 센서(ZSE10/AP-C30)',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: '노즐별 2.5ms 응답 디지털 진공압 센서 및 SY3000/VQ1000 표준 구성.',
      },
      available: {
        shortSpecKo: '1.5ms MEMS 압력+유량(ZSE20A)+VQ100 직동밸브',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.18,
        deltaYieldPct: 0.15,
        deltaRetestPct: -0.12,
        jamRateMultiplier: 0.72,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 1.6,
        whyKo: '1.5ms 초고속 감지+직동 포펫 밸브로 흡착/파기 지연 단축 및 이중흡착·노즐막힘 조기 차단.',
      },
      future: {
        shortSpecKo: '0.4ms 피에조 마이크로밸브+정전용량 칩감지',
        trlLabel: 'TRL 6 (차세대 R&D)',
        deltaIndexSec: -0.30,
        deltaYieldPct: 0.24,
        deltaRetestPct: -0.18,
        jamRateMultiplier: 0.58,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 4.2,
        whyKo: '노즐 끝단 내장 0.4ms 피에조 밸브와 비접촉 정전용량 칩 유무 감지로 진공 배관 지연을 근본 제거.',
        termsKo: [
          { term: '피에조 마이크로밸브 (0.4ms)', desc: '압전 세라믹 변형으로 공압을 0.4밀리초 만에 초고속 개폐하는 소형 내장 밸브' },
          { term: '정전용량 칩 감지 (Capacitive)', desc: '진공 배관 압력 지연 없이 노즐 끝단 정전용량 변화로 칩 흡착·낙하를 즉시 판별' },
        ],
        sourceKo: 'Festo VEMR / SMC Piezo Micro-Valve 기술자료 (0.4ms) · IEEE Sensors Journal (Capacitive Pick Detection)',
      },
    }),
  },
  {
    id: 'preciser_align',
    key: 'preciser_align',
    category: 'mechanism',
    categoryLabelKo: '기구',
    nameKo: '기계식 프리사이저 (Set Plate 정렬부)',
    zoneKeys: Object.freeze(['loading', 'test-tray']),
    linked3dModules: Object.freeze({
      m6242p: ['align-vision-unit'],
      sth5800: ['vision-autoteach'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '프리사이저 제거 (고속 비전 병행 시 최고 시너지)',
        trlLabel: '제거/최적화',
        deltaIndexSec: -0.32,
        deltaYieldPct: -0.35,
        deltaRetestPct: 0.40,
        jamRateMultiplier: 1.60,
        changeoverMinDelta: -6.0,
        placementUmDelta: 15.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -2.2,
        whyKo: '경유 생략으로 -0.32s 빨라지나, On-the-Fly 비전 없이 단독 제거 시 정렬 오차로 잼·오불량 급증.',
      },
      baseline: {
        shortSpecKo: '테이퍼 포켓 기계식 Set Plate (COK ±25µm)',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: '테이퍼 포켓으로 칩 자세를 1차 기계 정렬하는 표준 Set Plate 구조.',
      },
      available: {
        shortSpecKo: 'ESD 세라믹 저마찰 프리사이저+이오나이저',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.05,
        deltaYieldPct: 0.08,
        deltaRetestPct: -0.05,
        jamRateMultiplier: 0.90,
        changeoverMinDelta: -2.0,
        placementUmDelta: -4.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 1.4,
        whyKo: '저마찰 세라믹 코팅과 이오나이저(SH4-913885급)로 정전기 점착·스큐 잼 -10% 완화.',
      },
      future: {
        shortSpecKo: '무접촉 가상 프리사이저 (6-DOF 실시간 보정)',
        trlLabel: 'TRL 5 (차세대 R&D)',
        deltaIndexSec: -0.38,
        deltaYieldPct: 0.18,
        deltaRetestPct: -0.14,
        jamRateMultiplier: 0.78,
        changeoverMinDelta: -8.0,
        placementUmDelta: -10.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 2.5,
        whyKo: '기계식 접촉 스테이션을 완전 폐지하고 이동 궤적 상에서 X·Y·θ·Z를 무접촉 동시 정렬(COK 불필요).',
        termsKo: [
          { term: '가상 프리사이저 (Virtual Preciser)', desc: '기계식 Set Plate 포켓 경유를 없애고 로봇 이동 중 광학 정렬로 X·Y·θ·Z를 실시간 보정하는 방식' },
          { term: 'COK (Change Over Kit)', desc: '패키지 품종 변경 시 교체해야 하는 전용 기계 지그(무접촉 정렬 시 프리사이저 COK 불필요)' },
        ],
        sourceKo: 'Advantest M6245/M5241 원터치·비전 정렬 아키텍처 · SEMES STH-5800 Auto-Teaching 특허 계열',
      },
    }),
  },
  {
    id: 'vision_autoteach',
    key: 'vision_autoteach',
    category: 'sensor',
    categoryLabelKo: '센서',
    nameKo: '비전 오토티칭 & 미세피치 정렬 카메라',
    zoneKeys: Object.freeze(['loading', 'test-tray', 'contact']),
    linked3dModules: Object.freeze({
      m6242p: ['align-vision-unit'],
      sth5800: ['vision-autoteach'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '비전 제거 (수동 지그 티칭 +20분)',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.0,
        deltaYieldPct: -0.40,
        deltaRetestPct: 0.55,
        jamRateMultiplier: 1.50,
        changeoverMinDelta: 20.0,
        placementUmDelta: 16.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -3.5,
        whyKo: '핀-1 오삽입/기울기 미검출로 컨택 잼 1.5배 증가, COK 교체 시 수동 티칭 +20분 소모.',
      },
      baseline: {
        shortSpecKo: 'M6242 표준 비전 없음(기계식 Set Plate) / STH-5800 셋업용 Auto-Teaching 전용',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: '표준 M6242는 로딩 비전 없이 기계식 Set Plate·Replace Unit 정렬 전용(0.3mm 비전은 후속 M6245), STH-5800은 양산 상시 정렬이 아닌 COK 셋업용 소형 Auto-Teaching 카메라만 탑재.',
      },
      available: {
        shortSpecKo: 'M6245급 / 200fps CoaXPress 인라인 고속 칩 비전 추가 장착 (±4µm)',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.14,
        deltaYieldPct: 0.22,
        deltaRetestPct: -0.30,
        jamRateMultiplier: 0.76,
        changeoverMinDelta: -14.0,
        placementUmDelta: -10.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 4.2,
        whyKo: 'M6245급/Basler ace2 CXP-12 200fps On-the-Fly 인라인 고속 칩 비전을 추가 장착해 이동 중 전수 정렬(5ms)·셋업 -14분 달성.',
      },
      future: {
        shortSpecKo: '로더 OTF+DVS(1µs) + 언로더 BGA 접촉흔(Witness Mark) 소켓 역추적 AI + 2D DPM Zero-Mixup',
        trlLabel: 'TRL 7 (차세대 R&D)',
        deltaIndexSec: -0.22,
        deltaYieldPct: 0.36,
        deltaRetestPct: -0.45,
        jamRateMultiplier: 0.55,
        changeoverMinDelta: -20.0,
        placementUmDelta: -15.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 7.5,
        whyKo: 'DVS 이벤트 카메라(1µs)가 <100µs 노즐 슬립·이탈을 포착하고, 언로더 BGA 접촉흔(Witness Mark) 편심 AI가 512P 피에조 레벨링·선택적 UV 레이저 세정에 폐루프 역피드백하며 2D DPM으로 Zero-Mixup을 보장.',
        termsKo: [
          { term: 'OTF 비전 · DVS (1µs 이벤트 카메라)', desc: '무정차 고속 정렬(OTF) + 밝기 변화 픽셀만 1µs 단위로 포착해 흔들림 없이 슬립을 잡는 이벤트 센서(DVS)' },
          { term: 'BGA 접촉흔 AI (Witness Mark)', desc: '테스트 후 솔더볼 접촉 흔적 편심/평탄화를 역추적해 512P 소켓 마모·편심을 자동 보정하는 폐루프 AI' },
          { term: '2D DPM (Direct Part Marking)', desc: '패키지 표면 직접 각인 2D 바코드를 전수 스캔해 BIN 혼입(Mix-up)을 원천 차단' },
        ],
        sourceKo: 'IEEE ISSCC / IEEE TPAMI (Gallego et al., Event-Based Vision) · TestConX (Witness Mark) · Cohu Neon 3D Flex / Aquilae 공식 스펙',
      },
    }),
  },
  {
    id: 'pusher_press_loadcell',
    key: 'pusher_press_loadcell',
    category: 'motor',
    categoryLabelKo: '모터',
    nameKo: '512P 컨택 푸셔 프레스 & 실시간 로드셀',
    zoneKeys: Object.freeze(['contact']),
    linked3dModules: Object.freeze({
      m6242p: ['pusher-match-kit', 'test-site-contact'],
      sth5800: ['pusher-matchplate', 'test-site-chamber'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '일반 공압 푸셔(±8%) / 로드셀 제거',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.20,
        deltaYieldPct: -0.55,
        deltaRetestPct: 0.65,
        jamRateMultiplier: 1.45,
        changeoverMinDelta: 3.0,
        placementUmDelta: 5.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -3.2,
        whyKo: '편심 하중·공기압 맥동으로 512P False-Fail(+0.65%p) 급증 및 이물 끼임 시 소켓 핀 좌굴.',
      },
      baseline: {
        shortSpecKo: '공압-서보 하이브리드(±4%)+단일 로드셀',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: '512P 10~25kN 동시 압착을 수행하는 표준 트윈-컬럼 푸셔 프레스.',
      },
      available: {
        shortSpecKo: '30kN 서보프레스(±1.5%)+4점 10kHz 로드셀',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.22,
        deltaYieldPct: 0.25,
        deltaRetestPct: -0.38,
        jamRateMultiplier: 0.80,
        changeoverMinDelta: -3.0,
        placementUmDelta: -3.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 4.8,
        whyKo: '4코너 10kHz 피에조 로드셀 폐루프 균압 제어로 False-Fail(-0.38%p) 급감·스트로크 -0.22s 단축.',
      },
      future: {
        shortSpecKo: '30~60kN 서보프레스 + 16~32구역 피에조 액티브 레벨링 + FBG 광섬유',
        trlLabel: 'TRL 6 (차세대 R&D)',
        deltaIndexSec: -0.34,
        deltaYieldPct: 0.40,
        deltaRetestPct: -0.55,
        jamRateMultiplier: 0.65,
        changeoverMinDelta: -5.0,
        placementUmDelta: -6.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 9.5,
        whyKo: '30~60kN 매크로 서보프레스(512P DDR5 6~15kN ~ LPDDR5X 55kN 대응)에 16~32구역 피에조 레벨링과 FBG 광섬유 로드셀을 결합해 균압(±0.3%) 달성.',
        termsKo: [
          { term: '다구역 피에조 액티브 레벨링', desc: '대형 서보프레스 가압력 위에 16~32구역 압전 소자로 ±0.3% 미세 평탄화를 맞추는 능동 균압 기구' },
          { term: 'FBG 광섬유 로드셀', desc: '전자기 노이즈(EMI)에 면역이며 초소형 매립이 가능한 광섬유 브래그 격자 기반 실시간 하중 센서' },
          { term: 'ISC iSC 러버 소켓 (0.1~0.25mm)', desc: '스트로크가 짧아 512P~1,024P 확장 시 분할 가압·능동 균압이 필수적인 실리콘 러버 소켓' },
        ],
        sourceKo: 'ISC iSC 공식 기술자료 (10~25gf/ball, 0.1~0.25mm) · Physik Instrumente (PI) Piezo Multi-Axis · IEEE Sensors (FBG Load Cell)',
      },
    }),
  },
  {
    id: 'thermal_sensor_atc',
    key: 'thermal_sensor_atc',
    category: 'sensor',
    categoryLabelKo: '센서',
    nameKo: '온도센서(Pt100/IR) & 챔버 열제어 루프',
    zoneKeys: Object.freeze(['soak', 'contact']),
    linked3dModules: Object.freeze({
      m6242p: ['soak-chamber', 'test-site-contact', 'desoak-chamber'],
      sth5800: ['soak-chamber', 'test-site-chamber', 'desoak-chamber'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '단일 K-Type 열전대(±3°C)+정속 팬',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.0,
        deltaYieldPct: -0.60,
        deltaRetestPct: 0.50,
        jamRateMultiplier: 1.10,
        changeoverMinDelta: 10.0,
        placementUmDelta: 0.0,
        thermalCDelta: 1.50,
        bomCostDeltaPct: -2.0,
        whyKo: '챔버 온도 구배(±3°C)로 고속 메모리 타이밍 마진 이탈(False-Fail) 및 열안정화 대기 +10분.',
      },
      baseline: {
        shortSpecKo: 'Pt100 Class A + 강제대류 (±1.2~1.5°C)',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: 'IEC 60751 Class A Pt100 기반 표준 대류 항온 챔버 제어.',
      },
      available: {
        shortSpecKo: 'Pt100 Class AA + IR + EC블로워/국소 ATC (±0.7°C)',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.05,
        deltaYieldPct: 0.22,
        deltaRetestPct: -0.28,
        jamRateMultiplier: 0.95,
        changeoverMinDelta: -8.0,
        placementUmDelta: 0.0,
        thermalCDelta: -0.75,
        bomCostDeltaPct: 4.5,
        whyKo: 'Class AA RTD(±0.10°C)+10ms IR 파이로미터로 DUT 실온도 보상 및 25°C/min 급속 램프 구현.',
      },
      future: {
        shortSpecKo: '액체 칠러(베이스) + 펠티어 TEC 정밀트림 / Per-DUT 2상 마이크로채널 직결 ATC (±0.25~0.3°C)',
        trlLabel: 'TRL 6 (차세대 R&D)',
        deltaIndexSec: -0.15,
        deltaYieldPct: 0.42,
        deltaRetestPct: -0.52,
        jamRateMultiplier: 0.88,
        changeoverMinDelta: -14.0,
        placementUmDelta: 0.0,
        thermalCDelta: -1.15,
        bomCostDeltaPct: 12.0,
        whyKo: '상단 액체 칠러(-30/+100°C 베이스) + 하단 칩 직결 TEC(±10~20°C 밀리초 트림) 2층 분업 및 2상 상변화 마이크로채널로 DDR5 0.5~3W · HBM 10~25W 발열을 ±0.25~0.3°C 초정밀 제어.',
        termsKo: [
          { term: '직결 ATC (액랭 베이스 + TEC 정밀트림)', desc: '대류 챔버 대신 상단 액체 칠러가 큰 온도대·발열을 맡고 하단 칩 직결 펠티어 TEC가 ±0.3°C 미세 오차만 밀리초 보정' },
          { term: '2상 마이크로채널 (2-Phase)', desc: '미세 유로 내 냉매의 액체→기체 상변화 잠열로 초고발열 HBM·차세대 메모리를 냉각하는 기술' },
          { term: 'EMC vs Bare-Die 열전달 구분', desc: '카본블랙 몰드칩(EMC)은 근적외선 비투과로 전도형 ATC 필수, 808–980nm 레이저는 Bare-Die HBM 전용' },
        ],
        sourceKo: 'IEEE T-CPMT / ASME ITherm (Multi-Stage TEC COP & 2-Phase Microchannel) · Cohu Eclipse T-Core X · Hon. Precision ATC5.3 · SEMES KR102568868B1',
      },
    }),
  },
  {
    id: 'dewpoint_n2_purge',
    key: 'dewpoint_n2_purge',
    category: 'sensor',
    categoryLabelKo: '센서',
    nameKo: '극저온 노점계(Dew-Point) & N2 결로 제어',
    zoneKeys: Object.freeze(['soak', 'contact']),
    linked3dModules: Object.freeze({
      m6242p: ['thermal-utility-unit', 'desoak-chamber'],
      sth5800: ['thermal-utility', 'desoak-chamber'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '노점계 제거 (고정 CDA, -25°C Td 한계)',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.0,
        deltaYieldPct: -0.50,
        deltaRetestPct: 0.45,
        jamRateMultiplier: 1.30,
        changeoverMinDelta: 8.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.20,
        bomCostDeltaPct: -1.2,
        whyKo: '저온 테스트 시 소켓 성에(Frost) 결로로 핀 쇼트·누설전류 오불량 및 강제 디프로스트 빈발.',
      },
      baseline: {
        shortSpecKo: 'Vaisala DMT143(-70°C Td)+표준 N2 퍼지',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: 'Vaisala DMT143 노점계 기반 표준 극저온 결로 방지 시스템.',
      },
      available: {
        shortSpecKo: 'Vaisala DMT152(-80°C Td)+PID N2 커튼',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.12,
        deltaRetestPct: -0.18,
        jamRateMultiplier: 0.88,
        changeoverMinDelta: -3.0,
        placementUmDelta: 0.0,
        thermalCDelta: -0.10,
        bomCostDeltaPct: 1.1,
        whyKo: '-80°C 초저노점 폐루프 제어로 -60°C 극저온 성에 잼 차단 및 N2 가스 20% 절감.',
      },
      future: {
        shortSpecKo: 'TDLAS 레이저 수분센서(-100°C Td)+마이크로 에어락',
        trlLabel: 'TRL 6 (차세대 R&D)',
        deltaIndexSec: -0.04,
        deltaYieldPct: 0.20,
        deltaRetestPct: -0.26,
        jamRateMultiplier: 0.80,
        changeoverMinDelta: -5.0,
        placementUmDelta: 0.0,
        thermalCDelta: -0.15,
        bomCostDeltaPct: 3.2,
        whyKo: '광학 TDLAS 분광기로 밀리초 단위 수분 침투를 감지·차단하고 N2 소비량을 50% 절감.',
        termsKo: [
          { term: 'TDLAS 레이저 수분센서', desc: '파장 가변 다이오드 레이저 흡수 분광법으로 -100°C Td 극저노점 수분 침투를 밀리초 단위로 감지' },
          { term: '마이크로 에어락 (Dry Curtain)', desc: '국소 건조공기/N2 커튼으로 극저온 결로·성에를 차단하며 퍼지 가스 소비를 50% 절감' },
        ],
        sourceKo: 'Vaisala / Michell TDLAS 초저노점 기술백서 (-100°C Td) · IEEE Photonics (Optical Trace Moisture Sensing)',
      },
    }),
  },
  {
    id: 'tray_optical_laser',
    key: 'tray_optical_laser',
    category: 'sensor',
    categoryLabelKo: '센서',
    nameKo: '트레이 광파이버 & 3D 레이저 프로파일러',
    zoneKeys: Object.freeze(['loader', 'test-tray']),
    linked3dModules: Object.freeze({
      m6242p: ['loader-stocker', 'test-tray-shuttle', 'unloader-bin-stocker'],
      sth5800: ['input-loader', 'test-tray-loop', 'output-unloader'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '기본 리밋 스위치만 유지 (광센서 제거)',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.10,
        deltaYieldPct: -0.30,
        deltaRetestPct: 0.20,
        jamRateMultiplier: 1.90,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -1.6,
        whyKo: '돌출 칩·2중 적재 트레이 미검출로 챔버 내부 치명적 크래시 잼이 1.9배 급증.',
      },
      baseline: {
        shortSpecKo: '표준 파이버(250µs)+투과형 돌출 감지',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: 'Omron E3X/Keyence FS 표준 광파이버 기반 트레이·칩 유무 감지.',
      },
      available: {
        shortSpecKo: '23µs 파이버(FS-N40)+3D 레이저(LJ-X8000)',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: -0.04,
        deltaYieldPct: 0.10,
        deltaRetestPct: -0.08,
        jamRateMultiplier: 0.68,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 2.8,
        whyKo: '3,200점 3D 레이저 프로파일러로 512개 전 포켓 칩 들뜸·기울기를 ±15µm로 사전 차단(-32% 잼).',
      },
      future: {
        shortSpecKo: '다방향 디지털 프린지(DFP 1µm Z) + 64kHz 블루레이저 + WLI 샘플링',
        trlLabel: 'TRL 6 (차세대 R&D)',
        deltaIndexSec: -0.08,
        deltaYieldPct: 0.22,
        deltaRetestPct: -0.16,
        jamRateMultiplier: 0.52,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 6.2,
        whyKo: '45k~50k+ UPH 고속 라인에서 다방향 DFP(1µm Z)·64kHz 블루레이저로 >80µm 워페이지·BGA 코플래너리티를 100% 인라인 차단하고, 백색광 간섭계(WLI)는 1~5% 통계 샘플링 정밀 검증에 특화.',
        termsKo: [
          { term: 'DFP (디지털 프린지 투영)', desc: '구조광 줄무늬 패턴을 투사해 TFE 32×16 트레이·패키지 휨(Warpage, ±1~2µm Z)을 전수 3D 고속 측정' },
          { term: 'WLI (백색광 간섭계 샘플링)', desc: '나노미터급 정밀 3D 간섭 측정 장비 — 100% 인라인 대신 1~5% 통계 샘플링으로 정확도·속도 양립' },
        ],
        sourceKo: 'Optics & Lasers in Engineering (High-Speed DFP Warpage) · Cohu 3D Flex (45k+ UPH) · Keyence LJ-X8000 · TFE KR101794775B1',
      },
    }),
  },
  {
    id: 'traceability_rfid_2d',
    key: 'traceability_rfid_2d',
    category: 'sensor',
    categoryLabelKo: '센서',
    nameKo: '이력추적(2D/RFID) & 제로드리프트 오토도킹',
    zoneKeys: Object.freeze(['loader', 'contact', 'unloading']),
    linked3dModules: Object.freeze({
      m6242p: ['loader-stocker', 'tester-docking', 'control-hmi-safety'],
      sth5800: ['input-loader', 'vertical-docking', 'control-hmi'],
    }),
    states: Object.freeze({
      removed: {
        shortSpecKo: '바코드/RFID 제거 (수기 Lot 입력)',
        trlLabel: '원가절감형',
        deltaIndexSec: 0.0,
        deltaYieldPct: -0.20,
        deltaRetestPct: 0.10,
        jamRateMultiplier: 1.15,
        changeoverMinDelta: 7.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: -1.0,
        whyKo: 'Lot 혼입 출하사고 리스크 및 노후 인서트 미교체로 점진적 잼률 상승.',
      },
      baseline: {
        shortSpecKo: '기본 2D 바코드 리더 (로더/언로더)',
        trlLabel: 'TRL 9 (현용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.0,
        deltaRetestPct: 0.0,
        jamRateMultiplier: 1.0,
        changeoverMinDelta: 0.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 0.0,
        whyKo: '표준 고객 트레이 Lot ID 자동 인식 및 수동/반자동 도킹 구성.',
      },
      available: {
        shortSpecKo: 'AI DPM 리더(DataMan 280)+내열 FRAM RFID(V680S)',
        trlLabel: 'TRL 9 (즉시 적용)',
        deltaIndexSec: 0.0,
        deltaYieldPct: 0.08,
        deltaRetestPct: -0.06,
        jamRateMultiplier: 0.88,
        changeoverMinDelta: -5.0,
        placementUmDelta: 0.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 1.5,
        whyKo: '테스트 트레이 열사이클 자동 추적으로 불량 인서트 사전 격리(-12% 잼) 및 레시피 자동 전환(-5분).',
      },
      future: {
        shortSpecKo: '레이저 간섭계 제로드리프트 오토도킹+디지털트윈',
        trlLabel: 'TRL 5 (차세대 R&D)',
        deltaIndexSec: -0.06,
        deltaYieldPct: 0.18,
        deltaRetestPct: -0.14,
        jamRateMultiplier: 0.78,
        changeoverMinDelta: -12.0,
        placementUmDelta: -4.0,
        thermalCDelta: 0.0,
        bomCostDeltaPct: 5.8,
        whyKo: '초음파/레이저 간섭계 기반 제로드리프트 원터치 오토도킹과 칩-소켓-열이력 실시간 디지털트윈 통합.',
        termsKo: [
          { term: '제로드리프트 오토도킹', desc: '온도 변화로 인한 핸들러–테스터 도킹 위치 편차(Drift)를 레이저 간섭계로 실시간 보정하는 자동 도킹' },
          { term: '디지털 트윈 이력추적', desc: '칩 2D DPM + TFE 32×16 트레이 FRAM RFID + 소켓 접촉·열이력을 실시간 연동해 불량 사이트를 사전 격리' },
        ],
        sourceKo: 'Advantest M5241 (2025.12 공식: 원터치 COK·오토 원점·HM360 예지보전) · Omron V680S FRAM RFID · SEMI E79/E142',
      },
    }),
  },
]);

export const MECHATRONICS_PRESETS = Object.freeze([
  {
    id: 'baseline',
    labelKo: '현재 기준',
    fullLabelKo: '현재 표준 사양 (Baseline)',
    badgeKo: 'Baseline',
    states: Object.freeze({
      gantry_drive: 'baseline',
      nozzle_z_pitch: 'baseline',
      vacuum_valve_sensor: 'baseline',
      preciser_align: 'baseline',
      vision_autoteach: 'baseline',
      pusher_press_loadcell: 'baseline',
      thermal_sensor_atc: 'baseline',
      dewpoint_n2_purge: 'baseline',
      tray_optical_laser: 'baseline',
      traceability_rfid_2d: 'baseline',
    }),
  },
  {
    id: 'cost_down',
    labelKo: '제거 리스크',
    fullLabelKo: '원가절감 제거형 (위험 비교)',
    badgeKo: '위험 비교',
    states: Object.freeze({
      gantry_drive: 'baseline',
      nozzle_z_pitch: 'baseline',
      vacuum_valve_sensor: 'removed',
      preciser_align: 'baseline',
      vision_autoteach: 'removed',
      pusher_press_loadcell: 'removed',
      thermal_sensor_atc: 'baseline',
      dewpoint_n2_purge: 'removed',
      tray_optical_laser: 'removed',
      traceability_rfid_2d: 'baseline',
    }),
  },
  {
    id: 'high_roi',
    labelKo: '고효율 ROI',
    fullLabelKo: '고효율 실전형 (추천 ROI)',
    badgeKo: '추천 ROI',
    states: Object.freeze({
      gantry_drive: 'available',
      nozzle_z_pitch: 'baseline',
      vacuum_valve_sensor: 'available',
      preciser_align: 'removed',
      vision_autoteach: 'available',
      pusher_press_loadcell: 'available',
      thermal_sensor_atc: 'baseline',
      dewpoint_n2_purge: 'baseline',
      tray_optical_laser: 'baseline',
      traceability_rfid_2d: 'baseline',
    }),
  },
  {
    id: 'available_full',
    labelKo: '현존 풀스펙',
    fullLabelKo: '현존 풀스펙 (TRL 9 즉시 적용)',
    badgeKo: 'TRL 9',
    states: Object.freeze({
      gantry_drive: 'available',
      nozzle_z_pitch: 'available',
      vacuum_valve_sensor: 'available',
      preciser_align: 'removed',
      vision_autoteach: 'available',
      pusher_press_loadcell: 'available',
      thermal_sensor_atc: 'available',
      dewpoint_n2_purge: 'available',
      tray_optical_laser: 'available',
      traceability_rfid_2d: 'available',
    }),
  },
  {
    id: 'future_vision',
    labelKo: '미래 혁신',
    fullLabelKo: '미래 혁신형 (차세대 2028+ R&D)',
    badgeKo: '차세대 R&D',
    states: Object.freeze({
      gantry_drive: 'future',
      nozzle_z_pitch: 'future',
      vacuum_valve_sensor: 'future',
      preciser_align: 'future',
      vision_autoteach: 'future',
      pusher_press_loadcell: 'future',
      thermal_sensor_atc: 'future',
      dewpoint_n2_purge: 'future',
      tray_optical_laser: 'future',
      traceability_rfid_2d: 'future',
    }),
  },
]);

export function getDefaultMechatronicsMap() {
  const map = {};
  for (const mod of MECHATRONICS_MODULES) {
    map[mod.key] = 'baseline';
  }
  return map;
}

export function normalizeMechatronicsMap(rawMap) {
  const map = getDefaultMechatronicsMap();
  if (!rawMap || typeof rawMap !== 'object') return map;
  for (const mod of MECHATRONICS_MODULES) {
    const t = rawMap[mod.key];
    if (MECHATRONICS_TIER_ORDER.includes(t)) {
      map[mod.key] = t;
    }
  }
  return map;
}

const ASYNC_PNP_MODULE_KEYS = new Set([
  'gantry_drive',
  'nozzle_z_pitch',
  'vacuum_valve_sensor',
  'preciser_align',
  'vision_autoteach',
]);

const MAX_FALSE_FAIL_YIELD_RECOVERY_PCT = 0.85;
const MIN_PHYSICAL_JAM_RATE = 1 / 55000;

function evaluateSinglePass(machine, selectedStates, testTimeSec, parallelism, temperature) {
  let syncDeltaIndex = 0;
  let asyncDeltaIndex = 0;
  let deltaYield = 0;
  let deltaRetest = 0;
  let jamMult = 1.0;
  let deltaCo = 0;
  let deltaPlacementUm = 0;
  let deltaThermalC = 0;
  let bomCostDeltaPct = 0;
  let changedCount = 0;

  const otfVisionSynergy =
    selectedStates.preciser_align === 'removed' &&
    (selectedStates.vision_autoteach === 'available' ||
      selectedStates.vision_autoteach === 'future');

  const cryoCondensationPenalty =
    selectedStates.dewpoint_n2_purge === 'removed' && temperature < 0;

  const perModuleImpacts = [];

  for (const mod of MECHATRONICS_MODULES) {
    const tier = MECHATRONICS_TIER_ORDER.includes(selectedStates[mod.key])
      ? selectedStates[mod.key]
      : 'baseline';
    if (tier !== 'baseline') changedCount += 1;

    const raw = mod.states[tier];
    let eff = raw;
    let synergyActive = false;

    if (mod.key === 'preciser_align' && otfVisionSynergy) {
      synergyActive = true;
      eff = {
        ...raw,
        deltaIndexSec: -0.32,
        deltaYieldPct: 0.0,
        deltaRetestPct: -0.05,
        jamRateMultiplier: 0.90,
        changeoverMinDelta: -6.0,
        placementUmDelta: -2.0,
        whyKo:
          '고속 On-the-Fly 비전이 기계식 프리사이저를 완전 대체하여 경유 시간(-0.32s)·마찰 잼(-10%)·COK 교체(-6분)·BOM(-2.2%)을 동시 절감합니다.',
      };
    } else if (mod.key === 'dewpoint_n2_purge' && cryoCondensationPenalty) {
      eff = {
        ...raw,
        deltaYieldPct: raw.deltaYieldPct - 0.35,
        deltaRetestPct: raw.deltaRetestPct + 0.35,
        jamRateMultiplier: Number((raw.jamRateMultiplier * 1.25).toFixed(2)),
        whyKo: `현재 영하(${Math.round(temperature)}°C) 조건에서 노점계 제거로 소켓 성에(Frost) 결로·누설 오불량이 가중됩니다.`,
      };
    }

    if (ASYNC_PNP_MODULE_KEYS.has(mod.key)) {
      asyncDeltaIndex += eff.deltaIndexSec;
    } else {
      syncDeltaIndex += eff.deltaIndexSec;
    }

    deltaYield += eff.deltaYieldPct;
    deltaRetest += eff.deltaRetestPct;
    jamMult *= eff.jamRateMultiplier;
    deltaCo += eff.changeoverMinDelta;
    deltaPlacementUm += eff.placementUmDelta;
    deltaThermalC += eff.thermalCDelta;
    bomCostDeltaPct += eff.bomCostDeltaPct;

    perModuleImpacts.push({
      key: mod.key,
      id: mod.id,
      nameKo: mod.nameKo,
      category: mod.category,
      categoryLabelKo: mod.categoryLabelKo,
      zoneKeys: mod.zoneKeys,
      tier,
      baselineSpecKo: mod.states.baseline.shortSpecKo,
      activeSpecKo: eff.shortSpecKo,
      trlLabel: eff.trlLabel,
      whyKo: eff.whyKo,
      deltaIndexSec: eff.deltaIndexSec,
      deltaYieldPct: eff.deltaYieldPct,
      deltaRetestPct: eff.deltaRetestPct,
      jamRateMultiplier: eff.jamRateMultiplier,
      jamRatePct: Math.round((eff.jamRateMultiplier - 1) * 100),
      changeoverMinDelta: eff.changeoverMinDelta,
      placementUmDelta: eff.placementUmDelta,
      thermalCDelta: eff.thermalCDelta,
      bomCostDeltaPct: eff.bomCostDeltaPct,
      synergyActive,
    });
  }

  // Max-plus queueing blend: synchronous test-site index impacts tact 1:1,
  // while asynchronous pipelined P&P deltas partially couple to site index AND scale P&P ceiling.
  const blendedAsyncDelta = asyncDeltaIndex >= 0 ? asyncDeltaIndex * 0.72 : asyncDeltaIndex * 0.62;
  const indexTimeSec = Math.max(
    machine.minIndexTimeSec,
    machine.baseIndexTimeSec + syncDeltaIndex + blendedAsyncDelta
  );
  const tactTimeSec = testTimeSec + indexTimeSec;
  const siteUph = (3600 * parallelism) / Math.max(0.5, tactTimeSec);

  const baseCeilingUph = machine.id === 'sth5800' ? 29000 : 42200;
  const pnpSpeedRatio = Math.max(
    0.45,
    Math.min(2.35, machine.baseIndexTimeSec / Math.max(machine.minIndexTimeSec, machine.baseIndexTimeSec + asyncDeltaIndex * 0.85))
  );
  const paraScale = parallelism > 512 ? parallelism / 512 : 1.0;
  const maxCeilingCap = parallelism >= 1024 ? 110000 : 95000;
  const handlerCeilingUph = Math.min(maxCeilingCap, baseCeilingUph * paraScale * pnpSpeedRatio);
  const idealUph = Math.min(siteUph, handlerCeilingUph);

  // Realistic physical jam floor (<= 1 / 55,000) so compounded multipliers stay grounded
  const jamRate = Math.max(MIN_PHYSICAL_JAM_RATE, machine.baseJamRate * jamMult);
  const effectiveJamMult = jamRate / machine.baseJamRate;
  const assistsPerHr = idealUph * jamRate;
  const mtbaMin = assistsPerHr > 0 ? 60 / assistsPerHr : 9999;
  const availJam = mtbaMin / (mtbaMin + machine.mttrAssistMin);

  const changeoverMin = Math.max(3, machine.baseChangeoverMin + deltaCo);
  const availCo = 1 - (machine.lotsPerDay * changeoverMin) / 1440;

  const retestPct = Math.max(0.10, machine.baseRetestPct + deltaRetest);
  // Handler cannot create silicon yield above true die yield: cap net False-Fail overkill recovery at +0.85%p
  const cappedDeltaYield =
    deltaYield > 0 ? Math.min(MAX_FALSE_FAIL_YIELD_RECOVERY_PCT, deltaYield) : deltaYield;
  const yieldPct = Math.min(99.50, Math.max(85.0, machine.baseYieldPct + cappedDeltaYield));

  const grossUpeh = idealUph * availJam * availCo;
  const effectiveUpeh = grossUpeh * (1 / (1 + retestPct / 100)) * (yieldPct / 100);

  return {
    metrics: {
      indexTimeSec: Number(indexTimeSec.toFixed(2)),
      tactTimeSec: Number(tactTimeSec.toFixed(2)),
      testTimeSec: Number(testTimeSec.toFixed(1)),
      parallelism,
      idealUph: Math.round(idealUph),
      handlerCeilingUph: Math.round(handlerCeilingUph),
      grossUpeh: Math.round(grossUpeh),
      effectiveUpeh: Math.round(effectiveUpeh),
      jamRate,
      jamRateInverse: Math.round(1 / Math.max(MIN_PHYSICAL_JAM_RATE, jamRate)),
      jamMultiplier: Number(effectiveJamMult.toFixed(3)),
      mtbaMin: Number(mtbaMin.toFixed(1)),
      availabilityPct: Number((availJam * availCo * 100).toFixed(1)),
      changeoverMin: Number(changeoverMin.toFixed(1)),
      retestPct: Number(retestPct.toFixed(2)),
      yieldPct: Number(yieldPct.toFixed(2)),
      placementUm: Number(Math.max(2.5, machine.basePlacementUm + deltaPlacementUm).toFixed(1)),
      thermalC: Number(Math.max(0.25, machine.baseThermalC + deltaThermalC).toFixed(2)),
      bomCostDeltaPct: Number(bomCostDeltaPct.toFixed(1)),
      otfVisionSynergy,
      changedCount,
    },
    perModuleImpacts,
  };
}

/**
 * Evaluates Before (Baseline) vs After (Current tierMap) across UPH, UPEH, Yield,
 * Retest, Jam Rate, MTBA, Placement, Thermal accuracy, BOM Δ%, and Synergy/Risk alerts.
 *
 * @param {'m6242p'|'sth5800'} machineId
 * @param {Record<string, 'removed'|'baseline'|'available'|'future'>} [tierMap]
 * @param {{ testTimeSec?: number, parallelism?: number, temperature?: number }} [options]
 */
export function evaluateMechatronicsConfig(machineId, tierMap = {}, options = {}) {
  const mId = machineId === 'sth5800' ? 'sth5800' : 'm6242p';
  const machine = MECHATRONICS_MACHINE_BASELINES[mId];
  const testTimeSec = Number.isFinite(Number(options.testTimeSec))
    ? Math.max(1, Number(options.testTimeSec))
    : machine.defaultTestTimeSec;
  const parallelism = Number.isFinite(Number(options.parallelism))
    ? Number(options.parallelism)
    : machine.parallelism;
  const temperature = Number.isFinite(Number(options.temperature))
    ? Number(options.temperature)
    : 85;

  const baseStates = getDefaultMechatronicsMap();
  const curStates = normalizeMechatronicsMap(tierMap);

  const basePass = evaluateSinglePass(machine, baseStates, testTimeSec, parallelism, temperature);
  const curPass = evaluateSinglePass(machine, curStates, testTimeSec, parallelism, temperature);

  const b = basePass.metrics;
  const c = curPass.metrics;

  const delta = {
    effectiveUpeh: c.effectiveUpeh - b.effectiveUpeh,
    effectiveUpehPct: b.effectiveUpeh > 0 ? Number((((c.effectiveUpeh - b.effectiveUpeh) / b.effectiveUpeh) * 100).toFixed(1)) : 0,
    idealUph: c.idealUph - b.idealUph,
    idealUphPct: b.idealUph > 0 ? Number((((c.idealUph - b.idealUph) / b.idealUph) * 100).toFixed(1)) : 0,
    indexTimeSec: Number((c.indexTimeSec - b.indexTimeSec).toFixed(2)),
    tactTimeSec: Number((c.tactTimeSec - b.tactTimeSec).toFixed(2)),
    yieldPct: Number((c.yieldPct - b.yieldPct).toFixed(2)),
    retestPct: Number((c.retestPct - b.retestPct).toFixed(2)),
    jamRatePct: Math.round((c.jamMultiplier - 1) * 100),
    mtbaMin: Number((c.mtbaMin - b.mtbaMin).toFixed(1)),
    availabilityPct: Number((c.availabilityPct - b.availabilityPct).toFixed(1)),
    changeoverMin: Number((c.changeoverMin - b.changeoverMin).toFixed(1)),
    placementUm: Number((c.placementUm - b.placementUm).toFixed(1)),
    thermalC: Number((c.thermalC - b.thermalC).toFixed(2)),
    bomCostDeltaPct: c.bomCostDeltaPct,
  };

  // Build actionable engineering synergy & risk alerts
  const warnings = [];
  if (c.otfVisionSynergy) {
    warnings.push({
      severity: 'synergy',
      code: 'preciser-otf-synergy',
      titleKo: '프리사이저 제거 + 고속 On-the-Fly 비전 시너지 발동',
      detailKo: '기계식 Set Plate 경유를 완전 생략하여 인덱스 -0.32s · 잼 -10% · COK -6분 · BOM -2.2%가 동시 절감됩니다.',
    });
  } else if (curStates.preciser_align === 'removed') {
    warnings.push({
      severity: 'danger',
      code: 'preciser-removed-no-vision',
      titleKo: '프리사이저 단독 제거 위험 (고속 비전 미탑재)',
      detailKo: 'On-the-Fly 비전 없이 프리사이저만 제거하면 정렬 오차로 잼 1.6배 · 재검 +0.40%p가 급증합니다. 비전을 현존 고급 이상으로 업그레이드하세요.',
    });
  }

  if (curStates.dewpoint_n2_purge === 'removed') {
    if (temperature < 0) {
      warnings.push({
        severity: 'danger',
        code: 'dewpoint-removed-cryo',
        titleKo: `영하(${Math.round(temperature)}°C) 운전 중 노점계 제거 치명 위험`,
        detailKo: '소켓 성에(Frost)·결로 쇼트로 누설전류 오불량과 강제 디프로스트 정지가 폭증합니다.',
      });
    } else {
      warnings.push({
        severity: 'warning',
        code: 'dewpoint-removed',
        titleKo: '노점계 제거 — 저온(-40°C/-55°C) 전환 시 결로 리스크',
        detailKo: '고정 CDA(-25°C Td 한계)로 인해 저온 테스트 시 소켓 결로 및 오불량이 발생합니다.',
      });
    }
  }

  if (curStates.vacuum_valve_sensor === 'removed') {
    warnings.push({
      severity: 'danger',
      code: 'vacuum-removed',
      titleKo: '노즐별 진공압 센서 제거 — 잼 1.85배 폭증',
      detailKo: '개별 노즐 낙하·미흡착 감지가 불가능해 빈 포켓 테스트와 트레이 충돌 사고가 급증합니다.',
    });
  }

  if (curStates.tray_optical_laser === 'removed') {
    warnings.push({
      severity: 'danger',
      code: 'optical-removed',
      titleKo: '트레이 광파이버·돌출 감지 제거 — 잼 1.90배 폭증',
      detailKo: '돌출 칩·이중 적재 트레이 미검출로 챔버 내부 치명적 크래시 잼 위험이 커집니다.',
    });
  }

  if (parallelism >= 1024 && (curStates.pusher_press_loadcell === 'baseline' || curStates.pusher_press_loadcell === 'removed')) {
    warnings.push({
      severity: 'danger',
      code: 'para-1024p-rigid-pusher-limit',
      titleKo: '1024P 동시 압착 하중(50~110 kN · 5~11톤) — 기존 강체 푸셔 휨 한계',
      detailKo: '1024P 초고병렬 동시 압착 시 기존 단일 강체 푸셔는 프레임 휨과 접촉 불균일이 발생합니다. 모듈형 분할 가압(256P×4 / 512P×2) + 다구역 피에조 액티브 레벨링(현존 고급 이상) 업그레이드가 필수입니다.',
    });
  }

  if (curStates.pusher_press_loadcell === 'removed') {
    warnings.push({
      severity: 'warning',
      code: 'loadcell-removed',
      titleKo: '컨택 로드셀 제거 — 512P 편심 하중 · False-Fail 급증',
      detailKo: '공압 맥동과 이물 끼임 감지가 사라져 오불량(+0.65%p) 및 소켓 핀 좌굴 리스크가 커집니다.',
    });
  }

  if (curStates.vision_autoteach === 'removed') {
    warnings.push({
      severity: 'warning',
      code: 'vision-removed',
      titleKo: '비전 오토티칭 제거 — 수동 티칭 +20분 · 잼 1.5배',
      detailKo: '품종 교체(Changeover) 가동률 저하와 Pin-1 오삽입 미검출 리스크가 발생합니다.',
    });
  }

  return {
    machineId: mId,
    machineName: machine.name,
    baseline: b,
    current: c,
    delta,
    perModuleImpacts: curPass.perModuleImpacts,
    warnings,
  };
}
