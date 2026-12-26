import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createInnovationScene } from './innovationScene.js';

/**
 * InnovationConceptModal — Next-Gen Semiconductor Handler Concept Studio ("Project HYPER-H1")
 *
 * Exact Export Contract (consumed by UIManager.js):
 *   export class InnovationConceptModal {
 *     constructor({ simState } = {})
 *     open(pillarKey = 'overview') // 'overview' | 'thermal' | 'contact' | 'loadunload' | 'architecture' | 'roadmap'
 *     close()
 *     isOpen()
 *     dispose()
 *   }
 */

const TABS = [
  {
    key: 'overview',
    shortKo: '4. 통합 아키텍처 (HYPER-H1)',
    icon: '🌌',
    accent: '#a855f7',
  },
  {
    key: 'thermal',
    shortKo: '1. 무챔버 열제어 (TEC · ATC · 레이저)',
    icon: '🔥',
    accent: '#fb923c',
  },
  {
    key: 'contact',
    shortKo: '2. 컨택 난제 해결 (능동 푸셔 · 자가세정)',
    icon: '⚡',
    accent: '#22d3ee',
  },
  {
    key: 'loadunload',
    shortKo: '3. 로딩·언로딩 100k+ UPH (MagLev · 전사)',
    icon: '🚀',
    accent: '#22c55e',
  },
  {
    key: 'roadmap',
    shortKo: '5. 현행 vs 혁신 종합 비교 & 로드맵',
    icon: '📊',
    accent: '#38bdf8',
  },
];

const TEMP_PRESETS = [
  { temp: -40, label: '-40°C', badge: 'Cryo' },
  { temp: 25, label: '25°C', badge: 'RT' },
  { temp: 85, label: '85°C', badge: 'Hot' },
  { temp: 150, label: '150°C', badge: 'Ultra' },
];

const HORIZON_META = {
  short: { label: '단기 도입 가능 (TRL 8–9)', cls: 'is-short' },
  mid: { label: '중기 R&D (TRL 6–7 · 2027~2029)', cls: 'is-mid' },
  moonshot: { label: '파괴적 문샷 (TRL 3–5 · 2030+)', cls: 'is-moonshot' },
};

const PILLAR_CONTENT = {
  overview: {
    kicker: 'PILLAR 04 · INTEGRATED NEXT-GEN ARCHITECTURE',
    title: 'Project HYPER-H1 — 무챔버 · MagLev 군집 · 듀얼존 연속 스왑 통합 셀',
    painPoint:
      '기존 대형 소크/디소크 챔버 + 단일 테스트 트레이 루프 + 직렬 P&P 갠트리 구조는 풋프린트(7.4m²), 3.7~5.6s 인덱스 손실, 체인지킷 교체 정지의 물리적 한계에 봉착.',
    breakthrough:
      '챔버와 테스트 트레이를 완전 제거(Zero-Chamber · Zero-Tray)하고, 평면 MagLev 군집 이송 + 듀얼존 0.4s 연속 교대 테스트 + AI 무인 Lights-Out 셀로 패러다임 전환.',
    kpis: [
      { label: 'Index Time', value: '0.4s', delta: '-89% vs 3.7s', tone: 'good' },
      { label: '설비 풋프린트', value: '-48%', delta: '3.8m² 콤팩트 셀', tone: 'good' },
      { label: '목표 최대 UPH', value: '100k+', delta: 'Dual-Zone 1024P', tone: 'violet' },
      { label: '체인지킷 교체', value: '< 3분', delta: 'SW 파라미터 전환', tone: 'cyan' },
    ],
    cards: [
      {
        horizon: 'short',
        title: 'Dual-Zone Ping-Pong 연속 스왑 아키텍처',
        principle:
          'Zone A가 512P 전기 테스트를 수행하는 동안 Zone B가 0.4s 내에 차기 MagLev 매트릭스 교체와 0.3s 레이저 소켓 세정을 병렬 완료하여 ATE 테스터 가동률을 98%+로 극대화.',
        effects: ['Index Time < 0.5s', '테스터 가동률 98%+', 'UPEH +65~140%'],
        challenge: '듀얼 존 ATE Load Board 스위칭/도킹 인터페이스 동기화 및 열간섭 차폐 설계',
      },
      {
        horizon: 'mid',
        title: 'Zero-Chamber · Zero-Test-Tray 평면 MagLev 통합 셀',
        principle:
          '거대한 소크·디소크 챔버와 12장 순환 테스트 트레이를 없애고, 평면 전자기 고정자 데크 위에서 6-DOF 미니 팔레트가 직결 ATC 헤드 아래로 직접 집결·분산.',
        effects: ['풋프린트 -48%', '소크 대기 0초', '체인지킷 비용 -70%'],
        challenge: '고발열 512P 테스트 영역과 평면 MagLev 코일 데크 간 정밀 단열 및 EMI 차폐',
      },
      {
        horizon: 'moonshot',
        title: 'AI Zero-Escape Lights-Out 자율 무인 테스트 셀',
        principle:
          '실시간 핀 접촉저항 AI, 열화상 디지털 트윈, OHT 자동 공급/회수를 통합하여 잼(Jam) 자가 복구·예지 세정·수율 드리프트 자동 보정을 24/7 무인 수행.',
        effects: ['오퍼레이터 개입 0', 'False-Fail -85%', '설비 종합효율(OEE) 96%'],
        challenge: '다중 설비 MES/ATE 폐루프 자율 제어 보안 인증 및 이종 패키지 학습 데이터 표준화',
      },
    ],
  },

  thermal: {
    kicker: 'PILLAR 01 · ZERO-CHAMBER ULTRA-FAST THERMAL CONTROL',
    title: '무챔버 초고속 열제어 — Multi-Stage TEC · 2상 마이크로채널 ATC · NIR 레이저',
    painPoint:
      '강제 대류 에어 챔버는 120~300초 소크 대기, 25~45분 온도 전환 로스, 저온 결로·LN2 소비 폭증 및 HBM/DDR5 개별 칩 자가발열(Self-Heating) 실시간 보상이 불가능.',
    breakthrough:
      '공기 챔버를 제거하고 각 DUT 상단에 다단 펠티어(TEC) + 2상 마이크로채널 직결 ATC + NIR 레이저를 밀착시켜 0초 소크 · ±0.2°C 정밀 제어 구현.',
    kpis: [
      { label: '소크 대기 시간', value: '0초', delta: '120s → 즉시 램프', tone: 'good' },
      { label: '온도 램프 속도', value: '80°C/s', delta: '전환 40분 → 15초', tone: 'good' },
      { label: '칩당 온도 정밀도', value: '±0.2°C', delta: '기존 ±1.5°C 대비 7.5×', tone: 'cyan' },
      { label: 'LN2 / 공조 전력', value: '-62%', delta: '무챔버 결로 제로', tone: 'violet' },
    ],
    cards: [
      {
        horizon: 'short',
        title: '다단 펠티어(Multi-Stage TEC) + 액랭 하이브리드 직결 헤드',
        principle:
          '컨택 푸셔 끝단에 초박형 다단 TEC와 칩별 RTD 센서를 내장해 DUT 케이스와 직접 열전도 결합, 상온 환경에서도 국부 -40°C~+150°C를 3초 내 도달.',
        effects: ['소크시간 0초', '온도 정밀도 ±0.3°C', 'LN2 사용량 -55%'],
        challenge: '512P 고밀도 배열 시 다단 TEC 모듈 집적도 확보 및 국부 결로 방지 Dry-Air 마이크로 커튼',
      },
      {
        horizon: 'mid',
        title: '2상 마이크로채널(Two-Phase Micro-Channel) 직결 액티브 ATC',
        principle:
          '푸셔 내부 미세 유로에서 친환경 유전체 냉매가 기화(비등 열전달)하며 100W+ 고발열 HBM/AI 메모리 칩의 순간 전력 스파이크를 밀리초 단위로 흡수.',
        effects: ['고발열 대응 150W/DUT', '풋프린트 -45%', '열폭주 불량 0%'],
        challenge: '고압 2상 미세유로 균일 유량 분배 매니폴드 설계 및 고속 Z-스트로크 내구성 씰링',
      },
      {
        horizon: 'moonshot',
        title: 'NIR 초고속 레이저 가열 + 고체 자기열량(Magnetocaloric) 냉각',
        principle:
          '실리콘 투과형 근적외선(NIR) 레이저로 다이 접합부(Tj)를 0.2초 만에 직접 가열하고, 냉매 없는 고체 자기열량 소자로 무진동 극저온(-60°C)을 구현.',
        effects: ['Tj 도달 < 0.3초', '무냉매 친환경(GWP 0)', '전력 소비 -70%'],
        challenge: '패키지 몰드(EMC) 반사율 편차 보상 광학 피드백 및 자기열량 소재 고주파 스위칭 효율',
      },
    ],
  },

  contact: {
    kicker: 'PILLAR 02 · ACTIVE CONTACT & ZERO-DOWNTIME SOCKET',
    title: '512P 컨택 난제 해결 — 능동 마이크로 푸셔 · 0.3s 레이저 자가세정 · 비접촉 테스트',
    painPoint:
      '512P 동시 압착 시 3~5톤급 하중으로 보드 휨(Warpage)·BGA 크랙·공면도 오불량(False-Fail)이 발생하고, 소켓 핀 산화 세정 정지와 10Gbps+ 고속 신호 손실이 심각.',
    breakthrough:
      '칩별 Piezo/VCM 능동 컴플라이언스 푸셔 + 실시간 접촉저항 AI + 유휴존 0.3초 인라인 레이저 자가세정 + 차세대 비접촉 RF/광 인터페이스로 컨택 한계 돌파.',
    kpis: [
      { label: 'False-Fail 오불량', value: '-80%', delta: '칩별 능동 하중 제어', tone: 'good' },
      { label: '소켓 세정 다운타임', value: '0분', delta: '0.3s 인라인 자동세정', tone: 'good' },
      { label: '최대 지원 대역폭', value: '24+ Gbps', delta: '초단경로 · 비접촉 RF', tone: 'cyan' },
      { label: 'BGA 크랙/워페이지', value: 'Zero', delta: '하중 편차 ±1.5% 이내', tone: 'violet' },
    ],
    cards: [
      {
        horizon: 'short',
        title: '칩별 Piezo/VCM 능동 컴플라이언스 푸셔 + 접촉저항 AI',
        principle:
          '일체형 강체 매치플레이트 대신 각 DUT마다 독립 보이스코일(VCM)/피에조 마이크로 푸셔가 개별 변위와 힘(10~30g/pin)을 폐루프 제어하고 핀 저항 이상을 즉시 감지.',
        effects: ['False-Fail -80%', '보드 휨·BGA 크랙 0', '소켓 수명 +2.5×'],
        challenge: '512채널 초소형 힘/변위 액추에이터 원가 절감 및 고온(+150°C) 내열 드라이버 집적',
      },
      {
        horizon: 'mid',
        title: '인라인 0.3초 마이크로 레이저 · CO₂ 드라이아이스 자가세정',
        principle:
          '듀얼존 교대 중 비어있는 소켓 위로 초단펄스 UV 레이저 또는 극미세 드라이아이스 빔이 0.3초간 스캔해 솔더 산화물·플럭스 잔사를 무접촉 증발 제거.',
        effects: ['세정 정지시간 0분', '클리닝 시트 소모품 -90%', '접촉저항 균일도 +95%'],
        challenge: '금(Au) 도금 핀 모재 손상 없는 레이저 플루언스 윈도우 정밀 제어 및 파티클 국소 집진',
      },
      {
        horizon: 'moonshot',
        title: '비접촉 유도결합(Inductive) · 밀리미터파 RF · 광(Optical) 테스트',
        principle:
          '물리적 포고핀을 없애고 근접장 60GHz+ RF 코일 또는 실리콘 포토닉스 광커플러로 100µm 공극 너머 초고속 데이터(32Gbps+)를 무하중·무마모 전송.',
        effects: ['컨택 하중 0 N', '핀 마모·교체 영구 제거', '32Gbps+ 초고속 SI'],
        challenge: '메모리 칩 내부 초소형 비접촉 테스트 패드/코일 DfT 표준화 및 대용량 전력 무선 공급',
      },
    ],
  },

  loadunload: {
    kicker: 'PILLAR 03 · BREAKING 100K+ UPH LOAD / UNLOAD BOTTLENECK',
    title: '로딩·언로딩 100k+ UPH 돌파 — MagLev 군집 자동분류 · MEMS 일괄전사 · 주행 비전',
    painPoint:
      '기존 16~32 노즐 P&P 갠트리는 가감속 관성·진동 한계로 40k UPH 벽에 갇혀 있으며, 3BIN 이상 분류 시 추가 왕복 행정으로 UPH가 최대 30% 급감.',
    breakthrough:
      '평면 6-DOF MagLev 미니 팔레트가 이동 중 스스로 BIN1/2/3 경로로 자동 분기(3BIN 손실 0초!)하고, 입출력단에 256칩 정전/MEMS 일괄 전사 스탬프를 결합.',
    kpis: [
      { label: '3BIN 분류 UPH 손실', value: '0%', delta: '주행 중 자동 BIN 분기', tone: 'good' },
      { label: '일괄 전사 처리량', value: '256칩/1s', delta: '기존 P&P 대비 8× 고속', tone: 'good' },
      { label: '비전 정렬 정지시간', value: '0초', delta: 'On-the-Fly 3D 스캔', tone: 'cyan' },
      { label: '이론 핸들러 UPH', value: '120k+', delta: 'Index 0.4s · Zero-P&P', tone: 'violet' },
    ],
    cards: [
      {
        horizon: 'short',
        title: 'On-the-Fly 3D 라인레이저 비전 + 하이브리드 고속 리니어 피커',
        principle:
          '정지(Stop-and-Shoot) 정렬을 없애고 칩 이송 중 초고속 3D 라인레이저로 ΔX·ΔY·Δθ·볼 공면도를 동시 계측, 이동 궤적에 실시간 보정값을 반영.',
        effects: ['비전 정지시간 0초', '로딩 사이클 -35%', '볼 불량 사전 100% 검출'],
        challenge: '고속 이동(3 m/s+) 중 모션 블러 없는 서브마이크론(±5µm) 광학 캘리브레이션 유지',
      },
      {
        horizon: 'mid',
        title: 'Zero-Test-Tray 6-DOF MagLev 군집(Swarm) 미니 팔레트 자동분류',
        principle:
          '4~16칩 단위 초경량 자기부상 타일이 평면 코일 데크 위를 무마찰 군집 주행하며, 테스트 직후 PASS(녹색)·RETEST(황색 루프)·FAIL(적색) 레인으로 즉각 자율 분기.',
        effects: ['3BIN UPH 손실 0%', '재검(Retest) 즉시 루프백', '파티클·마모 제로'],
        challenge: '수십 대 MagLev 타일 초저지연 충돌 회피 경로 알고리즘 및 고밀도 정전/진공 파지 유지',
      },
      {
        horizon: 'moonshot',
        title: '정전(Electrostatic) · MEMS 병렬 일괄 전사 스탬프 (Mass Transfer)',
        principle:
          '마이크로 LED 양산용 정전·엘라스토머 MEMS 스탬프를 반도체 패키지에 확장하여 고객 트레이와 MagLev 팔레트 간 128~256개 칩을 단 1회 스트로크(1초)로 동시 전사.',
        effects: ['256칩 1초 일괄 이송', 'UPEH +240% 돌파', '진공 노즐·밸브 100% 제거'],
        challenge: '이종 패키지 두께·휨 편차 대응 개별 MEMS 전사 셀 선택적 탈착(Selective Release) 정밀도',
      },
    ],
  },
};

const COMPARISON_ROWS = [
  {
    metric: '열제어 아키텍처',
    m6242p: '강제 대류 소크/디소크 챔버 (-55~125°C)',
    sth5800: '광대역 대류 챔버 (-60~160°C · LN2)',
    hyper: '무챔버 직결 Multi-TEC + 2상 ATC + NIR',
  },
  {
    metric: '소크 대기 / 온도 전환',
    m6242p: '소크 ~120s / 전환 30~45분',
    sth5800: '소크 ~120s / 전환 25~40분',
    hyper: '소크 0초 / 전환 < 15초 (80°C/s)',
  },
  {
    metric: '512P 컨택 · 공면도',
    m6242p: '수평 하부 일괄 푸셔 (강체 Match Plate)',
    sth5800: '90° 수직 일괄 푸셔 (수평 압착)',
    hyper: '칩별 Piezo/VCM 능동 푸셔 + 접촉저항 AI',
  },
  {
    metric: '소켓 핀 세정',
    m6242p: '주기적 생산 정지 + 클리닝 시트 교체',
    sth5800: '주기적 정지 + 수동/반자동 세정',
    hyper: '유휴 존 0.3초 인라인 레이저 자가세정 (0분 정지)',
  },
  {
    metric: '이송 · BIN 분류 방식',
    m6242p: '테스트 트레이 + 듀얼 복합 암 P&P',
    sth5800: '테스트 트레이 + 리니어 P&P 소터',
    hyper: '6-DOF MagLev 군집 자동 분기 + MEMS 일괄 전사',
  },
  {
    metric: 'Index Time / 3BIN 손실',
    m6242p: '3.7s / 3BIN 시 소폭 저하',
    sth5800: '5.6s / 3BIN 시 ~29k UPH 기준',
    hyper: '0.4s (Dual-Zone Swap) / 3BIN 손실 0%',
  },
  {
    metric: '풋프린트 (W×D)',
    m6242p: '3.8 × 1.96 m (7.45 m²)',
    sth5800: '3.6 × 1.90 m (6.84 m²)',
    hyper: '2.4 × 1.60 m (3.84 m² · -48%)',
  },
  {
    metric: '최대 병렬도 · 목표 UPH',
    m6242p: '512P (확장 768P) · 최대 42,200 UPH',
    sth5800: '512P · 3BIN 29,000 / 1BIN 40,000 UPH',
    hyper: '512P~1024P Dual-Zone · 100,000+ UPH 돌파',
  },
];

const ROADMAP_STAGES = [
  {
    year: '2026 ~ 2027',
    phase: 'PHASE 1 · DROP-IN RETROFIT',
    trl: 'TRL 8–9 · 단기 양산 도입',
    tone: 'short',
    title: '기존 512P 플랫폼 핵심 병목 즉시 제거',
    items: [
      '다단 TEC 직결 보조 헤드 + On-the-Fly 3D 라인 비전 적용',
      '칩별 능동 Piezo/VCM 마이크로 푸셔 + 접촉저항 AI 조기 경보',
      'False-Fail -65% · 실질 UPH +25~40% 즉시 개선',
    ],
  },
  {
    year: '2028 ~ 2029',
    phase: 'PHASE 2 · HYBRID ZERO-CHAMBER',
    trl: 'TRL 6–7 · 차세대 시제품/양산 파일럿',
    tone: 'mid',
    title: '무챔버 2상 ATC + 평면 MagLev 듀얼존 전환',
    items: [
      '소크/디소크 챔버 제거 · 2상 마이크로채널 직결 ATC 본격 적용',
      '6-DOF MagLev 군집 자동 BIN 분기 + 0.3초 인라인 레이저 세정',
      '풋프린트 -45% · Index < 0.5s · 3BIN 손실 0% 달성',
    ],
  },
  {
    year: '2030 ~ 2032+',
    phase: 'PHASE 3 · FULL HYPER-H1 CELL',
    trl: 'TRL 3–5 · 파괴적 문샷 아키텍처',
    tone: 'moonshot',
    title: '100k+ UPH 비접촉 · MEMS 전사 · 무인 자율 셀',
    items: [
      '정전/MEMS 256칩 일괄 전사 + NIR 레이저·자기열량 무냉매 열제어',
      '비접촉 RF/광(32Gbps+) 테스트 + AI Zero-Escape Lights-Out 무인화',
      'UPEH +240% · 100,000+ UPH · 풋프린트당 생산성 4.5배 혁신',
    ],
  },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtK(num) {
  const v = Math.round(Number(num) || 0);
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

const ICM_STYLES = `
/* ==========================================================================
   InnovationConceptModal (.icm-*) — Project HYPER-H1 Concept Studio
   ========================================================================== */
.icm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1250;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(3, 7, 16, 0.82);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s ease;
  font-family: var(--font-sans, 'Pretendard', 'Noto Sans KR', 'Malgun Gothic', 'Segoe UI', system-ui, sans-serif);
  color: #f1f5f9;
}

.icm-backdrop.is-open {
  opacity: 1;
  pointer-events: auto;
}

.icm-dialog {
  width: min(96vw, 1400px);
  height: min(90vh, 880px);
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, rgba(10, 16, 30, 0.98) 0%, rgba(7, 12, 24, 0.98) 100%);
  border: 1px solid rgba(139, 92, 246, 0.36);
  border-radius: 16px;
  box-shadow:
    0 32px 90px rgba(0, 0, 0, 0.8),
    0 0 0 1px rgba(56, 189, 248, 0.14) inset,
    0 0 42px rgba(139, 92, 246, 0.14);
  overflow: hidden;
  transform: translateY(10px) scale(0.985);
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.icm-backdrop.is-open .icm-dialog {
  transform: translateY(0) scale(1);
}

/* Header */
.icm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 18px;
  background: linear-gradient(90deg, rgba(16, 24, 46, 0.98), rgba(22, 18, 48, 0.95) 55%, rgba(12, 24, 42, 0.98));
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  flex-shrink: 0;
}

.icm-header-left {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.icm-brand-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(168, 85, 247, 0.28));
  border: 1px solid rgba(168, 85, 247, 0.5);
  box-shadow: 0 0 16px rgba(168, 85, 247, 0.28);
  flex-shrink: 0;
}

.icm-title-wrap {
  min-width: 0;
}

.icm-kicker {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.09em;
  color: #38bdf8;
  text-transform: uppercase;
  line-height: 1.2;
}

.icm-title {
  font-size: 15.5px;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.icm-title-accent {
  background: linear-gradient(90deg, #38bdf8, #c084fc);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.icm-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.icm-temp-strip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: 9px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.24);
}

.icm-temp-label {
  font-size: 10.5px;
  font-weight: 700;
  color: #94a3b8;
  padding: 0 6px 0 7px;
  white-space: nowrap;
}

.icm-temp-btn {
  padding: 4px 8px;
  border-radius: 6px;
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 11px;
  font-weight: 700;
  color: #94a3b8;
  background: transparent;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.15s ease;
}

.icm-temp-btn:hover {
  color: #f8fafc;
  background: rgba(148, 163, 184, 0.12);
}

.icm-temp-btn.is-active {
  color: #fff;
  background: rgba(56, 189, 248, 0.26);
  border-color: rgba(56, 189, 248, 0.65);
}

.icm-temp-btn.is-active[data-temp="85"],
.icm-temp-btn.is-active[data-temp="150"] {
  background: rgba(249, 115, 22, 0.28);
  border-color: rgba(251, 146, 60, 0.72);
}

.icm-close-btn {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 700;
  color: #cbd5e1;
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.26);
  cursor: pointer;
  transition: all 0.15s ease;
}

.icm-close-btn:hover {
  color: #fff;
  background: rgba(239, 68, 68, 0.3);
  border-color: rgba(248, 113, 113, 0.65);
}

/* 5 Concept Tabs Bar */
.icm-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  background: rgba(8, 13, 24, 0.94);
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  overflow-x: auto;
  flex-shrink: 0;
}

.icm-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 700;
  color: #94a3b8;
  background: rgba(15, 23, 42, 0.65);
  border: 1px solid rgba(148, 163, 184, 0.18);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.16s ease;
}

.icm-tab-btn:hover {
  color: #f8fafc;
  background: rgba(30, 41, 59, 0.85);
  border-color: rgba(148, 163, 184, 0.36);
}

.icm-tab-btn.is-active {
  color: #ffffff;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.24), rgba(168, 85, 247, 0.28));
  border-color: rgba(168, 85, 247, 0.72);
  box-shadow: 0 0 14px rgba(168, 85, 247, 0.24);
}

/* Main Split Workspace (46% 3D / 54% Executive Cards) */
.icm-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 46% 54%;
  overflow: hidden;
}

/* Left 46%: Live 3D Prototype Viewport */
.icm-viewport-pane {
  position: relative;
  display: flex;
  flex-direction: column;
  background: radial-gradient(circle at 50% 35%, #101d35 0%, #070d1a 100%);
  border-right: 1px solid rgba(148, 163, 184, 0.2);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.icm-canvas-host {
  position: relative;
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;
}

.icm-canvas-host canvas {
  display: block;
  width: 100%;
  height: 100%;
  outline: none;
}

.icm-callouts-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.icm-callout {
  position: absolute;
  transform: translate(-50%, -100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 4px 8px;
  border-radius: 7px;
  background: rgba(8, 14, 28, 0.86);
  border: 1px solid rgba(56, 189, 248, 0.45);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);
  white-space: nowrap;
  transition: opacity 0.2s ease;
}

.icm-callout-title {
  font-size: 10.5px;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.2;
}

.icm-callout-sub {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 9.5px;
  font-weight: 700;
  color: #38bdf8;
  line-height: 1.1;
}

/* Top Floating Viewport HUD */
.icm-hud-top {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  pointer-events: none;
}

.icm-hud-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.icm-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(8, 15, 29, 0.84);
  border: 1px solid rgba(56, 189, 248, 0.42);
  font-size: 11px;
  font-weight: 700;
  color: #e2e8f0;
  backdrop-filter: blur(8px);
}

.icm-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 8px #22c55e;
}

.icm-telemetry-pill {
  padding: 4px 9px;
  border-radius: 8px;
  background: rgba(8, 15, 29, 0.82);
  border: 1px solid rgba(168, 85, 247, 0.36);
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 10.5px;
  font-weight: 700;
  color: #c4b5fd;
  backdrop-filter: blur(8px);
}

/* Bottom Viewport Controls Dock */
.icm-viewport-dock {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(8, 14, 26, 0.94);
  border-top: 1px solid rgba(148, 163, 184, 0.18);
  flex-shrink: 0;
  flex-wrap: wrap;
}

.icm-ctrl-group {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.icm-ctrl-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 9px;
  border-radius: 7px;
  font-size: 11px;
  font-weight: 700;
  color: #cbd5e1;
  background: rgba(30, 41, 59, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.24);
  cursor: pointer;
  transition: all 0.15s ease;
}

.icm-ctrl-btn:hover {
  color: #fff;
  background: rgba(51, 65, 85, 0.9);
  border-color: rgba(56, 189, 248, 0.5);
}

.icm-ctrl-btn.is-active {
  color: #fff;
  background: rgba(56, 189, 248, 0.25);
  border-color: rgba(56, 189, 248, 0.68);
}

.icm-cam-hint {
  font-size: 10.5px;
  color: #64748b;
  font-weight: 600;
}

/* Right 54%: Executive Concept Cards & Dashboard */
.icm-content-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 18px 18px;
  gap: 11px;
  background: rgba(9, 15, 28, 0.92);
}

.icm-content-pane::-webkit-scrollbar {
  width: 6px;
}
.icm-content-pane::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.3);
  border-radius: 99px;
}

.icm-section-head {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.icm-section-kicker {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #38bdf8;
}

.icm-section-title {
  font-size: 16px;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.3;
  margin: 0;
}

/* Pain Point vs Breakthrough Banner */
.icm-vs-banner {
  display: grid;
  grid-template-columns: 1fr 22px 1fr;
  align-items: stretch;
  gap: 6px;
  flex-shrink: 0;
}

.icm-vs-box {
  padding: 9px 11px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.icm-vs-box.is-pain {
  background: rgba(127, 29, 29, 0.22);
  border: 1px solid rgba(248, 113, 113, 0.36);
}

.icm-vs-box.is-break {
  background: linear-gradient(135deg, rgba(14, 116, 144, 0.24), rgba(109, 40, 217, 0.24));
  border: 1px solid rgba(56, 189, 248, 0.44);
}

.icm-vs-pill {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.icm-vs-box.is-pain .icm-vs-pill {
  background: rgba(239, 68, 68, 0.25);
  color: #fca5a5;
  border: 1px solid rgba(248, 113, 113, 0.45);
}

.icm-vs-box.is-break .icm-vs-pill {
  background: rgba(56, 189, 248, 0.22);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.5);
}

.icm-vs-text {
  font-size: 11.8px;
  line-height: 1.45;
  color: #e2e8f0;
  margin: 0;
}

.icm-vs-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 900;
  color: #38bdf8;
}

/* KPI Strip */
.icm-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  flex-shrink: 0;
}

.icm-kpi-tile {
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.2);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.icm-kpi-label {
  font-size: 10.5px;
  font-weight: 700;
  color: #94a3b8;
}

.icm-kpi-val {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 17px;
  font-weight: 800;
  line-height: 1.15;
  color: #f8fafc;
}

.icm-kpi-val.tone-good { color: #4ade80; }
.icm-kpi-val.tone-cyan { color: #38bdf8; }
.icm-kpi-val.tone-violet { color: #c084fc; }

.icm-kpi-delta {
  font-size: 10px;
  font-weight: 600;
  color: #cbd5e1;
}

/* 3 Concrete Concept Cards */
.icm-cards-stack {
  display: flex;
  flex-direction: column;
  gap: 9px;
  flex-shrink: 0;
}

.icm-card {
  padding: 11px 13px;
  border-radius: 11px;
  background: rgba(15, 24, 42, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.22);
  display: flex;
  flex-direction: column;
  gap: 7px;
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.icm-card:hover {
  border-color: rgba(56, 189, 248, 0.5);
  transform: translateY(-1px);
}

.icm-card.is-short { border-left: 3px solid #10b981; }
.icm-card.is-mid { border-left: 3px solid #38bdf8; }
.icm-card.is-moonshot { border-left: 3px solid #a855f7; }

.icm-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.icm-card-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0;
}

.icm-trl-badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  white-space: nowrap;
}

.icm-trl-badge.is-short {
  background: rgba(16, 185, 129, 0.18);
  color: #6ee7b7;
  border: 1px solid rgba(16, 185, 129, 0.5);
}

.icm-trl-badge.is-mid {
  background: rgba(56, 189, 248, 0.18);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.5);
}

.icm-trl-badge.is-moonshot {
  background: rgba(168, 85, 247, 0.22);
  color: #d8b4fe;
  border: 1px solid rgba(168, 85, 247, 0.55);
}

.icm-card-principle {
  font-size: 12px;
  line-height: 1.48;
  color: #cbd5e1;
  margin: 0;
}

.icm-effects-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.icm-effect-chip {
  padding: 3px 8px;
  border-radius: 6px;
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 10.8px;
  font-weight: 700;
  color: #e0f2fe;
  background: rgba(14, 165, 233, 0.16);
  border: 1px solid rgba(56, 189, 248, 0.35);
}

.icm-challenge-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-size: 11px;
  line-height: 1.4;
  color: #fde68a;
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.22);
  border-radius: 7px;
  padding: 5px 8px;
}

.icm-challenge-tag {
  font-weight: 800;
  color: #fbbf24;
  white-space: nowrap;
}

/* Tab 5: Live UPEH Simulator + Comparison Table + Roadmap */
.icm-sim-card {
  padding: 11px 13px;
  border-radius: 11px;
  background: linear-gradient(135deg, rgba(15, 25, 46, 0.94), rgba(22, 18, 46, 0.92));
  border: 1px solid rgba(139, 92, 246, 0.42);
  display: flex;
  flex-direction: column;
  gap: 9px;
  flex-shrink: 0;
}

.icm-sim-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.icm-sim-title {
  font-size: 13px;
  font-weight: 800;
  color: #f8fafc;
}

.icm-sim-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.icm-slider-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 11.5px;
  font-weight: 700;
  color: #cbd5e1;
}

.icm-slider {
  width: 130px;
  accent-color: #38bdf8;
  cursor: pointer;
}

.icm-slider-val {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  color: #38bdf8;
  min-width: 36px;
}

.icm-para-seg {
  display: inline-flex;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.26);
  border-radius: 7px;
  padding: 2px;
  gap: 2px;
}

.icm-para-btn {
  padding: 3px 8px;
  border-radius: 5px;
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 10.5px;
  font-weight: 700;
  color: #94a3b8;
  background: transparent;
  border: none;
  cursor: pointer;
}

.icm-para-btn.is-active {
  color: #fff;
  background: rgba(168, 85, 247, 0.42);
}

.icm-bars {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.icm-bar-row {
  display: grid;
  grid-template-columns: 140px 1fr 115px;
  align-items: center;
  gap: 8px;
}

.icm-bar-name {
  font-size: 11.5px;
  font-weight: 800;
  color: #e2e8f0;
  white-space: nowrap;
}

.icm-bar-track {
  height: 16px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
  overflow: hidden;
}

.icm-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.22s ease;
}

.icm-bar-fill.is-m62 { background: linear-gradient(90deg, #be123c, #fb7185); }
.icm-bar-fill.is-sth { background: linear-gradient(90deg, #1d4ed8, #38bdf8); }
.icm-bar-fill.is-hyper { background: linear-gradient(90deg, #06b6d4, #a855f7, #22c55e); }

.icm-bar-val {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 11.5px;
  font-weight: 800;
  text-align: right;
  color: #f8fafc;
}

.icm-bar-val.is-hyper {
  color: #4ade80;
}

/* Comparison Table */
.icm-table-wrap {
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  overflow: hidden;
  background: rgba(13, 21, 38, 0.9);
  flex-shrink: 0;
}

.icm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}

.icm-table th {
  padding: 7px 9px;
  text-align: left;
  font-weight: 800;
  background: rgba(15, 23, 42, 0.95);
  border-bottom: 1px solid rgba(148, 163, 184, 0.24);
  color: #cbd5e1;
}

.icm-table th.col-m62 { color: #fda4af; }
.icm-table th.col-sth { color: #7dd3fc; }
.icm-table th.col-hyper { color: #c084fc; background: rgba(109, 40, 217, 0.2); }

.icm-table td {
  padding: 6px 9px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  line-height: 1.35;
}

.icm-table tr:last-child td {
  border-bottom: none;
}

.icm-table td.col-metric {
  font-weight: 700;
  color: #f1f5f9;
  white-space: nowrap;
}

.icm-table td.col-hyper {
  color: #e0f2fe;
  font-weight: 700;
  background: rgba(56, 189, 248, 0.06);
}

/* 3-Stage TRL Roadmap */
.icm-roadmap-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  flex-shrink: 0;
}

.icm-rm-card {
  padding: 10px 11px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.22);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.icm-rm-card.is-short { border-top: 3px solid #10b981; }
.icm-rm-card.is-mid { border-top: 3px solid #38bdf8; }
.icm-rm-card.is-moonshot { border-top: 3px solid #a855f7; }

.icm-rm-year {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 13px;
  font-weight: 900;
  color: #f8fafc;
}

.icm-rm-trl {
  font-size: 10px;
  font-weight: 800;
  color: #38bdf8;
}

.icm-rm-title {
  font-size: 11.8px;
  font-weight: 800;
  color: #e2e8f0;
  line-height: 1.3;
}

.icm-rm-list {
  margin: 0;
  padding-left: 14px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.6px;
  line-height: 1.38;
  color: #94a3b8;
}

@media (max-width: 1100px) {
  .icm-body {
    grid-template-columns: 1fr;
    grid-template-rows: 44% 56%;
  }
  .icm-viewport-pane {
    border-right: none;
    border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  }
  .icm-kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .icm-roadmap-grid {
    grid-template-columns: 1fr;
  }
}
`;

export class InnovationConceptModal {
  constructor({ simState } = {}) {
    this._simState = simState || null;
    this._isOpen = false;
    this._activeTab = 'overview';
    this._playing = true;
    this._speed = 1.0;
    this._showCallouts = true;
    this._temperature = this._readInitialTemp();

    // Roadmap interactive calculator state
    this._calcTestTime = 30;
    this._calcHyperPara = 1024;

    // Three.js resources (allocated on open, cleanly disposed on close)
    this._renderer = null;
    this._scene = null;
    this._camera = null;
    this._controls = null;
    this._envTarget = null;
    this._proto = null;
    this._rafId = null;
    this._resizeObserver = null;
    this._lastTime = 0;

    // Smooth camera auto-focus interpolation
    this._camLerp = null;
    this._calloutNodes = [];
    this._projVec = new THREE.Vector3();

    // DOM elements
    this._backdrop = null;
    this._canvasHost = null;
    this._calloutsLayer = null;
    this._contentPane = null;
    this._statusEl = null;
    this._telemetryEl = null;

    this._onKeyDown = (e) => {
      if (e.key === 'Escape' && this._isOpen) {
        this.close();
      }
    };
  }

  _readInitialTemp() {
    const t = Number(this._simState?.temperature);
    if (Number.isFinite(t)) return Math.max(-40, Math.min(150, t));
    return 85;
  }

  _ensureStyles() {
    if (document.getElementById('icm-styles')) return;
    const style = document.createElement('style');
    style.id = 'icm-styles';
    style.textContent = ICM_STYLES;
    document.head.appendChild(style);
  }

  _ensureDOM() {
    if (this._backdrop) return;
    this._ensureStyles();

    const backdrop = document.createElement('div');
    backdrop.className = 'icm-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', '차세대 혁신 설비 컨셉 스튜디오 — Project HYPER-H1');

    backdrop.innerHTML = `
      <div class="icm-dialog">
        <header class="icm-header">
          <div class="icm-header-left">
            <div class="icm-brand-icon" aria-hidden="true">🚀</div>
            <div class="icm-title-wrap">
              <div class="icm-kicker">NEXT-GEN HANDLER CONCEPT STUDIO · ZERO-CHAMBER MAGLEV SWARM</div>
              <div class="icm-title">차세대 혁신 반도체 핸들러 컨셉 — <span class="icm-title-accent">Project HYPER-H1</span></div>
            </div>
          </div>

          <div class="icm-header-right">
            <div class="icm-temp-strip" role="group" aria-label="직결 ATC 온도 시뮬레이션">
              <span class="icm-temp-label">직결 ATC</span>
              ${TEMP_PRESETS.map(
                (p) => `
                <button type="button" class="icm-temp-btn" data-temp="${p.temp}" title="${p.badge} (${p.label})">
                  ${p.label}
                </button>
              `
              ).join('')}
            </div>
            <button type="button" class="icm-close-btn" data-action="close" aria-label="닫기" title="닫기 (ESC)">✕</button>
          </div>
        </header>

        <nav class="icm-tabs" role="tablist" aria-label="혁신 4대 필라 및 로드맵 탭">
          ${TABS.map(
            (t) => `
            <button type="button" role="tab" class="icm-tab-btn" data-tab="${t.key}">
              <span aria-hidden="true">${t.icon}</span>
              <span>${escapeHtml(t.shortKo)}</span>
            </button>
          `
          ).join('')}
        </nav>

        <div class="icm-body">
          <section class="icm-viewport-pane" aria-label="HYPER-H1 3D 실시간 프로토타입">
            <div class="icm-canvas-host"></div>
            <div class="icm-callouts-layer"></div>

            <div class="icm-hud-top">
              <div class="icm-hud-row">
                <div class="icm-live-pill">
                  <span class="icm-live-dot"></span>
                  <span class="icm-status-text">HYPER-H1 실시간 3D 프로토타입 가동 중</span>
                </div>
                <div class="icm-telemetry-pill">ATC +85°C · MagLev 20 Tiles · Index 0.4s</div>
              </div>
            </div>

            <div class="icm-viewport-dock">
              <div class="icm-ctrl-group">
                <button type="button" class="icm-ctrl-btn is-active" data-action="toggle-play">⏸ 일시정지</button>
                <button type="button" class="icm-ctrl-btn" data-speed="0.5">0.5×</button>
                <button type="button" class="icm-ctrl-btn is-active" data-speed="1">1×</button>
                <button type="button" class="icm-ctrl-btn" data-speed="2">2×</button>
              </div>
              <div class="icm-ctrl-group">
                <button type="button" class="icm-ctrl-btn is-active" data-action="toggle-labels">🏷️ 라벨</button>
                <button type="button" class="icm-ctrl-btn" data-action="reset-camera">🎯 뷰 리셋</button>
              </div>
            </div>
          </section>

          <section class="icm-content-pane" aria-label="혁신 컨셉 상세 카드"></section>
        </div>
      </div>
    `;

    this._backdrop = backdrop;
    this._canvasHost = backdrop.querySelector('.icm-canvas-host');
    this._calloutsLayer = backdrop.querySelector('.icm-callouts-layer');
    this._contentPane = backdrop.querySelector('.icm-content-pane');
    this._statusEl = backdrop.querySelector('.icm-status-text');
    this._telemetryEl = backdrop.querySelector('.icm-telemetry-pill');

    this._bindEvents();
    document.body.appendChild(backdrop);
  }

  _bindEvents() {
    this._backdrop.addEventListener('click', (e) => {
      if (e.target === this._backdrop) {
        this.close();
        return;
      }

      const closeBtn = e.target.closest('[data-action="close"]');
      if (closeBtn) {
        this.close();
        return;
      }

      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        this._selectTab(tabBtn.dataset.tab);
        return;
      }

      const tempBtn = e.target.closest('[data-temp]');
      if (tempBtn) {
        this._temperature = Number(tempBtn.dataset.temp);
        this._syncHeaderControls();
        return;
      }

      const speedBtn = e.target.closest('[data-speed]');
      if (speedBtn) {
        this._speed = Number(speedBtn.dataset.speed) || 1.0;
        this._syncViewportControls();
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        const act = actionBtn.dataset.action;
        if (act === 'toggle-play') {
          this._playing = !this._playing;
          this._syncViewportControls();
        } else if (act === 'toggle-labels') {
          this._showCallouts = !this._showCallouts;
          this._syncViewportControls();
          this._updateCalloutVisibility();
        } else if (act === 'reset-camera') {
          this._flyCameraToPillar(this._activeTab);
        }
        return;
      }

      const paraBtn = e.target.closest('[data-hyper-para]');
      if (paraBtn) {
        this._calcHyperPara = Number(paraBtn.dataset.hyperPara) || 1024;
        this._updateRoadmapCalculatorDOM();
      }
    });

    this._backdrop.addEventListener('input', (e) => {
      if (e.target && e.target.matches('[data-calc-test-time]')) {
        this._calcTestTime = Number(e.target.value) || 30;
        this._updateRoadmapCalculatorDOM();
      }
    });
  }

  _normalizePillarKey(key) {
    if (!key || key === 'architecture') return 'overview';
    if (TABS.some((t) => t.key === key)) return key;
    return 'overview';
  }

  open(pillarKey = 'overview') {
    this._ensureDOM();
    this._temperature = this._readInitialTemp();
    const targetTab = this._normalizePillarKey(pillarKey);

    const wasOpen = this._isOpen;
    this._isOpen = true;
    this._backdrop.classList.add('is-open');
    document.addEventListener('keydown', this._onKeyDown);

    if (!wasOpen) {
      this._initWebGL();
    }

    this._selectTab(targetTab);
    this._syncHeaderControls();
    this._syncViewportControls();
  }

  close() {
    if (!this._isOpen) return;
    this._isOpen = false;
    document.removeEventListener('keydown', this._onKeyDown);
    if (this._backdrop) {
      this._backdrop.classList.remove('is-open');
    }
    this._teardownWebGL();
  }

  isOpen() {
    return this._isOpen;
  }

  dispose() {
    this.close();
    if (this._backdrop && this._backdrop.parentNode) {
      this._backdrop.parentNode.removeChild(this._backdrop);
    }
    this._backdrop = null;
    this._canvasHost = null;
    this._calloutsLayer = null;
    this._contentPane = null;
  }

  _syncHeaderControls() {
    if (!this._backdrop) return;
    const btns = this._backdrop.querySelectorAll('.icm-temp-btn');
    let closestBtn = null;
    let minDiff = Infinity;
    btns.forEach((b) => {
      const diff = Math.abs(Number(b.dataset.temp) - this._temperature);
      if (diff < minDiff) {
        minDiff = diff;
        closestBtn = b;
      }
      b.classList.remove('is-active');
    });
    if (closestBtn) closestBtn.classList.add('is-active');
  }

  _syncViewportControls() {
    if (!this._backdrop) return;
    const playBtn = this._backdrop.querySelector('[data-action="toggle-play"]');
    if (playBtn) {
      playBtn.textContent = this._playing ? '⏸ 일시정지' : '▶ 재생';
      playBtn.classList.toggle('is-active', this._playing);
    }
    const labelBtn = this._backdrop.querySelector('[data-action="toggle-labels"]');
    if (labelBtn) {
      labelBtn.classList.toggle('is-active', this._showCallouts);
    }
    this._backdrop.querySelectorAll('[data-speed]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.speed) === this._speed);
    });
  }

  _selectTab(tabKey) {
    this._activeTab = this._normalizePillarKey(tabKey);
    if (this._backdrop) {
      this._backdrop.querySelectorAll('.icm-tab-btn').forEach((btn) => {
        const active = btn.dataset.tab === this._activeTab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    this._renderRightPane();
    this._flyCameraToPillar(this._activeTab);
    this._updateCalloutVisibility();
  }

  _renderRightPane() {
    if (!this._contentPane) return;

    if (this._activeTab === 'roadmap') {
      this._renderRoadmapPane();
      return;
    }

    const data = PILLAR_CONTENT[this._activeTab] || PILLAR_CONTENT.overview;

    this._contentPane.innerHTML = `
      <div class="icm-section-head">
        <div class="icm-section-kicker">${escapeHtml(data.kicker)}</div>
        <h2 class="icm-section-title">${escapeHtml(data.title)}</h2>
      </div>

      <div class="icm-vs-banner">
        <div class="icm-vs-box is-pain">
          <span class="icm-vs-pill">기존 한계 (Pain Point)</span>
          <p class="icm-vs-text">${escapeHtml(data.painPoint)}</p>
        </div>
        <div class="icm-vs-arrow" aria-hidden="true">→</div>
        <div class="icm-vs-box is-break">
          <span class="icm-vs-pill">혁신 해법 (HYPER-H1 Breakthrough)</span>
          <p class="icm-vs-text">${escapeHtml(data.breakthrough)}</p>
        </div>
      </div>

      <div class="icm-kpi-strip">
        ${data.kpis
          .map(
            (k) => `
          <div class="icm-kpi-tile">
            <span class="icm-kpi-label">${escapeHtml(k.label)}</span>
            <span class="icm-kpi-val tone-${escapeHtml(k.tone)}">${escapeHtml(k.value)}</span>
            <span class="icm-kpi-delta">${escapeHtml(k.delta)}</span>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="icm-cards-stack">
        ${data.cards
          .map((c) => {
            const hm = HORIZON_META[c.horizon] || HORIZON_META.mid;
            return `
            <article class="icm-card ${hm.cls}">
              <div class="icm-card-head">
                <h3 class="icm-card-title">${escapeHtml(c.title)}</h3>
                <span class="icm-trl-badge ${hm.cls}">${escapeHtml(hm.label)}</span>
              </div>
              <p class="icm-card-principle">${escapeHtml(c.principle)}</p>
              <div class="icm-effects-row">
                ${c.effects.map((ef) => `<span class="icm-effect-chip">✦ ${escapeHtml(ef)}</span>`).join('')}
              </div>
              <div class="icm-challenge-line">
                <span class="icm-challenge-tag">해결 과제</span>
                <span>${escapeHtml(c.challenge)}</span>
              </div>
            </article>
          `;
          })
          .join('')}
      </div>
    `;
    this._contentPane.scrollTop = 0;
  }

  _computeUpeh(testTimeSec, hyperPara) {
    const tt = Math.max(5, Number(testTimeSec) || 30);
    // M6242P: 512P, 3.7s index, ~0.95 3BIN efficiency, practical cap ~42.2k on 40s-like reference scaled by physics
    const m62Uph = Math.round((512 * 3600) / (tt + 3.7) * 0.94);
    // STH-5800: 512P, 5.6s index, 3BIN ~0.92 efficiency
    const sthUph = Math.round((512 * 3600) / (tt + 5.6) * 0.91);
    // Project HYPER-H1: Dual-Zone Continuous Swap (0.4s index, 0% 3BIN penalty, 0s soak)
    const hyperUph = Math.round((hyperPara * 3600) / (tt + 0.4));
    const maxVal = Math.max(m62Uph, sthUph, hyperUph, 1);
    const multVsM62 = (hyperUph / Math.max(1, m62Uph)).toFixed(2);
    return { m62Uph, sthUph, hyperUph, maxVal, multVsM62 };
  }

  _renderRoadmapPane() {
    const { m62Uph, sthUph, hyperUph, maxVal, multVsM62 } = this._computeUpeh(
      this._calcTestTime,
      this._calcHyperPara
    );

    this._contentPane.innerHTML = `
      <div class="icm-section-head">
        <div class="icm-section-kicker">PILLAR 05 · EXECUTIVE COMPARISON & TRL ROADMAP</div>
        <h2 class="icm-section-title">현행 (M6242P · STH-5800) vs 차세대 혁신 (HYPER-H1) 종합 비교</h2>
      </div>

      <div class="icm-sim-card">
        <div class="icm-sim-top">
          <div class="icm-sim-title">⚡ 실시간 UPEH 시뮬레이터 (3BIN 양산 조건 기준)</div>
          <div class="icm-sim-controls">
            <label class="icm-slider-wrap">
              <span>Test Time</span>
              <input type="range" class="icm-slider" min="5" max="120" step="1" value="${this._calcTestTime}" data-calc-test-time />
              <span class="icm-slider-val" data-calc-tt-label>${this._calcTestTime}s</span>
            </label>
            <div class="icm-para-seg" role="group" aria-label="HYPER-H1 병렬도 선택">
              <button type="button" class="icm-para-btn ${this._calcHyperPara === 512 ? 'is-active' : ''}" data-hyper-para="512">512P</button>
              <button type="button" class="icm-para-btn ${this._calcHyperPara === 1024 ? 'is-active' : ''}" data-hyper-para="1024">1024P Dual</button>
            </div>
          </div>
        </div>

        <div class="icm-bars">
          <div class="icm-bar-row">
            <span class="icm-bar-name">Advantest M6242P</span>
            <div class="icm-bar-track"><div class="icm-bar-fill is-m62" data-bar="m62" style="width:${((m62Uph / maxVal) * 100).toFixed(1)}%"></div></div>
            <span class="icm-bar-val" data-val="m62">${fmtK(m62Uph)} UPH</span>
          </div>
          <div class="icm-bar-row">
            <span class="icm-bar-name">SEMES STH-5800</span>
            <div class="icm-bar-track"><div class="icm-bar-fill is-sth" data-bar="sth" style="width:${((sthUph / maxVal) * 100).toFixed(1)}%"></div></div>
            <span class="icm-bar-val" data-val="sth">${fmtK(sthUph)} UPH</span>
          </div>
          <div class="icm-bar-row">
            <span class="icm-bar-name">🚀 HYPER-H1 (Next)</span>
            <div class="icm-bar-track"><div class="icm-bar-fill is-hyper" data-bar="hyper" style="width:${((hyperUph / maxVal) * 100).toFixed(1)}%"></div></div>
            <span class="icm-bar-val is-hyper" data-val="hyper">${fmtK(hyperUph)} (${multVsM62}×)</span>
          </div>
        </div>
      </div>

      <div class="icm-table-wrap">
        <table class="icm-table">
          <thead>
            <tr>
              <th>핵심 비교 지표</th>
              <th class="col-m62">Advantest M6242P</th>
              <th class="col-sth">SEMES STH-5800</th>
              <th class="col-hyper">🚀 Project HYPER-H1</th>
            </tr>
          </thead>
          <tbody>
            ${COMPARISON_ROWS.map(
              (r) => `
              <tr>
                <td class="col-metric">${escapeHtml(r.metric)}</td>
                <td>${escapeHtml(r.m6242p)}</td>
                <td>${escapeHtml(r.sth5800)}</td>
                <td class="col-hyper">${escapeHtml(r.hyper)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>
      </div>

      <div class="icm-roadmap-grid">
        ${ROADMAP_STAGES.map(
          (s) => `
          <article class="icm-rm-card is-${escapeHtml(s.tone)}">
            <div class="icm-rm-year">${escapeHtml(s.year)}</div>
            <div class="icm-rm-trl">${escapeHtml(s.trl)}</div>
            <div class="icm-rm-title">${escapeHtml(s.title)}</div>
            <ul class="icm-rm-list">
              ${s.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}
            </ul>
          </article>
        `
        ).join('')}
      </div>
    `;
    this._contentPane.scrollTop = 0;
  }

  _updateRoadmapCalculatorDOM() {
    if (!this._contentPane) return;
    const { m62Uph, sthUph, hyperUph, maxVal, multVsM62 } = this._computeUpeh(
      this._calcTestTime,
      this._calcHyperPara
    );

    const ttLabel = this._contentPane.querySelector('[data-calc-tt-label]');
    if (ttLabel) ttLabel.textContent = `${this._calcTestTime}s`;

    this._contentPane.querySelectorAll('[data-hyper-para]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.hyperPara) === this._calcHyperPara);
    });

    const setBar = (key, val, text) => {
      const bar = this._contentPane.querySelector(`[data-bar="${key}"]`);
      const label = this._contentPane.querySelector(`[data-val="${key}"]`);
      if (bar) bar.style.width = `${((val / maxVal) * 100).toFixed(1)}%`;
      if (label) label.textContent = text;
    };
    setBar('m62', m62Uph, `${fmtK(m62Uph)} UPH`);
    setBar('sth', sthUph, `${fmtK(sthUph)} UPH`);
    setBar('hyper', hyperUph, `${fmtK(hyperUph)} (${multVsM62}×)`);
  }

  _initWebGL() {
    this._teardownWebGL();
    if (!this._canvasHost) return;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', 'Project HYPER-H1 3D 개념 프로토타입 뷰포트');
    this._canvasHost.innerHTML = '';
    this._canvasHost.appendChild(canvas);

    const w = Math.max(220, this._canvasHost.clientWidth || 620);
    const h = Math.max(220, this._canvasHost.clientHeight || 540);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this._renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08101f);
    scene.fog = new THREE.FogExp2(0x08101f, 0.032);
    this._scene = scene;

    // Futuristic Cleanroom Studio PMREM reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0e182d);

    const stripGeo = new THREE.PlaneGeometry(12, 2.4);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const violetMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

    const topPanel = new THREE.Mesh(stripGeo, whiteMat);
    topPanel.position.set(0, 7, 0);
    topPanel.rotation.x = Math.PI / 2;
    envScene.add(topPanel);

    const leftPanel = new THREE.Mesh(stripGeo, cyanMat);
    leftPanel.position.set(-8, 3, 0);
    leftPanel.rotation.y = Math.PI / 2;
    envScene.add(leftPanel);

    const rightPanel = new THREE.Mesh(stripGeo, violetMat);
    rightPanel.position.set(8, 3, 0);
    rightPanel.rotation.y = -Math.PI / 2;
    envScene.add(rightPanel);

    this._envTarget = pmrem.fromScene(envScene, 0.04);
    scene.environment = this._envTarget.texture;
    pmrem.dispose();
    stripGeo.dispose();
    whiteMat.dispose();
    cyanMat.dispose();
    violetMat.dispose();

    // Cleanroom 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e1b4b, 1.05);
    hemi.position.set(0, 10, 0);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xf8fafc, 2.15);
    key.position.set(5.2, 8.4, 5.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 22;
    key.shadow.camera.left = -4.6;
    key.shadow.camera.right = 4.6;
    key.shadow.camera.top = 4.6;
    key.shadow.camera.bottom = -4.6;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rimCyan = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimCyan.position.set(-5.8, 4.5, 3.2);
    scene.add(rimCyan);

    const rimViolet = new THREE.DirectionalLight(0xa855f7, 0.9);
    rimViolet.position.set(2.5, 4.2, -6.2);
    scene.add(rimViolet);

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 60);
    camera.position.set(5.35, 3.95, 5.85);
    this._camera = camera;

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.1;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.72, 0.12);
    controls.update();
    // Cancel camera fly-to if user manually grabs the orbit view
    controls.addEventListener('start', () => {
      this._camLerp = null;
    });
    this._controls = controls;

    // Build HYPER-H1 Prototype 3D Scene
    this._proto = createInnovationScene();
    scene.add(this._proto.root);
    this._buildCalloutDOM();

    // Responsive ResizeObserver
    this._resizeObserver = new ResizeObserver(() => {
      if (!this._renderer || !this._camera || !this._canvasHost) return;
      const rw = Math.max(200, this._canvasHost.clientWidth);
      const rh = Math.max(200, this._canvasHost.clientHeight);
      this._camera.aspect = rw / rh;
      this._camera.updateProjectionMatrix();
      this._renderer.setSize(rw, rh, false);
    });
    this._resizeObserver.observe(this._canvasHost);

    // Start RAF loop
    this._lastTime = performance.now();
    const tick = (now) => {
      if (!this._isOpen || !this._renderer) return;
      this._rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;

      // Smooth camera auto-focus fly-to
      if (this._camLerp && this._camera && this._controls) {
        const alpha = 1 - Math.exp(-dt * 6.5);
        this._camera.position.lerp(this._camLerp.pos, alpha);
        this._controls.target.lerp(this._camLerp.target, alpha);
        if (
          this._camera.position.distanceTo(this._camLerp.pos) < 0.015 &&
          this._controls.target.distanceTo(this._camLerp.target) < 0.015
        ) {
          this._camera.position.copy(this._camLerp.pos);
          this._controls.target.copy(this._camLerp.target);
          this._camLerp = null;
        }
      }

      if (this._proto) {
        const res = this._proto.update(dt, {
          playing: this._playing,
          speed: this._speed,
          temperature: this._temperature,
          activePillar: this._activeTab,
        });
        if (res) {
          if (this._statusEl && res.statusLabel && this._statusEl.textContent !== res.statusLabel) {
            this._statusEl.textContent = res.statusLabel;
          }
          if (this._telemetryEl && res.telemetry && this._telemetryEl.textContent !== res.telemetry) {
            this._telemetryEl.textContent = res.telemetry;
          }
        }
      }

      this._controls.update();
      this._renderer.render(this._scene, this._camera);
      this._updateCalloutPositions();
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _flyCameraToPillar(pillarKey) {
    if (!this._proto || !this._camera || !this._controls) return;
    const preset = this._proto.cameraPresets[pillarKey] || this._proto.cameraPresets.overview;
    if (!preset) return;
    this._camLerp = {
      pos: new THREE.Vector3(...preset.position),
      target: new THREE.Vector3(...preset.target),
    };
  }

  _buildCalloutDOM() {
    if (!this._calloutsLayer || !this._proto) return;
    this._calloutsLayer.innerHTML = '';
    this._calloutNodes = [];

    for (const c of this._proto.callouts) {
      const el = document.createElement('div');
      el.className = 'icm-callout';
      el.style.borderColor = c.color || '#38bdf8';
      el.innerHTML = `
        <span class="icm-callout-title">${escapeHtml(c.label)}</span>
        <span class="icm-callout-sub" style="color:${escapeHtml(c.color || '#38bdf8')}">${escapeHtml(c.badge)}</span>
      `;
      this._calloutsLayer.appendChild(el);
      this._calloutNodes.push({
        el,
        pos: new THREE.Vector3(...c.position),
        pillars: c.pillars,
      });
    }
    this._updateCalloutVisibility();
  }

  _updateCalloutVisibility() {
    for (const item of this._calloutNodes) {
      const match = this._showCallouts && item.pillars.includes(this._activeTab);
      item.el.style.display = match ? 'flex' : 'none';
    }
  }

  _updateCalloutPositions() {
    if (!this._showCallouts || !this._camera || !this._canvasHost) return;
    const w = this._canvasHost.clientWidth;
    const h = this._canvasHost.clientHeight;
    if (!w || !h) return;

    for (const item of this._calloutNodes) {
      if (item.el.style.display === 'none') continue;
      this._projVec.copy(item.pos).project(this._camera);
      const visible = this._projVec.z >= -1 && this._projVec.z <= 1;
      if (!visible) {
        item.el.style.opacity = '0';
        continue;
      }
      const sx = (this._projVec.x * 0.5 + 0.5) * w;
      const sy = (-this._projVec.y * 0.5 + 0.5) * h;
      const inBounds = sx > 16 && sx < w - 16 && sy > 52 && sy < h - 18;
      const clampedX = Math.max(66, Math.min(w - 66, sx));
      item.el.style.opacity = inBounds ? '1' : '0';
      item.el.style.left = `${clampedX.toFixed(1)}px`;
      item.el.style.top = `${sy.toFixed(1)}px`;
    }
  }

  _teardownWebGL() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }

    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }

    if (this._proto) {
      if (this._scene) this._scene.remove(this._proto.root);
      this._proto.dispose();
      this._proto = null;
    }

    if (this._controls) {
      this._controls.dispose();
      this._controls = null;
    }

    if (this._envTarget) {
      this._envTarget.dispose();
      this._envTarget = null;
    }

    if (this._renderer) {
      this._renderer.dispose();
      try {
        this._renderer.forceContextLoss();
      } catch (_) {
        // ignore if context already lost
      }
      this._renderer = null;
    }

    this._scene = null;
    this._camera = null;
    this._camLerp = null;

    if (this._canvasHost) {
      this._canvasHost.innerHTML = '';
    }
    if (this._calloutsLayer) {
      this._calloutsLayer.innerHTML = '';
    }
    this._calloutNodes = [];
  }
}
