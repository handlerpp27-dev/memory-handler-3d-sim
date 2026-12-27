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
    shortKo: '5. 종합 아키텍처 (HYPER-H1)',
    icon: '🌌',
    accent: '#a855f7',
  },
  {
    key: 'thermal',
    shortKo: '1. 무챔버 열제어 (ATC)',
    icon: '🔥',
    accent: '#fb923c',
  },
  {
    key: 'contact',
    shortKo: '2. 컨택 난제 (피에조·레이저)',
    icon: '⚡',
    accent: '#22d3ee',
  },
  {
    key: 'loadunload',
    shortKo: '3. 로딩·언로딩 (MagLev)',
    icon: '🚀',
    accent: '#22c55e',
  },
  {
    key: 'vision',
    shortKo: '4. 비전·광학 AI (OTF·DVS·접촉흔)',
    icon: '👁️',
    accent: '#e879f9',
  },
  {
    key: 'roadmap',
    shortKo: '6. 비교 & 로드맵',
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
    kicker: 'PILLAR 05 · INTEGRATED HYPER-H1 ARCHITECTURE & FUTURE PARA SCALING',
    title: 'Project HYPER-H1 — 무챔버 · MagLev · 512P→1,024P/2,048P+ 모듈러 확장 셀',
    painPoint:
      '고집적 DDR5/NAND/AI 테스트 시간(60~120s+) 증가로 PARA 확장이 필수이나, 현행 일체형 강체 푸셔·대형 트레이는 1,024P에서 50~110 kN(5~11톤) 압착 휨·mm급 열팽창·발열/SI 밀도·ATE 핀 비용의 물리적 벽에 봉착.',
    breakthrough:
      '256P×4 / 512P×2 분할 능동 가압(다구역 피에조+하드스톱) + 6-DOF MagLev 모듈러 캐리어 + 직결 ATC + MBIST/DFT 저핀수 병렬 테스트로 512P→768P→1,024P→2,048P+(Strip/KGD) 선형 확장.',
    kpis: [
      { label: 'Dual-Zone Swap', value: '1.2s', delta: '기계 스왑 1.0~1.5s', tone: 'good' },
      { label: '설비 풋프린트', value: '-45%', delta: '~3.8m² 무챔버 셀', tone: 'good' },
      { label: 'PARA 확장 로드맵', value: '512→2048P', delta: '256P×4 · Strip/KGD', tone: 'violet' },
      { label: '체인지킷 전환', value: '5~12분', delta: 'SW 피치 + 국부 ATC', tone: 'cyan' },
    ],
    abStrip: [
      {
        icon: '🔥',
        tag: '열제어 결합',
        combo: '액체 칠러(베이스) + 펠티어 TEC(정밀트림)',
        why: '챔버·LN₂ 없이 -55~+155°C 고속 제어 (단독 TEC COP 붕괴 해결)',
        tone: 'amber',
      },
      {
        icon: '🏭',
        tag: '설비전환 결합',
        combo: '기존 1× ATE 유지 + 차세대 모듈 단계 장착',
        why: '기존 ATE·Hi-Fix·TFE COK 자산을 보호하며 단기 ROI → 차세대 셀 전환',
        tone: 'cyan',
      },
      {
        icon: '⚡',
        tag: '컨택 결합',
        combo: '비접촉 I/O(고속신호) + 저하중 물리접점(전원·DC)',
        why: '1,024P+ 압착 하중·마모를 1/5 미만으로 절감 + BGA DC 신뢰성 유지',
        tone: 'violet',
      },
    ],
    cards: [
      {
        horizon: 'short',
        title: 'Dual-Zone Ping-Pong 연속 스왑 + 512P→768P/1,024P 분할 모듈러 가압 (256P×4 / 512P×2)',
        principle:
          '단일 대형 트레이·강체 푸셔로 1,024P를 누르면 50~110 kN(5~11톤) 휨과 mm급 열팽창이 발생하므로, 256P×4 또는 512P×2 분할 능동 프레스 + 1.0~1.5s Ping-Pong 스왑으로 하중·열응력을 분산 (1,024P 시 ATE 2× CapEx 투명 고려).',
        effects: ['256P×4 / 512P×2 분할 가압', '기계 스왑 1.0~1.5s', '3BIN 손실 0%'],
        challenge: '1,024P 구성 시 ATE 2× CapEx 대비 CoT($/chip) 최적화 및 분할 모듈 간 고속 도킹·열차폐 정밀도',
        terms: [
          { term: 'PARA', meaning: '1회 동시 전기 테스트 소자 수(512P→1,024P)' },
          { term: 'CoT', meaning: 'Cost of Test, 칩 1개당 테스트 총원가' },
          { term: 'ATE', meaning: '메모리 전기 패턴 측정 메인 테스터 장비' },
        ],
        sources: ['Advantest SEC Form 20-F (768P)', 'Techwing TW-S7 (768P) · Mirae MH7 (768P)', 'SEMI E79 OEE'],
      },
      {
        horizon: 'mid',
        title: 'Zero-Chamber 6-DOF MagLev 모듈러 캐리어 + 키네마틱 하드스톱 착지 + 직결 ATC',
        principle:
          '대형 1,024P 일체형 트레이 대신 4~16칩 MagLev 모듈러 캐리어를 테스트 존에 조합·집결시켜 mm급 CTE 열팽창을 국소화하고, 압착 시 정밀 하드스톱 착지(MagLev 14kg 한계 우회) + 직결 2상 ATC로 고밀도 발열을 분산 제어.',
        effects: ['풋프린트 -45%', '트레이 열팽창 국소화', '하중·열 완전 격리'],
        challenge: 'SmCo 내열 자석(80~120°C+ 감자 방지), 하드스톱 ±5µm 반복 착지 및 고밀도 SI 임피던스 정합',
        terms: [
          { term: '6-DOF MagLev', meaning: '6자유도(X·Y·Z·롤·피치·요) 무접촉 자기부상 평면 이송' },
          { term: '키네마틱 하드스톱', meaning: '가압 직전 캐리어가 착지해 55kN 하중을 프레임으로 전달하는 기계 정지좌' },
          { term: 'SmCo 자석', meaning: '사마륨-코발트 초내열 영구자석(150°C+ 감자 방지)' },
        ],
        sources: ['Beckhoff XPlanar / B&R ACOPOS 6D 공식 데이터시트', 'Jansen et al. (IEEE T-Mag 2007 / T-IE 2012)', 'TFE COK KR101794775B1'],
      },
      {
        horizon: 'moonshot',
        title: '2,048P+ Strip/KGD 초병렬 + MBIST/DFT 저핀수 테스트 & AI Lights-Out 셀',
        principle:
          '장시간 NAND/AI 메모리 테스트의 ATE 핀 채널 비용 벽을 넘기 위해 칩 내장 MBIST/DFT 저핀수(Low-Pin-Count) 병렬 프로토콜과 Strip/KGD(Known Good Die) 일괄 캐리어를 결합, 2,048P+ 초병렬과 SEMI E79 OEE 93~95% 자율 팹 실현.',
        effects: ['2,048P+ Strip/KGD 확장', 'MBIST/DFT 핀 비용 절감', 'SEMI E79 OEE 94%'],
        challenge: 'DRAM/NAND 고속 AC 타이밍 커버리지와 저핀수 DFT 간 테스트 품질 트레이드오프 및 Strip 평탄도 제어',
        terms: [
          { term: 'KGD', meaning: 'Known Good Die, 패키징·적층 전 양품 검증된 개별 다이(HBM 핵심)' },
          { term: 'MBIST / DFT', meaning: '칩 내장 메모리 자가진단 회로·저핀수 테스트 설계' },
          { term: 'SEMI E79 OEE', meaning: '가동률×성능×수율의 반도체 설비 종합효율 국제표준' },
        ],
        sources: ['Techwing Cube Prober (256P HBM KGD)', 'SEMI E10 / E79 Standards', 'Advantest M5241 HM360 예지보전'],
      },
    ],
  },

  thermal: {
    kicker: 'PILLAR 01 · ZERO-CHAMBER CHILLER+TEC & TWO-PHASE MICROCHANNEL',
    title: '무챔버 초고속 열제어 — 액체 칠러(베이스)+TEC(트림) · 2상 마이크로채널 · 노출다이 레이저',
    painPoint:
      '강제 대류 챔버는 120~300초 소크(8단 버퍼로 정상상태 지연은 숨기나 풋프린트 7.4m²·온도 전환 25~45분·LN₂ 20~50 L/hr 소모)와 개별 칩 자가발열 실시간 추종 한계가 뚜렷함.',
    breakthrough:
      '상부 프리칠드 액체 칠러가 큰 온도 대역(-30°C/+100°C)과 대용량 발열을 맡고, 하부 다단 TEC가 칩별 ±10~20°C만 밀리초 정밀트림(±0.3~0.5°C)해 단독 TEC COP 붕괴와 대형 대류 챔버·LN₂ 소모를 동시 해결.',
    kpis: [
      { label: '온도 전환 시간', value: '3~8분', delta: '25~45분 → 85% 단축', tone: 'good' },
      { label: '패키지 Tj 램프', value: '10~25°C/s', delta: '헤드 단품 >100°C/s', tone: 'good' },
      { label: '칩당 온도 정밀도', value: '±0.3~0.5°C', delta: '온다이 TSD 폐루프', tone: 'cyan' },
      { label: 'LN₂ / 공조 전력', value: '-55%', delta: '저-GWP 폐루프 칠러', tone: 'violet' },
    ],
    cards: [
      {
        horizon: 'short',
        title: '프리칠드 액체 칠러(큰 온도 베이스) + 다단 펠티어 TEC(칩별 ±0.3°C 정밀트림) 2층 직결 헤드',
        principle:
          '상부 프리칠드 액체 유로가 큰 온도 대역(-30°C/+100°C)과 대용량 발열을 통째로 맡고, 하부 칩 접촉 끝단의 초박형 TEC가 나머지 ±10~20°C만 밀리초 단위로 미세 보정해 단독 TEC의 효율(COP 0.08~0.20) 붕괴와 대형 대류 챔버·LN₂ 소모를 동시 해결.',
        effects: ['온도 정밀도 ±0.3~0.5°C', 'Tj 램프 10~25°C/s', 'LN₂ 소비 -55%'],
        challenge: '건조 접촉 열저항(R_TIM 0.15~2.0 cm²K/W) 편차 저감 및 노점 -70~-80°C 국부 결로 차단 Dry-Air 커튼',
        terms: [
          { term: 'TEC', meaning: 'Thermoelectric Cooler, 전류 방향에 따라 냉각·가열하는 펠티어 열전소자' },
          { term: 'COP', meaning: '성능계수(소비전력 대비 냉각열량; 상온→-40°C 단독 TEC는 0.08~0.20 급락)' },
          { term: 'TSD', meaning: 'Thermal Sense Diode, 메모리 칩 내부 접합온도(Tj)를 직접 읽는 다이오드' },
        ],
        sources: ['Cohu T-Core / T-Core X (800W~6kW)', 'Advantest M4841 ATC 2.0', 'Hon. Precision ATC5.3 (LN₂-Free)', 'Ferrotec Bi₂Te₃ Curves'],
      },
      {
        horizon: 'mid',
        title: '2상 마이크로채널(Two-Phase Micro-Channel) 직결 액티브 ATC',
        principle:
          '푸셔 내부 미세유로 비등 열전달(IEEE T-CPMT/ITherm 526~1,000 W/cm² 검증)로 512P DDR5/LPDDR5X(0.5~3 W/DUT) 자가발열을 완전 보상하고, 32~64P HBM3E/HBM4(10~40 W/stack) 고발열 스파이크를 밀리초 단위로 흡수.',
        effects: ['DDR5 512P 0.5~3W 완전보상', 'HBM 10~40W/stack 대응', '풋프린트 -45%'],
        challenge: '다채널 512P 배열의 Ledinegg 2상 유량 불균일(Maldistribution) 억제 및 고속 Z-스트로크 내압 씰링',
        terms: [
          { term: '2상 ATC', meaning: '액체 냉매가 미세유로에서 기화(비등 잠열)하며 초고열유속을 흡수하는 능동 열제어' },
          { term: 'R_TIM', meaning: '푸셔와 칩 표면 간 건조 접촉 열저항(0.15~2.0 cm²K/W)' },
        ],
        sources: ['Hou et al. (IEEE T-CPMT, 526 W/cm²)', 'Jung & Goodson (Stanford, IEEE ITherm/ECTC 1 kW/cm²)', 'TNO IN-IHS (0.045 K/W)', 'Pfahnl et al. (IEEE T-CPMT 1998)'],
      },
      {
        horizon: 'moonshot',
        title: '노출 다이(Exposed-Die) 808–980nm 레이저 가열 + 폐루프 2상 극저온 칠러',
        principle:
          '카본블랙 EMC 몰드는 NIR 투과율 ≈ 0%이고 실리콘은 >1100nm를 투과하므로, 808–980nm 흡수형 레이저 급속 가열(0.5~1.5s)은 Exposed-Die HBM·SoC 전용으로 적용하고 EMC 몰드 패키지는 전도형 2상 ATC·저-GWP 칠러(-55°C)로 분리 운영.',
        effects: ['Exposed-Die Tj 0.5~1.5s', 'EMC/Bare-Die 물리 분리', '저-GWP HFO 폐루프'],
        challenge: '자기열량(Magnetocaloric) -60°C 냉각은 다합금 AMR 회전 유체 루프가 필요한 TRL 2–3 탐색 연구단계(무진동 고체 소자 아님)',
        terms: [
          { term: 'EMC', meaning: 'Epoxy Mold Compound, 카본블랙 포함 검은 반도체 봉지재(NIR 투과율 ≈ 0%)' },
          { term: 'AMR (자기열량)', meaning: 'Active Magnetic Regenerator, 다합금 자성체+회전 유체 루프 극저온 냉각(TRL 2–3)' },
        ],
        sources: ['Optica Silicon Bandgap (1107nm) & EMC IR Opacity', 'Hon. Precision ATC5.3 (-55~+175°C)', 'MDPI / IEA HPT Magnetocaloric Reviews'],
      },
    ],
  },

  contact: {
    kicker: 'PILLAR 02 · 512P HIGH-FORCE PRESS, ISC RUBBER vs POGO & SPLIT-ROLE CONTACT',
    title: '512P 컨택 난제 해결 — 30~60kN 다구역 피에조 · ISC 러버/포고 맞춤 세정 · 신호/전원 역할분담 컨택',
    painPoint:
      '512P 동시 압착은 ISC 실리콘 러버(10~25gf/ball)부터 포고핀(20~40gf/pin)까지 6.2~55.4 kN에 달해 JEDEC 워페이지(>0.08mm) 오불량(False-Fail)과 소켓 오염·마모 정지가 막대.',
    breakthrough:
      '30~60 kN 매크로 서보프레스 + 16~32구역 피에조 액티브 레벨링으로 TFE 플로팅 인서트·ISC 러버/포고 공면도를 확보하고, 소켓 타입별 맞춤 자동 세정(포고 선별 레이저 / 러버 비연마 패드+AOI)으로 무정지 컨택 실현.',
    kpis: [
      { label: '512P 가압 용량', value: '6.2~55.4kN', delta: 'ISC 10~25gf · 포고 20~40gf', tone: 'good' },
      { label: 'False-Fail 복구', value: '-70~80%', delta: '과검출 0.4~0.8%p 회수', tone: 'good' },
      { label: '맞춤 세정 다운타임', value: '-85%', delta: '포고 0.5~2s 레이저 · 러버 패드', tone: 'cyan' },
      { label: '하중 균일도', value: '±0.5%', delta: '16~32구역 피에조 + FBG', tone: 'violet' },
    ],
    cards: [
      {
        horizon: 'short',
        title: '30~60 kN 매크로 서보프레스 + 16~32구역 피에조 액티브 레벨링 + CRES AI',
        principle:
          '소형 VCM은 1~5 N 한계로 칩당 25~62 N 압착이 불가하므로, 30~60 kN 매크로 서보프레스(하드스톱 착지) 위에 16~32구역 피에조 레벨링과 FBG 광섬유·CRES AI를 결합해 ISC 실리콘 러버(iSC, 스트로크 0.10~0.25mm)와 TFE 6층 인서트 공면도를 ±0.5%로 균일화.',
        effects: ['하중 편차 ±0.5%', 'ISC 러버 저하중(-35%) 시너지', 'BGA 크랙·워페이지 억제'],
        challenge: '고온(+150°C) 16~32구역 피에조 열드리프트 보상 및 512P 사이트별 접촉저항(CRES) 실시간 ATE 연계',
        terms: [
          { term: 'ISC iSC / iSP', meaning: 'iSC=자장배향 Ni/Au 실리콘 러버 소켓(저하중·무손상), iSP=금속 스프링 포고핀' },
          { term: 'CRES', meaning: 'Contact Resistance, 소켓-솔더볼 접촉저항(산화·오염 시 상승→오불량 유발)' },
          { term: 'FBG 광섬유', meaning: 'Fiber Bragg Grating, 고온·EMI에 강한 광학 변형률/하중 분포 센서' },
        ],
        sources: ['ISC iSC 특허 KR101366171B1 · CN104884964A', 'TFE 6층 COK KR101794775B1 · WO2025211526A1', 'JEDEC JESD22-B112 / JEITA ED-7306'],
      },
      {
        horizon: 'mid',
        title: '소켓 타입별 맞춤 자동 세정 — 포고(iSP) CRES 0.5~2s 레이저 / 러버(iSC) 비연마 클리닝·AOI',
        principle:
          '금속 포고핀(iSP)은 유휴 교대 시 CRES AI 이상 사이트만 0.5~2s 선별 UV 레이저 세정(전체 512P 10~25s)을 수행하고, 실리콘 탄성체 기반 ISC 러버 소켓(iSC)은 레이저 열손상 방지를 위해 비연마 점착/마이크로브러시 자동 클리닝 + 패드 손상 광학 AOI + 모듈 퀵스왑으로 이원화.',
        effects: ['포고 이상 핀 0.5~2s 레이저', 'ISC 러버 열손상 0 · 수명 +2×', '세정 다운타임 -85%'],
        challenge: '포고 Au 도금 보존 레이저 플루언스 제어 및 ISC 러버 시트 국부 마모 시 단일 사이트 신속 교체 카트리지화',
        terms: [
          { term: '선별 레이저 세정', meaning: '52k~161k핀 전체 대신 CRES 이상 소켓만 0.5~2초 펄스 레이저로 산화물 제거' },
          { term: '비연마 클리닝', meaning: '실리콘 러버 탄성체 손상 없이 점착 시트·CO₂ 눈으로 산화 분진만 제거' },
        ],
        sources: ['Lee, Kim & Amkor (BiTS 2015, 300-cycle Laser vs Brush)', 'TestConX "Package Test is a Dirty Business"', 'ISC iSC-WiDER / WO2024025237A1'],
      },
      {
        horizon: 'moonshot',
        title: '고속 데이터(비접촉 RF/코일) + 전원·DC 검사(초저하중 ISC 물리접점) 역할분담 컨택',
        principle:
          '100% 비접촉 테스트는 BGA 솔더볼 DC Open/Short·µA 누설검사 및 512P 대용량 전력 공급이 물리적으로 불가(Kuroda/Miura ISSCC: 10~30µm 공극·온다이 코일 필요)하므로, 고속 데이터 I/O(32Gbps+)만 비접촉 RF/코일로 분리하고 소수 초저하중 ISC 물리접점에 전원·DC 검사를 맡겨 총 압착 하중을 1/5 미만으로 절감.',
        effects: ['압착 하중 <1/5 절감', '고속 I/O 32Gbps+ SI 확보', 'BGA DC Open/Short 신뢰성 유지'],
        challenge: '메모리 칩 내부 초소형 DfT 인덕티브/광 커플러 표준화 및 패키지 몰드 두께(10~30µm) 공극 제약 극복',
        terms: [
          { term: '유도결합(Inductive)', meaning: '물리 접촉 없이 10~30µm 공극 너머 온다이 미세 코일 간 자기장으로 신호 전송' },
          { term: 'SI (신호무결성)', meaning: 'Signal Integrity, 10~224Gbps 초고속 전송 시 반사·손실·크로스토크 억제 성능' },
        ],
        sources: ['Miura & Kuroda (IEEE ISSCC 2006 / JSSC 2007)', 'Yoshida & Kuroda (IEEE ISSCC 2009)', 'Smiths DaVinci Gen V (>84 GHz) · ISC WiDER-Coax (224 Gbps)'],
      },
    ],
  },

  loadunload: {
    kicker: 'PILLAR 03 · ZERO-PENALTY 3BIN MAGLEV & 128CH PIEZO-VACUUM ARRAY',
    title: '로딩·언로딩 병목 돌파 — 6-DOF MagLev 3BIN 자동분기 · 64~128ch 피에조 진공 어레이',
    painPoint:
      '32-노즐 갱피커는 3BIN(양품 95%) 조건에서 1회 흡착 블록에 비양품이 섞일 확률이 1-0.95³²=80.6%에 달해 2~3개 스토커를 다중 방문하며 UPH가 -27.5%(40k→29k) 급감.',
    breakthrough:
      '6-DOF MagLev 미니 팔레트가 이동 중 스스로 BIN1/2/3로 자율 분기해 3BIN 손실을 0%로 없애고, FBGA ESD/탈락 위험이 없는 64~128ch 0.4ms 피에조 마이크로밸브 가변피치 진공 어레이를 결합.',
    kpis: [
      { label: '3BIN 분류 손실', value: '0%', delta: '갱피커 -27.5% 완전 해소', tone: 'good' },
      { label: '병렬 피에조 진공', value: '64~128ch', delta: '0.4ms 밸브 · 가변 피치', tone: 'good' },
      { label: '비전 정렬 정지', value: '0초', delta: 'On-the-Fly 200fps', tone: 'cyan' },
      { label: '실효 UPEH 목표', value: '85~95k+', delta: 'Dual 512P (단일 42~65k)', tone: 'violet' },
    ],
    cards: [
      {
        horizon: 'short',
        title: '무정차 3D 비전 + 고속 리니어 피커 일체형 (On-the-Fly 200fps · 코어리스)',
        principle:
          '정지(Stop-and-Shoot) 정렬을 제거하고 칩 이송 중 200fps 3D 라인레이저로 ΔX·ΔY·Δθ·볼 공면도를 동시 계측하며, 듀얼 언로더(UL-1/UL-2) 병렬 분배로 3BIN 손실을 5% 미만으로 축소.',
        effects: ['비전 정지시간 0초', '3BIN 손실 < 5%', '로딩 사이클 -30%'],
        challenge: '고속 주행(2~3 m/s) 중 모션 블러 없는 ±5µm 광학 캘리브레이션 및 3D 포인트클라우드 실시간 연산',
        terms: [
          { term: '3BIN 손실', meaning: '양품·재검·불량 혼재 시 갱피커가 여러 스토커를 추가 왕복하며 생기는 UPH 하락(-27.5%)' },
          { term: '코어리스 리니어', meaning: '철심이 없어 코깅·백래시 0, 5m/s·5G 초고속 가감속이 가능한 직선 모터' },
        ],
        sources: ['SEMES STH-5800 (29k@3BIN) vs STH-5700F (40k@1BIN)', 'Advantest M5241 / Techwing TW350 (46k)', 'Yaskawa SGLGW / Keyence LJ-X8000'],
      },
      {
        horizon: 'mid',
        title: '6-DOF MagLev 군집(Swarm) 자동 BIN 분기 + 키네마틱 하드스톱 착지',
        principle:
          'Beckhoff XPlanar / ACOPOS 6D급(2~3 m/s, 2g, ±5µm, 0.4~14 kg) 미니 팔레트가 테스트 직후 PASS(녹색)·RETEST(황색 루프)·FAIL(적색)로 자율 분기해 3BIN 다중 방문 손실(-27.5%)을 0%로 완전 제거 (컨택 시 하드스톱 착지).',
        effects: ['3BIN UPH 손실 0%', '재검(Retest) 즉시 루프백', '무마모·파티클 제로'],
        challenge: '고정자 타일 발열(15~50 W/셔틀) 수랭 냉각, 다수 셔틀 충돌 회피 제어 및 테스트존 열차폐 설계',
        terms: [
          { term: 'Halbach 배열', meaning: '한쪽 면으로 자기장을 집중시켜 부상력·추력을 극대화하는 영구자석 배열' },
          { term: '3BIN 루프백', meaning: '재검(BIN2) 칩을 언로드 없이 평면 데크 위에서 테스트 존으로 즉시 재순환' },
        ],
        sources: ['Kim, Trumper & Lang (IEEE T-IA 1998)', 'Compter (Prec. Eng. 2004)', 'Beckhoff XPlanar & B&R ACOPOS 6D 공식 사양'],
      },
      {
        horizon: 'moonshot',
        title: '64~128ch 피에조 마이크로밸브 가변피치 초고속 진공 어레이 (vs PDMS/ESC)',
        principle:
          '마이크로 LED용 PDMS 스탬프는 거칠고 무거운(0.2~0.5g) FBGA에서 탈락하며, 정전 척(ESC, 500~2000V)은 DRAM의 250~500V CDM ESD 파괴 위험과 피치 변환 불가가 치명적이므로, 노즐 팁 0.4ms 피에조 밸브 기반 64~128ch 가변피치 진공 어레이로 안전하게 병렬 고속화.',
        effects: ['CDM ESD 리스크 0', '단일 512P 42~65k UPH', '듀얼 셀 85~110k UPH'],
        challenge: '128채널 독립 노즐 Z-컴플라이언스·가변피치 캠 경량화 및 고객/테스트 트레이 간 고속 동기화',
        terms: [
          { term: 'CDM ESD', meaning: 'Charged Device Model 정전기 파괴(DRAM 250~500V 한계→고전압 ESC 위험)' },
          { term: 'PDMS μTP', meaning: '마이크로 LED용 점착 스탬프 전사(0.2~0.5g 패키지 FBGA에는 탈락 한계)' },
        ],
        sources: ['JEDEC JS-002 (CDM ESD Standard)', 'SMC VQ100 / Piezo Micro-Valve Physics', 'Advantest US9776334 (Auto Variable-Pitch)'],
      },
    ],
  },

  vision: {
    kicker: 'PILLAR 04 · END-TO-END CLOSED-LOOP VISION & OPTICAL AI (IEEE / SPIE AUDITED)',
    title: '비전·광학 AI 신경망 — 로더 OTF·DVS(1µs) · 언로더 BGA 접촉흔(Witness Mark) 소켓 역추적 AI',
    painPoint:
      '현행 M6242는 로딩 비전 미탑재(기계식 Set Plate COK 의존), STH-5800은 셋업 오토티칭 전용으로 양산 중 >80µm 휨 패키지 유입·소켓 편심 마모·BIN 혼입을 선제 차단 불가.',
    breakthrough:
      '로더 무정차 OTF·3D DFP 워페이지 사전차단 → 테스트존 4점 Invar 열드리프트 자동보정 → 언로더 BGA 접촉흔(20–60µm) 역추적 AI로 512P 전체를 닫힌 광학 폐루프로 통합.',
    kpis: [
      { label: '로더 OTF 정렬', value: '±3~5µm', delta: '-0.32s · Set Plate 제거', tone: 'good' },
      { label: '워페이지 사전차단', value: '>80µm', delta: 'DFP/블루레이저 1µm Z', tone: 'cyan' },
      { label: 'BGA 접촉흔 역추적', value: '20~60µm', delta: '512P 편심·마모 폐루프', tone: 'violet' },
      { label: 'DVS · Edge NPU', value: '1µs / <4ms', delta: '0 ppm BIN 혼입 감사', tone: 'good' },
    ],
    cards: [
      {
        horizon: 'short',
        title: '로더 무정차 OTF 멀티칩 비전 + 3D DFP/블루레이저 워페이지 차단 + 언로더 2D DPM·포켓 감사',
        principle:
          '엔코더 동기 1~2.5µs 스트로브 CXP-12(IMX530) OTF 비전으로 기계식 Set Plate COK를 제거(-0.32s)하고, 다방향 DFP/64kHz 블루레이저(1µm Z)로 >80µm 휜 패키지를 소켓 진입 전 차단하며 4~8레인 병렬 광학 브리지로 언로더 2D DPM·3D 포켓 안착 Zero-Mixup 감사 수행.',
        effects: ['Set Plate COK 제거 (-0.32s)', '>80µm 휨 소켓 손상 사전차단', '0 ppm BIN 혼입 감사'],
        challenge: 'SAC305 볼 경면 반사(Specular Glare) 억제를 위한 다방향 조명·교차 편광 및 4~8레인 병렬 광학 캘리브레이션',
        terms: [
          { term: 'OTF 비전', meaning: 'On-the-Fly, 칩을 세우지 않고 2~4m/s 비행 중 1~2.5µs 스트로브로 촬상·정렬' },
          { term: 'DFP 3D', meaning: 'Digital Fringe Projection, 위상 격자 투영으로 BGA 볼 높이·휨을 1µm급 계측' },
          { term: '2D DPM', meaning: 'Direct Part Marking, 칩 표면에 레이저 각인된 2D 데이터매트릭스 추적 코드' },
        ],
        sources: ['Song Zhang (Opt. Lasers Eng. 2010/2018)', 'Basler boost CXP-12 (IMX530)', 'Keyence LJ-X8000 (64kHz)', 'Cohu 3D Flex® / Neon (45k–50k UPH)'],
      },
      {
        horizon: 'mid',
        title: '언로더 BGA 접촉흔(Witness Mark) → 512P 소켓 역추적 폐루프 AI + In-Situ 광학 + Invar 열보정',
        principle:
          '언로더에서 BGA 볼당 20~60µm 접촉흔 편심·면적 기울기를 Site_ID[1..512]로 역매핑해 수율 저하 전에 16~32구역 피에조 레벨링과 소켓 맞춤 세정을 자동 트리거하고, 4점 Invar-36 피듀셜로 -55↔+150°C CTE 드리프트(180~2,100µm)를 실시간 보정.',
        effects: ['False-Fail -65~80%', '소켓 수명 1.8~2.5× 연장', '수동 열티칭 0분'],
        challenge: '고속(5µm/px) 접촉흔 계측 시 서브마이크로초 스트로브 광량 확보 및 저온(-55°C) 가열 석영 광학창 김서림 차단',
        terms: [
          { term: 'Witness Mark', meaning: '테스트 소켓 접촉 시 BGA 솔더볼에 남는 20~60µm 미세 접촉흔(편심·마모 지표)' },
          { term: 'Invar-36', meaning: '열팽창계수(CTE)가 1.2 ppm/K로 극히 낮은 철-니켈 합금 기준 타깃 소재' },
          { term: 'WLI (샘플링)', meaning: '백색광 간섭계(0.01~0.1µm Z); 전수 인라인은 느려 1~5% 정밀 검증에 활용' },
        ],
        sources: ['TestConX / Johnstech Witness-Mark Studies', 'IEEE SWTest Scrub-Mark & Thermal Drift', 'WO2012173285A1 (Post-Contact Vision)', 'Gao et al. (IEEE TIM 2025/2026)'],
      },
      {
        horizon: 'moonshot',
        title: '뉴로모픽 이벤트 카메라(DVS, IMX636 1µs) 고속 슬립 예지 + 멀티모달 6면·SWIR·LWIR Edge NPU(<4ms)',
        principle:
          '1µs 타임스탬프·>120dB HDR 이벤트 센서(Sony-Prophesee IMX636)를 프레임 카메라와 융합해 4m/s 비행 중 노즐 미세 슬립·진동 잼 전조를 <100µs 내 포착하고, TensorRT Edge NPU(<4ms)로 6면 5µm 외관·Exposed-Die HBM SWIR(1µm 내부 크랙)·LWIR 열화상 박리를 통합 판정.',
        effects: ['1µs 블러프리 슬립·잼 예지', 'Edge NPU <4ms 멀티태스크', 'Bare-Die SWIR 1µm 크랙 검출'],
        challenge: 'DVS는 정적 절대 치수 계측 불가(프레임 CMOS 융합 필수) 및 SWIR은 카본블랙 EMC 투과 불가(Bare-Die/HBM 전용)',
        terms: [
          { term: 'DVS 이벤트캠', meaning: 'Dynamic Vision Sensor, 프레임 없이 밝기 변화만 1µs 단위로 포착(모션블러 0)' },
          { term: 'SWIR / LWIR', meaning: 'SWIR(1150~1550nm)=Bare-Die 실리콘 투과 크랙검사, LWIR(8~14µm)=열화상 박리검사' },
        ],
        sources: ['Finateu et al. (Sony-Prophesee IMX636, IEEE ISSCC 2020)', 'Gallego et al. (IEEE TPAMI 2022)', 'Cohu Aquilae™ HR/IR', 'Teledyne FLIR A8580-SLS & YOLO11 Edge'],
      },
    ],
  },
};

const COMPARISON_ROWS = [
  {
    metric: '열제어 아키텍처',
    m6242p: '강제 대류 8단 소크/디소크 (-55~125°C)',
    sth5800: '광대역 대류 챔버 (-60~160°C · LN₂)',
    hyper: '무챔버 액체 칠러(베이스)+TEC(정밀트림) · 2상 마이크로채널 ATC',
  },
  {
    metric: '온도 전환 / 정밀도',
    m6242p: '전환 30~45분 / ±1.5°C (대류)',
    sth5800: '전환 25~40분 / ±1.0~1.5°C',
    hyper: '전환 3~8분 / ±0.5°C (온다이 TSD 폐루프 · 10~25°C/s)',
  },
  {
    metric: '512P 컨택 · 소켓',
    m6242p: '수평 일괄 푸셔 · ISC iSC 러버/포고 (TFE COK)',
    sth5800: '90° 수직 일괄 푸셔 · ISC iSC 러버/포고 (TFE COK)',
    hyper: '30~60kN 서보 + 16~32구역 피에조 + 하드스톱 + FBG',
  },
  {
    metric: '소켓 세정 전략',
    m6242p: '주기적 생산 정지 + 연마/점착 시트 (15~30분)',
    sth5800: '주기적 정지 + 반자동 시트 세정',
    hyper: '포고(iSP) 0.5~2s 선별 레이저 / 러버(iSC) 비연마 패드+AOI',
  },
  {
    metric: '이송 · 3BIN 분류',
    m6242p: '테스트 트레이 + 듀얼 언로더 UL-1/2',
    sth5800: '테스트 트레이 + 32-피커 (3BIN -27.5%)',
    hyper: '6-DOF MagLev 자율 분기 (3BIN 0%) + 64~128ch 피에조 진공',
  },
  {
    metric: '비전 · 광학 AI',
    m6242p: '기본 비전 없음 (Set Plate · M6245서 0.3mm 도입)',
    sth5800: '셋업·COK 전용 오토티칭 (양산 대기)',
    hyper: '로더 OTF·DFP·DVS(1µs) + 언로더 BGA 접촉흔 폐루프 AI + 2D DPM',
  },
  {
    metric: 'Site Index / OEE',
    m6242p: '3.7s / SEMI E79 OEE ~88~90%',
    sth5800: '5.6s / SEMI E79 OEE ~88~90%',
    hyper: '1.0~1.5s (기계 스왑) / OEE 93~95% · Jam 1/50k',
  },
  {
    metric: '풋프린트 (W×D)',
    m6242p: '3.8 × 1.96 m (7.45 m²)',
    sth5800: '3.6 × 1.90 m (6.84 m²)',
    hyper: '2.4 × 1.60 m (~3.84 m² · -45% 무챔버)',
  },
  {
    metric: 'PARA 확장 · CapEx',
    m6242p: '512P (SEC 20-F 768P) · 1× ATE · 34~38k 실효',
    sth5800: '512P (3BIN 26~29k / 1BIN 40k) · 1× ATE',
    hyper: '512P(1×) → 768P → 1,024P(256P×4·2× ATE) → 2,048P+(Strip/KGD·MBIST)',
  },
];

const COMPETITOR_BENCHMARK_ROWS = [
  {
    vendor: 'Advantest M5241',
    tag: '2025.12 · 2026 Q2 [공식]',
    strengths: '512P · 46k UPH · 수직 도킹 전환 · ±1.0°C · 옵션 ATC · 스크류리스 원터치 · HM360 예지보전',
    gap: '512P 일체형 · 대류/마이크로챔버 · 3BIN P&P 병목',
    isHero: false,
  },
  {
    vendor: 'Techwing TW350 / TW-S7 · Cube Prober',
    tag: '글로벌 1위 [공식/보도]',
    strengths: 'TW350 512P 46k / TW-S7 768P 36.5k (수직 · Jam <1/20k) · Cube Prober 256P HBM KGD 양산',
    gap: '768P 일체형 가압·CTE 벽 · 패키지/KGD 분리',
    isHero: false,
  },
  {
    vendor: 'Mirae M500HT / MH7',
    tag: '512P · 768P [공식]',
    strengths: 'M500HT 512P(±1.0°C) · MH7 768P NAND · 수직 도킹 · 헤드 비전 오토티칭',
    gap: '대류 챔버 · 3BIN 갱피커 · 폐루프 소켓 비전 부재',
    isHero: false,
  },
  {
    vendor: 'Cohu T-Core X / 3D Flex · Hon. ATC5.3',
    tag: 'ATC · AOI 선도 [공식]',
    strengths: '무챔버 6kW / LN₂-Free 냉매 직결 ATC(-55~+175°C) · 45k+ 3D 워페이지 · 5µm 6면 AOI',
    gap: '1~16P 저병렬(SoC/SLT) 또는 단독 외관검사 전용',
    isHero: false,
  },
  {
    vendor: '🚀 Project HYPER-H1',
    tag: '초격차 포지셔닝',
    strengths: '경쟁사 검증 강점 통합 + 1,024P 분할 능동 가압 · MagLev 3BIN 0% · 512P LN₂-Free ATC · 접촉흔 폐루프 AI',
    gap: '단일 경쟁사 미통합 4대 White-Space 선점',
    isHero: true,
  },
];

const WHITE_SPACE_PILLS = [
  {
    num: '01',
    title: '1,024P 분할 능동 가압',
    desc: 'TW-S7·MH7 768P 일체형 벽 돌파 (256P×4 + 하드스톱 → 2,048P KGD)',
    tone: 'violet',
  },
  {
    num: '02',
    title: 'MagLev 3BIN 손실 0%',
    desc: 'M5241·TW350 46k(1BIN) 천장 돌파 · 3BIN 다중정차 완전 제거',
    tone: 'emerald',
  },
  {
    num: '03',
    title: '512P급 LN₂-Free 직결 ATC',
    desc: 'Cohu·Hon. 1~16P Direct ATC를 512P 메모리 스케일로 최초 확장',
    tone: 'amber',
  },
  {
    num: '04',
    title: '접촉·패드 폐루프 광학 AI',
    desc: 'Cohu 3D/IR급 비전 + BGA 접촉흔 → 512P 소켓 피에조·레이저 자동 제어',
    tone: 'cyan',
  },
];

const GLOSSARY_CATEGORIES = [
  { key: 'all', label: '전체 (26)' },
  { key: 'thermal', label: '🔥 열제어' },
  { key: 'contact', label: '⚡ 컨택·소켓·트레이' },
  { key: 'motion', label: '🚀 이송·PARA·표준' },
  { key: 'vision', label: '👁️ 비전·광학 AI' },
  { key: 'comp', label: '🌐 경쟁사' },
];

const MASTER_GLOSSARY = [
  // 열제어 (6)
  { cat: 'thermal', term: 'TEC (펠티어 열전소자)', meaning: '전류 방향에 따라 한쪽 면을 냉각·가열하는 고체 열전소자(Bi₂Te₃).', source: 'Ferrotec Bi₂Te₃ Curves · Advantest US20080106293' },
  { cat: 'thermal', term: 'COP (성능계수)', meaning: '투입 전력 대비 이동 열량 비율. 상온→-40°C 단독 TEC는 0.08~0.20으로 급락해 프리칠드 루프 필수.', source: 'Ferrotec Cascade TEC · deep-audit-papers-physics.md' },
  { cat: 'thermal', term: '2-Phase ATC (2상 직결 열제어)', meaning: '미세유로 내부 냉매가 액체→기체로 비등(잠열)하며 526~1,000 W/cm² 고열을 즉각 흡수하는 직결 열제어.', source: 'Hou et al. (IEEE T-CPMT) · Jung/Goodson (IEEE ITherm/ECTC) · TNO' },
  { cat: 'thermal', term: 'TSD (Thermal Sense Diode)', meaning: '반도체 다이 내부에 내장돼 실제 접합온도(Tj)를 밀리초 단위로 측정하는 온도 다이오드.', source: 'Cohu T-Core · Advantest M4841 ATC 2.0 · Chroma 3260' },
  { cat: 'thermal', term: 'EMC (에폭시 몰드 컴파운드)', meaning: '실리카+카본블랙으로 칩을 감싼 검은 패키지 외장. NIR 투과율≈0%라 레이저 직접 가열 불가.', source: 'EMC Optical Properties · JEDEC JEP95' },
  { cat: 'thermal', term: 'AMR (자기열량 냉각)', meaning: 'Active Magnetic Regenerator. 다합금 자성체+회전 유체 루프 기반 무냉매 극저온 연구 기술(TRL 2–3).', source: 'MDPI / IEA HPT Magnetocaloric Refrigeration Reviews' },

  // 컨택·소켓·트레이 (6)
  { cat: 'contact', term: 'ISC iSC / iSP 소켓', meaning: 'iSC=자장배향 Ni/Au 실리콘 러버 소켓(10~25gf·무손상·메모리 주력), iSP=금속 스프링 포고핀 소켓.', source: 'ISC 공식(isc21.kr) · KR101366171B1 · CN104884964A · WO2024025237A1' },
  { cat: 'contact', term: 'TFE 6층 인서트 COK', meaning: 'Al 프레임·지지필름·금속링·PEEK 플로팅 인서트·매립 후크래치·오프너로 구성된 파인피치 테스트 트레이.', source: 'TFE 공식(tfe.co.kr) · KR101794775B1 · WO2025211526A1' },
  { cat: 'contact', term: 'CRES (접촉저항)', meaning: 'Contact Resistance(mΩ). 소켓 핀 산화·플럭스 오염 시 상승해 정상 칩을 불량(False-Fail)으로 오판.', source: 'TestConX (BiTS) "Package Test is a Dirty Business" · Lee/Amkor (2015)' },
  { cat: 'contact', term: 'FBG 광섬유 센서', meaning: 'Fiber Bragg Grating. 광섬유 내 빛 파장 변화로 고온(+150°C)·강EMI 환경에서도 다점 하중을 계측.', source: 'Optical Force Sensing · 16–32 Zone Piezo Leveling' },
  { cat: 'contact', term: '키네마틱 하드스톱', meaning: 'MagLev 부상력 한계(≤14kg)를 우회하기 위해 가압 직전 캐리어가 정밀 착지해 55kN 하중을 프레임으로 바이패스하는 정지좌.', source: 'Beckhoff XPlanar / B&R ACOPOS 6D Payload Limits vs 512P Press' },
  { cat: 'contact', term: '유도결합 비접촉 테스트', meaning: '10~30µm 초근접 공극 너머 온다이 코일 간 자기장으로 고속 I/O 전송(DC Open/Short는 물리 핀 필수).', source: 'Miura & Kuroda (IEEE ISSCC 2006/2009 · JSSC 2007)' },

  // 이송·PARA·표준 (6)
  { cat: 'motion', term: '6-DOF MagLev (자기부상)', meaning: '평면 전자기 코일 데크 위에서 캐리어가 6자유도로 무접촉·무파티클 비행하며 BIN별로 자율 분기.', source: 'Kim/Trumper/Lang (IEEE T-IA 1998) · Jansen (IEEE T-IE 2012) · XPlanar' },
  { cat: 'motion', term: 'SmCo 내열 자석', meaning: '사마륨-코발트 영구자석. 일반 NdFeB가 80~120°C에서 자력을 잃는(감자) 문제를 150°C+까지 해결.', source: 'High-Temp Halbach Array MagLev Thermal Shielding' },
  { cat: 'motion', term: 'CDM ESD (정전기 파괴)', meaning: 'Charged Device Model. 칩 자체 대전 방전 규격(DRAM 250~500V 한계)으로 고전압 정전척(ESC) 사용 제약.', source: 'JEDEC JS-002 Standard' },
  { cat: 'motion', term: 'MBIST / DFT', meaning: 'Memory Built-In Self-Test / Design for Test. 칩 내부 자가진단으로 ATE 핀 수를 줄여 2,048P+ 확장 가능.', source: 'IEEE High-Parallel Memory DFT / Strip & KGD Testing' },
  { cat: 'motion', term: 'KGD (Known Good Die)', meaning: '패키징 또는 HBM 적층 전에 다이 레벨에서 전기·열 검증을 완료한 양품 베어 다이.', source: 'Techwing Cube Prober (256P HBM KGD, TheElec)' },
  { cat: 'motion', term: 'SEMI E79 OEE & TRL', meaning: 'OEE=설비 종합효율(가동률×성능×수율), TRL 1~9=기술 성숙도 등급(TRL 8~9 즉시 양산, 3~5 선행 R&D).', source: 'SEMI E10 / E79 Standards · NASA/ISO 16290 TRL' },

  // 비전·광학 AI (6)
  { cat: 'vision', term: 'OTF 비전 (On-the-Fly)', meaning: '이송 헤드를 멈추지 않고 2~4m/s 이동 중 1~2.5µs 스트로브로 촬상·정렬해 기계식 Set Plate COK를 제거.', source: 'IEEE T-ASE Flying Vision · Basler boost CXP-12 (Sony IMX530)' },
  { cat: 'vision', term: 'DVS (뉴로모픽 이벤트캠)', meaning: 'Dynamic Vision Sensor. 프레임 대신 픽셀 밝기 변화만 1µs 단위 출력(>120dB HDR, 모션블러 0).', source: 'Finateu et al. (Sony-Prophesee IMX636, IEEE ISSCC 2020) · Gallego (TPAMI 2022)' },
  { cat: 'vision', term: 'DFP 3D / WLI', meaning: 'DFP=위상 격자 투영 고속 인라인 3D 워페이지 계측(1µm Z), WLI=백색광 간섭계(0.01µm, 1~5% 샘플링용).', source: 'Song Zhang (Opt. Lasers Eng. 2010/2018) · Cohu 3D Flex® · SPIE' },
  { cat: 'vision', term: 'Witness Mark (접촉흔)', meaning: '소켓 접촉 후 BGA 솔더볼에 남는 20~60µm 미세 흔적. 편심·면적 역추적으로 512P 소켓 편심·마모를 선제 진단.', source: 'TestConX / Johnstech Witness-Mark · IEEE SWTest · WO2012173285A1' },
  { cat: 'vision', term: 'Invar-36 열보정 타깃', meaning: '열팽창계수가 1.2 ppm/K로 극히 낮은 기준 합금. -55↔+150°C에서 발생하는 180~2,100µm 열드리프트를 광학 보정.', source: 'IEEE SWTest High-Temp Probing · SEMES/Cohu Thermal Auto-Teach' },
  { cat: 'vision', term: '2D DPM · SWIR · LWIR', meaning: 'DPM=칩 레이저 2D 코드(0 ppm 혼입 감사), SWIR=Bare-Die 실리콘 투과 크랙, LWIR=열화상 내부 박리 검사.', source: 'Cohu Aquilae™ HR/IR · Teledyne FLIR A8580-SLS · YOLO11 Edge' },

  // 경쟁사 벤치마크 (2)
  { cat: 'comp', term: 'M5241 · TW-S7 · MH7', meaning: '글로벌 차세대 메모리 핸들러 수직 도킹 삼각편대: Advantest M5241(512P 46k), Techwing TW-S7(768P), Mirae MH7(768P).', source: 'Advantest(2025.12) · Techwing · Mirae 공식 사양' },
  { cat: 'comp', term: 'T-Core X · ATC5.3 · Neon', meaning: '무챔버 직결 ATC(Cohu 6kW, Hon. Precision LN₂-Free 1.6kW) 및 50k UPH 3D/6면 AOI(Cohu Neon) 분야별 정점 모델.', source: 'Cohu · Hon. Precision · Chroma 공식 데이터시트' },
];

const ROADMAP_STAGES = [
  {
    year: '2026 ~ 2027',
    phase: 'PHASE 1 · DROP-IN RETROFIT',
    trl: 'TRL 8–9 · 단기 양산 도입',
    tone: 'short',
    title: '기존 512P 플랫폼 핵심 병목 즉시 제거',
    items: [
      '코어리스 리니어 모터 + On-the-Fly 200fps 비전 + Class AA RTD/IR',
      '30~60 kN 4코너 서보프레스 + 10 kHz 로드셀 · CRES 드리프트 경보',
      'False-Fail 0.8~1.1% 개선 · 실효 UPEH 36k~41k (동일 1× ATE)',
    ],
  },
  {
    year: '2028 ~ 2029',
    phase: 'PHASE 2 · MODULAR ZERO-CHAMBER',
    trl: 'TRL 6–7 · 차세대 시제품/양산 파일럿',
    tone: 'mid',
    title: '기존 ATE 자산 호환 · 차세대 모듈 단계 결합 (768P/1,024P)',
    items: [
      '기존 1× ATE·Hi-Fix·TFE COK 호환 유지 + 액체 칠러(베이스)+TEC(트림) 직결 ATC (전환 3~8분)',
      '6-DOF MagLev 3BIN 자동분기(0% 손실) + BGA 접촉흔 폐루프 AI + 맞춤 소켓 세정',
      '256P×4 / 512P×2 분할 가압 · 1,024P(2× ATE) 82~95k UPEH · 풋프린트 -45%',
    ],
  },
  {
    year: '2030 ~ 2032+',
    phase: 'PHASE 3 · FRONTIER HYPER-H1 CELL',
    trl: 'TRL 3–5 · 프론티어 R&D 아키텍처',
    tone: 'moonshot',
    title: '2,048P+ Strip/KGD · MBIST/DFT · 비접촉 I/O+저하중 DC 역할분담',
    items: [
      '2,048P+ Strip/KGD 모듈러 + MBIST/DFT 저핀수 병렬 (ATE 핀 비용 돌파)',
      '128ch 0.4ms 피에조 진공 + DVS(1µs)·SWIR/LWIR AI + 고속 I/O(비접촉)·DC(저하중 ISC) 역할분담',
      '장시간 NAND/AI 테스트 100k~145k+ UPEH · 풋프린트당 생산성 ~4× 혁신',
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

.icm-apply-future-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 800;
  color: #ffffff;
  background: linear-gradient(135deg, #7c3aed 0%, #9333ea 52%, #0891b2 100%);
  border: 1px solid rgba(196, 181, 253, 0.78);
  box-shadow:
    0 0 18px rgba(147, 51, 234, 0.45),
    0 0 0 1px rgba(56, 189, 248, 0.24) inset;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: transform 0.15s ease, box-shadow 0.16s ease, filter 0.16s ease;
}

.icm-apply-future-btn:hover {
  transform: translateY(-1px);
  filter: brightness(1.1);
  box-shadow:
    0 4px 24px rgba(147, 51, 234, 0.65),
    0 0 14px rgba(56, 189, 248, 0.45);
}

.icm-apply-future-btn:active {
  transform: translateY(0) scale(0.98);
}

.icm-sim-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 6px;
  border-top: 1px solid rgba(148, 163, 184, 0.18);
  flex-wrap: wrap;
}

.icm-sim-footer-note {
  font-size: 11px;
  font-weight: 600;
  color: #cbd5e1;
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
  gap: 5px;
  padding: 7px 14px;
  background: rgba(8, 13, 24, 0.94);
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  overflow-x: auto;
  flex-shrink: 0;
}

.icm-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 9px;
  font-size: 11.6px;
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

/* Intuitive 3-Column A+B Role-Division Strip (Tab 5 Overview) */
.icm-ab-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 11px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(22, 18, 44, 0.9));
  border: 1px solid rgba(56, 189, 248, 0.3);
  flex-shrink: 0;
}

.icm-ab-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.icm-ab-title {
  font-size: 11.2px;
  font-weight: 800;
  color: #e0f2fe;
}

.icm-ab-sub {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 9.4px;
  font-weight: 700;
  color: #94a3b8;
}

.icm-ab-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}

.icm-ab-card {
  padding: 7px 9px;
  border-radius: 8px;
  background: rgba(10, 16, 30, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.2);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.icm-ab-card.tone-amber { border-top: 2.5px solid #f59e0b; }
.icm-ab-card.tone-cyan { border-top: 2.5px solid #38bdf8; }
.icm-ab-card.tone-violet { border-top: 2.5px solid #a855f7; }

.icm-ab-tag {
  font-size: 10px;
  font-weight: 800;
  color: #94a3b8;
}

.icm-ab-combo {
  font-size: 11px;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.3;
}

.icm-ab-why {
  font-size: 10px;
  line-height: 1.34;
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

/* Per-Card Term Definitions & Verified Citations */
.icm-terms-box {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding: 5px 8px;
  border-radius: 7px;
  background: rgba(30, 41, 59, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.18);
}

.icm-term-pill {
  font-size: 10.4px;
  line-height: 1.35;
  color: #cbd5e1;
}

.icm-term-pill strong {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 10px;
  color: #93c5fd;
  background: rgba(59, 130, 246, 0.16);
  border: 1px solid rgba(96, 165, 250, 0.34);
  border-radius: 4px;
  padding: 0.5px 5px;
  margin-right: 4px;
}

.icm-sources-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-size: 10.2px;
  line-height: 1.35;
  color: #94a3b8;
  padding-top: 2px;
}

.icm-sources-tag {
  font-weight: 800;
  color: #7dd3fc;
  white-space: nowrap;
}

/* Master Glossary & Primary Citations Directory (Tab 6) */
.icm-gloss-card {
  border-radius: 10px;
  border: 1px solid rgba(168, 85, 247, 0.32);
  background: rgba(11, 18, 34, 0.94);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.icm-gloss-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  background: linear-gradient(90deg, rgba(88, 28, 135, 0.28), rgba(14, 116, 144, 0.22));
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  flex-wrap: wrap;
}

.icm-gloss-title {
  font-size: 12px;
  font-weight: 800;
  color: #f8fafc;
}

.icm-gloss-filters {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.icm-gloss-btn {
  padding: 2.5px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  color: #94a3b8;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.22);
  cursor: pointer;
  transition: all 0.14s ease;
}

.icm-gloss-btn:hover {
  color: #f8fafc;
  border-color: rgba(168, 85, 247, 0.5);
}

.icm-gloss-btn.is-active {
  color: #ffffff;
  background: rgba(147, 51, 234, 0.38);
  border-color: rgba(192, 132, 252, 0.72);
}

.icm-gloss-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 10.4px;
}

.icm-gloss-table th {
  padding: 6px 8px;
  text-align: left;
  font-weight: 800;
  color: #94a3b8;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}

.icm-gloss-table td {
  padding: 5px 8px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.11);
  color: #cbd5e1;
  line-height: 1.35;
  vertical-align: top;
}

.icm-gloss-table tr:last-child td {
  border-bottom: none;
}

.icm-gloss-term {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-weight: 800;
  color: #93c5fd;
  line-height: 1.28;
}

.icm-gloss-src {
  color: #7dd3fc;
  font-size: 9.8px;
  line-height: 1.3;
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

/* Global Competitor Benchmark & White-Space Matrix */
.icm-bench-card {
  border-radius: 10px;
  border: 1px solid rgba(56, 189, 248, 0.34);
  background: linear-gradient(180deg, rgba(13, 22, 42, 0.95), rgba(10, 16, 32, 0.95));
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.icm-bench-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  background: linear-gradient(90deg, rgba(14, 116, 144, 0.24), rgba(109, 40, 217, 0.26));
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  flex-wrap: wrap;
}

.icm-bench-title {
  font-size: 12px;
  font-weight: 800;
  color: #f8fafc;
}

.icm-bench-sub {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 9.8px;
  font-weight: 700;
  color: #7dd3fc;
}

.icm-bench-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 10.6px;
}

.icm-bench-table th {
  padding: 6px 8px;
  text-align: left;
  font-weight: 800;
  color: #94a3b8;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}

.icm-bench-table td {
  padding: 5.5px 8px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  line-height: 1.35;
  vertical-align: top;
}

.icm-bench-table tr:last-child td {
  border-bottom: none;
}

.icm-bench-table tr.is-hero td {
  background: linear-gradient(90deg, rgba(14, 165, 233, 0.12), rgba(168, 85, 247, 0.16));
  color: #f0f9ff;
  font-weight: 700;
}

.icm-bench-vendor {
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.25;
}

.icm-bench-tag {
  display: inline-block;
  margin-top: 2px;
  padding: 1px 5px;
  border-radius: 4px;
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 9px;
  font-weight: 700;
  color: #7dd3fc;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.3);
}

.icm-bench-table tr.is-hero .icm-bench-tag {
  color: #e9d5ff;
  background: rgba(168, 85, 247, 0.28);
  border-color: rgba(192, 132, 252, 0.6);
}

.icm-bench-gap {
  color: #fca5a5;
  font-size: 10.2px;
}

.icm-bench-table tr.is-hero .icm-bench-gap {
  color: #6ee7b7;
  font-weight: 800;
}

.icm-ws-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding: 8px 10px 9px;
  background: rgba(9, 15, 28, 0.85);
  border-top: 1px solid rgba(148, 163, 184, 0.16);
}

.icm-ws-pill {
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.22);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.icm-ws-pill.tone-violet { border-left: 3px solid #a855f7; }
.icm-ws-pill.tone-emerald { border-left: 3px solid #10b981; }
.icm-ws-pill.tone-amber { border-left: 3px solid #f59e0b; }
.icm-ws-pill.tone-cyan { border-left: 3px solid #22d3ee; }

.icm-ws-top {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10.8px;
  font-weight: 800;
  color: #f8fafc;
}

.icm-ws-num {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 9.5px;
  font-weight: 800;
  color: #38bdf8;
}

.icm-ws-desc {
  font-size: 10px;
  line-height: 1.32;
  color: #94a3b8;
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

@media (max-width: 1340px) {
  .icm-header {
    padding: 9px 14px;
    gap: 8px;
  }
  .icm-title {
    font-size: 14px;
  }
  .icm-temp-label {
    display: none;
  }
  .icm-apply-future-btn {
    padding: 5px 10px;
    font-size: 11.5px;
  }
  .icm-tabs {
    gap: 4px;
    padding: 6px 10px;
  }
  .icm-tab-btn {
    gap: 4px;
    padding: 5px 7px;
    font-size: 10.6px;
  }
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

    // Roadmap interactive calculator & glossary state (40s DRAM baseline)
    this._calcTestTime = 40;
    this._calcHyperPara = 1024;
    this._glossaryCat = 'all';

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
            <button
              type="button"
              class="icm-apply-future-btn"
              data-action="apply-future-main"
              title="메인 3D 설비에 미래 혁신(MagLev · Direct TEC · 능동 푸셔 · AI 3D 비전 · 레이저 도킹) 사양을 즉시 적용하고 본체 보기"
            >
              🚀 3D 본체에 미래 혁신 사양 적용
            </button>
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
                <div class="icm-telemetry-pill">ATC +85°C · MagLev 20 Tiles · Swap 1.2s</div>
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
        if (act === 'apply-future-main') {
          this._applyFutureVisionToMain();
        } else if (act === 'toggle-play') {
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
        return;
      }

      const glossBtn = e.target.closest('[data-gloss-cat]');
      if (glossBtn) {
        this._glossaryCat = glossBtn.dataset.glossCat || 'all';
        this._updateGlossaryDOM();
      }
    });

    this._backdrop.addEventListener('input', (e) => {
      if (e.target && e.target.matches('[data-calc-test-time]')) {
        this._calcTestTime = Number(e.target.value) || 30;
        this._updateRoadmapCalculatorDOM();
      }
    });
  }

  _applyFutureVisionToMain() {
    const store = this._simState;
    if (store) {
      const raw = typeof store.get === 'function' ? store.get() : store;
      const target = raw?.activeMachine || store.activeMachine || 'm6242p';
      if (typeof store.applyMechatronicsPresetAndCommit === 'function') {
        store.applyMechatronicsPresetAndCommit(target, 'future_vision');
      } else {
        store.applyMechatronicsPreset?.(target, 'future_vision');
        store.applyMechatronicsToSim?.(target);
      }
    }
    this.close();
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

      ${
        Array.isArray(data.abStrip) && data.abStrip.length
          ? `
        <div class="icm-ab-wrap" aria-label="핵심 A+B 결합 구조 한눈에 보기">
          <div class="icm-ab-head">
            <span class="icm-ab-title">🧩 핵심 A + B 역할분담 결합 구조 한눈에 보기 (왜 두 기술을 결합하는가?)</span>
            <span class="icm-ab-sub">CLEAR ROLE DIVISION</span>
          </div>
          <div class="icm-ab-grid">
            ${data.abStrip
              .map(
                (ab) => `
              <div class="icm-ab-card tone-${escapeHtml(ab.tone)}">
                <span class="icm-ab-tag">${ab.icon} ${escapeHtml(ab.tag)}</span>
                <div class="icm-ab-combo">${escapeHtml(ab.combo)}</div>
                <div class="icm-ab-why">→ ${escapeHtml(ab.why)}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }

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
              ${
                Array.isArray(c.terms) && c.terms.length
                  ? `
                <div class="icm-terms-box" aria-label="핵심 용어 풀이">
                  ${c.terms
                    .map(
                      (tm) => `
                    <span class="icm-term-pill"><strong>${escapeHtml(tm.term)}</strong>${escapeHtml(tm.meaning)}</span>
                  `
                    )
                    .join('')}
                </div>
              `
                  : ''
              }
              ${
                Array.isArray(c.sources) && c.sources.length
                  ? `
                <div class="icm-sources-line">
                  <span class="icm-sources-tag">📚 출처</span>
                  <span>${escapeHtml(c.sources.join(' · '))}</span>
                </div>
              `
                  : ''
              }
            </article>
          `;
          })
          .join('')}
      </div>
    `;
    this._contentPane.scrollTop = 0;
  }

  _computeUpeh(testTimeSec, hyperPara) {
    const tt = Math.max(5, Number(testTimeSec) || 40);
    // Max-plus bottleneck + SEMI E79 OEE calibrated physics (docs/deep-audit-papers-physics.md §3.2 & §4.1):
    // - Advantest M6242P (512P baseline, 1x ATE, 3BIN): Index 3.7s, Dual-Unloader P&P ceiling 43.7s (~42.2k gross), OEE 0.90
    const m62Tact = Math.max(tt + 3.7, 43.7);
    const m62Uph = Math.round(((512 * 3600) / m62Tact) * 0.9);
    // - SEMES STH-5800 (512P baseline, 1x ATE, 3BIN): Index 5.6s, 32-picker 3BIN multi-stop ceiling 63.5s (~29k gross), OEE 0.90
    const sthTact = Math.max(tt + 5.6, 63.5);
    const sthUph = Math.round(((512 * 3600) / sthTact) * 0.9);

    // - Project HYPER-H1 Future PARA Scaling (512P -> 768P -> 1024P Modular -> 2048P Strip/KGD):
    const paraConfig = {
      512: {
        idx: 1.2,
        grossCap: 65000,
        oee: 0.94,
        label: 'HYPER-H1 (512P)',
        note: '512P (동일 1× ATE CapEx) · 기계 스왑 1.2s · OEE 94% · 3BIN 손실 0%',
      },
      768: {
        idx: 1.4,
        grossCap: 92000,
        oee: 0.94,
        label: 'HYPER-H1 (768P)',
        note: '768P (256P×3 분할 가압 · 1.5× ATE / 고밀도 로드보드 · M6242 SEC 20-F 확장급)',
      },
      1024: {
        idx: 1.5,
        grossCap: 118000,
        oee: 0.94,
        label: 'HYPER-H1 (1024P)',
        note: '1,024P (512P×2 / 256P×4 분할 가압 · ⚠️ 2× ATE CapEx 필요 · 50~110kN 휨 회피)',
      },
      2048: {
        idx: 1.8,
        grossCap: 165000,
        oee: 0.93,
        label: 'HYPER-H1 (2048P)',
        note: '2,048P+ (Strip/KGD 모듈러 · MBIST/DFT 저핀수 병렬 필수 · 장시간 테스트 100k+ 돌파)',
      },
    };
    const cfg = paraConfig[hyperPara] || paraConfig[1024];
    const hyperTact = Math.max(tt + cfg.idx, (hyperPara * 3600) / cfg.grossCap);
    const hyperUph = Math.round(((hyperPara * 3600) / hyperTact) * cfg.oee);

    const maxVal = Math.max(m62Uph, sthUph, hyperUph, 1);
    const multVsM62 = (hyperUph / Math.max(1, m62Uph)).toFixed(2);
    return { m62Uph, sthUph, hyperUph, maxVal, multVsM62, capexNote: cfg.note, hyperLabel: cfg.label };
  }

  _renderRoadmapPane() {
    const { m62Uph, sthUph, hyperUph, maxVal, multVsM62, capexNote, hyperLabel } = this._computeUpeh(
      this._calcTestTime,
      this._calcHyperPara
    );

    this._contentPane.innerHTML = `
      <div class="icm-section-head">
        <div class="icm-section-kicker">PILLAR 06 · EXECUTIVE COMPARISON, FUTURE PARA SCALING & TRL ROADMAP</div>
        <h2 class="icm-section-title">현행 (M6242P · STH-5800) vs 차세대 혁신 (HYPER-H1) 종합 비교</h2>
      </div>

      <div class="icm-sim-card">
        <div class="icm-sim-top">
          <div class="icm-sim-title">⚡ 실효 UPEH · PARA 확장 시뮬레이터 (Max-Plus · 3BIN · OEE)</div>
          <div class="icm-sim-controls">
            <label class="icm-slider-wrap">
              <span>Test Time</span>
              <input type="range" class="icm-slider" min="5" max="120" step="1" value="${this._calcTestTime}" data-calc-test-time />
              <span class="icm-slider-val" data-calc-tt-label>${this._calcTestTime}s</span>
            </label>
            <div class="icm-para-seg" role="group" aria-label="HYPER-H1 미래 PARA 확장 선택">
              <button type="button" class="icm-para-btn ${this._calcHyperPara === 512 ? 'is-active' : ''}" data-hyper-para="512" title="동일 1× ATE 비교">512P</button>
              <button type="button" class="icm-para-btn ${this._calcHyperPara === 768 ? 'is-active' : ''}" data-hyper-para="768" title="256P×3 분할 확장 (M6242 SEC 20-F급)">768P</button>
              <button type="button" class="icm-para-btn ${this._calcHyperPara === 1024 ? 'is-active' : ''}" data-hyper-para="1024" title="512P×2 / 256P×4 모듈러 (2× ATE)">1024P</button>
              <button type="button" class="icm-para-btn ${this._calcHyperPara === 2048 ? 'is-active' : ''}" data-hyper-para="2048" title="Strip/KGD + MBIST/DFT 저핀수 병렬">2048P</button>
            </div>
          </div>
        </div>

        <div class="icm-bars">
          <div class="icm-bar-row">
            <span class="icm-bar-name">M6242P (512P · 1×)</span>
            <div class="icm-bar-track"><div class="icm-bar-fill is-m62" data-bar="m62" style="width:${((m62Uph / maxVal) * 100).toFixed(1)}%"></div></div>
            <span class="icm-bar-val" data-val="m62">${fmtK(m62Uph)} UPEH</span>
          </div>
          <div class="icm-bar-row">
            <span class="icm-bar-name">STH-5800 (512P · 1×)</span>
            <div class="icm-bar-track"><div class="icm-bar-fill is-sth" data-bar="sth" style="width:${((sthUph / maxVal) * 100).toFixed(1)}%"></div></div>
            <span class="icm-bar-val" data-val="sth">${fmtK(sthUph)} UPEH</span>
          </div>
          <div class="icm-bar-row">
            <span class="icm-bar-name" data-hyper-name>🚀 ${escapeHtml(hyperLabel)}</span>
            <div class="icm-bar-track"><div class="icm-bar-fill is-hyper" data-bar="hyper" style="width:${((hyperUph / maxVal) * 100).toFixed(1)}%"></div></div>
            <span class="icm-bar-val is-hyper" data-val="hyper">${fmtK(hyperUph)} (${multVsM62}×)</span>
          </div>
        </div>

        <div class="icm-sim-footer">
          <span class="icm-sim-footer-note" data-calc-capex-note>${escapeHtml(capexNote)}</span>
          <button type="button" class="icm-apply-future-btn" data-action="apply-future-main">
            🚀 3D 본체에 미래 혁신 사양 적용
          </button>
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

      <div class="icm-bench-card" aria-label="글로벌 경쟁사 차세대 모델 벤치마크 및 초격차 매트릭스">
        <div class="icm-bench-head">
          <span class="icm-bench-title">🌐 글로벌 경쟁사 차세대 모델 벤치마크 &amp; 초격차(White-Space) 매트릭스</span>
          <span class="icm-bench-sub">VERIFIED OSINT · 4 WHITE-SPACE LEAPFROGS</span>
        </div>
        <table class="icm-bench-table">
          <thead>
            <tr>
              <th style="width:27%">경쟁사 / 차세대 모델</th>
              <th style="width:45%">검증된 핵심 강점 (공식/보도)</th>
              <th style="width:28%">구조적 한계 / 초격차 포인트</th>
            </tr>
          </thead>
          <tbody>
            ${COMPETITOR_BENCHMARK_ROWS.map(
              (r) => `
              <tr class="${r.isHero ? 'is-hero' : ''}">
                <td>
                  <div class="icm-bench-vendor">${escapeHtml(r.vendor)}</div>
                  <span class="icm-bench-tag">${escapeHtml(r.tag)}</span>
                </td>
                <td>${escapeHtml(r.strengths)}</td>
                <td class="icm-bench-gap">${escapeHtml(r.gap)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>
        <div class="icm-ws-grid">
          ${WHITE_SPACE_PILLS.map(
            (w) => `
            <div class="icm-ws-pill tone-${escapeHtml(w.tone)}">
              <div class="icm-ws-top">
                <span class="icm-ws-num">WS-${escapeHtml(w.num)}</span>
                <span>${escapeHtml(w.title)}</span>
              </div>
              <div class="icm-ws-desc">${escapeHtml(w.desc)}</div>
            </div>
          `
          ).join('')}
        </div>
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

      <div class="icm-gloss-card" aria-label="미래 전략 핵심 용어 사전 및 1차 출처 총람">
        <div class="icm-gloss-head">
          <span class="icm-gloss-title">📚 미래 전략 핵심 용어 사전 &amp; 1차 출처 총람</span>
          <div class="icm-gloss-filters" role="group" aria-label="용어 카테고리 필터">
            ${GLOSSARY_CATEGORIES.map(
              (gc) => `
              <button type="button" class="icm-gloss-btn ${this._glossaryCat === gc.key ? 'is-active' : ''}" data-gloss-cat="${escapeHtml(gc.key)}">
                ${escapeHtml(gc.label)}
              </button>
            `
            ).join('')}
          </div>
        </div>
        <table class="icm-gloss-table">
          <thead>
            <tr>
              <th style="width:24%">약어 / 용어</th>
              <th style="width:46%">쉬운 풀이 (무엇인지)</th>
              <th style="width:30%">검증 1차 출처 (논문·특허·공식)</th>
            </tr>
          </thead>
          <tbody data-gloss-tbody>
            ${this._buildGlossaryRowsHTML()}
          </tbody>
        </table>
      </div>
    `;
    this._contentPane.scrollTop = 0;
  }

  _buildGlossaryRowsHTML() {
    const items =
      this._glossaryCat === 'all'
        ? MASTER_GLOSSARY
        : MASTER_GLOSSARY.filter((g) => g.cat === this._glossaryCat);
    return items
      .map(
        (g) => `
      <tr>
        <td class="icm-gloss-term">${escapeHtml(g.term)}</td>
        <td>${escapeHtml(g.meaning)}</td>
        <td class="icm-gloss-src">${escapeHtml(g.source)}</td>
      </tr>
    `
      )
      .join('');
  }

  _updateGlossaryDOM() {
    if (!this._contentPane) return;
    this._contentPane.querySelectorAll('[data-gloss-cat]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.glossCat === this._glossaryCat);
    });
    const tbody = this._contentPane.querySelector('[data-gloss-tbody]');
    if (tbody) tbody.innerHTML = this._buildGlossaryRowsHTML();
  }

  _updateRoadmapCalculatorDOM() {
    if (!this._contentPane) return;
    const { m62Uph, sthUph, hyperUph, maxVal, multVsM62, capexNote, hyperLabel } = this._computeUpeh(
      this._calcTestTime,
      this._calcHyperPara
    );

    const ttLabel = this._contentPane.querySelector('[data-calc-tt-label]');
    if (ttLabel) ttLabel.textContent = `${this._calcTestTime}s`;

    const capexEl = this._contentPane.querySelector('[data-calc-capex-note]');
    if (capexEl) capexEl.textContent = capexNote;

    const hyperNameEl = this._contentPane.querySelector('[data-hyper-name]');
    if (hyperNameEl) hyperNameEl.textContent = `🚀 ${hyperLabel}`;

    this._contentPane.querySelectorAll('[data-hyper-para]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.hyperPara) === this._calcHyperPara);
    });

    const setBar = (key, val, text) => {
      const bar = this._contentPane.querySelector(`[data-bar="${key}"]`);
      const label = this._contentPane.querySelector(`[data-val="${key}"]`);
      if (bar) bar.style.width = `${((val / maxVal) * 100).toFixed(1)}%`;
      if (label) label.textContent = text;
    };
    setBar('m62', m62Uph, `${fmtK(m62Uph)} UPEH`);
    setBar('sth', sthUph, `${fmtK(sthUph)} UPEH`);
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
