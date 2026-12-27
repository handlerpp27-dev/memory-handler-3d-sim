/**
 * Interactive Reference Modals for the Dual Memory Test Handler 3D Simulator:
 *  1) 설비 비교표 (Advantest M6242P vs SEMES STH-5800 + Global 5-Handler Matrix)
 *  2) 핸들러 사양 백과 (5-Tab Engineering Encyclopedia with interactive 9-Stage Lifecycle)
 */

const DETAILED_COMPARISON_ROWS = [
  {
    category: '제조사 / 출시 플랫폼',
    m6242p: 'Advantest (일본) · M6242 / M6243 시리즈 (2008년 5월 발표, ATK 천안 생산)',
    m6242pTag: '공식 확인',
    sth5800: 'SEMES (한국) · STH-5800 (2020년 12월 SEMPRO PRIME과 동시 출시)',
    sth5800Tag: '공식 확인',
    baseline: '글로벌 메모리 HVM 핸들러 (Advantest · SEMES · Techwing · Mirae · Cohu)',
  },
  {
    category: '최대 처리량 (UPH)',
    m6242p: '최대 42,200 UPH (복합 암 고속 분류 · M6241 대비 2배+)',
    m6242pTag: '공식 확인',
    sth5800: '29,000 UPH (@ 3BIN, 512P 표준 조건 기준)',
    sth5800Tag: '공식 확인',
    baseline: '15,000 ~ 42,000+ UPH (Test Time + Index Time 및 Para 수에 의존)',
  },
  {
    category: '동시 테스트 병렬도',
    m6242p: '최대 512P (128P / 256P / 512P 구성, 16×32 매트릭스)',
    m6242pTag: '공식 확인',
    sth5800: '512P 초고병렬 (16×32 매트릭스 캐리어 트레이)',
    sth5800Tag: '공식 확인',
    baseline: '256P / 512P 양산 주류 (초대용량 NAND 768P~1024P 확장 추세)',
  },
  {
    category: '온도 제어 범위 · 정확도',
    m6242p: '표준 -10°C ~ +100°C @ ±1.5°C (확장 -40°C ~ +125°C · LN2 저온 옵션 -55°C [GATT10006])',
    m6242pTag: '공식 확인',
    sth5800: '-60°C ~ +160°C 초광대역 Tri-Temp (전장/극한 신뢰성 대응, 정확도 ±1.0~1.5°C [동급 추정])',
    sth5800Tag: '공식 확인',
    baseline: '표준 -40~+125°C / 차량용·극한 신뢰성 -60~+160°C · 이슬점 <-65°C',
  },
  {
    category: '픽앤플레이스 · 소팅 기구',
    m6242p: '듀얼 복합 암 (Complex Arm) 고속 픽앤트랜스퍼 + 가변 피치 노즐',
    m6242pTag: '공식 확인',
    sth5800: '고속 X-Y-Z 리니어 서보 갠트리 + 다중 가변 피치 진공 노즐',
    sth5800Tag: '표준 구조',
    baseline: '고속 리니어 갠트리 또는 복합 암(Complex Arm) S-Curve 소프트 터치',
  },
  {
    category: '정렬 · 비전 오토티칭',
    m6242p: '기계식 Set Plate · Replace Unit (N Pitch) · Latch Openers (표준 M6242 로딩 비전 미탑재 · 0.3mm 비전은 후속 M6245 옵션)',
    m6242pTag: '공식 확인',
    sth5800: 'COK 교체·셋업 좌표 자동 학습용 소형 Vision Auto-Teaching 카메라 (양산 로딩은 기계식 포켓/버퍼 정렬 · 상시 칩 비전 아님)',
    sth5800Tag: '공식 확인',
    baseline: '기계식 포켓/Set Plate 정렬 + 셋업용 오토티칭 (인라인 상시 칩 비전은 고속 옵션/차세대 사양)',
  },
  {
    category: '테스터 도킹 시스템',
    m6242p: '수평 하부 직결 도킹 (Horizontal Bottom-Up Hi-Fix) · T5503HS 매니퓰레이터',
    m6242pTag: '공식 확인',
    sth5800: '90° 수직 직립형 헤드 도킹 (Vertical Plane Docking, +Z/-Z 수평 가압·후면 수직 소켓)',
    sth5800Tag: '공식 확인',
    baseline: '수평 하부 직결(Bottom-Up) vs 90° 수직 직립(Vertical Plane) 하드 도킹',
  },
  {
    category: '호환 ATE 테스터',
    m6242p: 'Advantest T5588 / T5503HS / T5503 / T5833 / T5593 등',
    m6242pTag: '공식 확인',
    sth5800: 'Advantest (T5833/T5503) · Teradyne (Magnum VPM) 멀티 벤더 겸용',
    sth5800Tag: '공식 확인',
    baseline: '자사 최적화(단일 벤더) 또는 Advantest/Teradyne 겸용 멀티 벤더',
  },
  {
    category: '체인지 키트 (COK)',
    m6242p: 'C-Tray Adjust · Match Plates · Stockers · Set Plates · Latch Openers',
    m6242pTag: '공식 확인',
    sth5800: '신속 교체형 512P 인서트 · 매치 플레이트 · 푸셔 · 노즐 블록',
    sth5800Tag: '표준 구조',
    baseline: 'Tool-less 퀵체인지 COK (품종 전환 20~45분 이내 목표)',
  },
  {
    category: '전면 공용 트레이 스토커 (Stocker)',
    m6242p: '전면 9베이 공용 타이밍벨트·측면폴 엘리베이터 스토커 (ST1~ST9, GAT GATT10006 실물 확인 · 하부 트레이 트랜스퍼 ↔ 작업 스테이지 이송)',
    m6242pTag: '공식 확인',
    sth5800: '전면 7베이 공용 타이밍벨트·측면폴 엘리베이터 스토커 [동급 추정] (STK1~STK7 · 3-트랜스퍼 ↔ Load/Unload Plate 이송)',
    sth5800Tag: '표준 구조',
    baseline: '전면 6~10베이 공용 수직 엘리베이터 스토커 · 베이당 JEDEC 20~30매 (승강 방향 SW 전환)',
  },
  {
    category: '언로딩 · 분류 능력 (BIN Sorting)',
    m6242p: '언로딩 복합 암 P&P 고속 분류 → 작업 스테이지(406) → 전면 ST4~ST9 다중 BIN 스토커 적재 (Pass · Retest · Fail)',
    m6242pTag: '표준 구조',
    sth5800: '언로딩 소터 갠트리 고속 분류 → Unload Plate(80) → 전면 STK4~STK7 3BIN+ 스토커 적재 (BIN1 양품 · BIN2 재검 · BIN3 불량)',
    sth5800Tag: '공식 확인',
    baseline: '3BIN / 4BIN / 6~8BIN+ (상부 언로딩 P&P 소터 → 작업 스테이지 → 전면 BIN 스토커 적재 · Auto-Retest 지원)',
  },
  {
    category: '대상 패키지 · 메모리',
    m6242p: '대량 양산 DRAM (DDR3/DDR4, Mobile DRAM) · BGA(FBGA) / CSP / TSOP',
    m6242pTag: '공식 확인',
    sth5800: 'DRAM · LPDDR · NAND Flash · MCP / UFS (FBGA / BGA / CSP)',
    sth5800Tag: '공식 확인',
    baseline: 'FBGA · BGA · CSP · TSOP · PoP · MCP · UFS · HBM / 모듈 확장',
  },
  {
    category: '외장 디자인 · 설치 치수',
    m6242p: '쿨 실버-그레이(#E2E6EC) + 크림슨(#A6192E) · 3.80×1.96×2.15m · 21" 대형 HMI',
    m6242pTag: '표준 구조',
    sth5800: '클린룸 화이트(#F0F3F7) + 코발트 블루(#0B4DA2) · 3.60×1.90×2.20m · 레드닷 디자인 언어',
    sth5800Tag: '공식 확인',
    baseline: 'ISO Class 5 클린룸 파우더코팅 · SEMI S2/S8 · SECS/GEM · E84 OHT',
  },
];

const GLOBAL_5_HANDLERS = [
  {
    name: 'Advantest M6242P',
    origin: '일본',
    accent: '#A6192E',
    target: '초고속 양산 DRAM (BGA/CSP/TSOP)',
    para: '최대 512P',
    uph: '최대 42,200 UPH',
    temp: '-10~+100°C (±1.5°C) / 옵션 -40~125°C · LN2 -55°C',
    thermal: '내장 항온 챔버 (대류)',
    docking: 'Advantest T5588/T5503HS 하부 직결 (Horizontal Bottom-Up)',
    strength: '복합 암(Complex Arm) 압도적 고속 UPH · DRAM 원가 절감 특화',
  },
  {
    name: 'SEMES STH-5800',
    origin: '한국',
    accent: '#0B4DA2',
    target: '광대역 고신뢰성 DRAM / NAND / MCP',
    para: '512P',
    uph: '29,000 UPH (@3BIN)',
    temp: '-60°C ~ +160°C (초광대역)',
    thermal: '소크/테스트/디소크 챔버 (±1.0~1.5°C [동급 추정])',
    docking: '90° 수직 헤드 도킹 (Advantest T5833/T5503 · Teradyne Magnum VPM)',
    strength: '-60~+160°C 광대역 · COK 셋업 Auto-Teaching · 멀티 ATE 90° 수직 도킹',
  },
  {
    name: 'Techwing TW350 / TW-S7',
    origin: '한국',
    accent: '#0284c7',
    target: 'DRAM / 대용량 3D NAND 양산',
    para: '512P ~ 768P',
    uph: '최대 ~31,900 UPH',
    temp: '-40~+125°C (옵션 -55~+150°C)',
    thermal: '대류형 항온 챔버 (±1.0°C)',
    docking: '멀티 벤더 메모리 ATE 도킹',
    strength: '768P 초고병렬 확장성 · 글로벌 메모리 핸들러 높은 점유율',
  },
  {
    name: 'Mirae M500HT',
    origin: '한국',
    accent: '#7c3aed',
    target: 'DRAM / NAND 메모리 패키지',
    para: '최대 512P',
    uph: '고생산성 512P 양산급',
    temp: '-40~+125°C (옵션 확장)',
    thermal: '정밀 열제어 챔버 (±1.0°C)',
    docking: '멀티 벤더 도킹 + Auto Contact Force',
    strength: '자동 컨택 하중 제어 · 3D 비전 언로더 · 퀵체인지 COK',
  },
  {
    name: 'Cohu MATRiX / Eclipse',
    origin: '미국',
    accent: '#059669',
    target: '고발열 로직 · 차량용 메모리 · WLCSP',
    para: '16P ~ 32P',
    uph: '9,000 ~ 16,000 UPH',
    temp: '-55°C ~ +155/+175°C',
    thermal: 'T-Core™ ATC (사이트별 직접 열제어)',
    docking: '로직/메모리 ATE 직결 · 맞춤 피치',
    strength: '능동 열제어(ATC)로 순간 자가발열·Tj 정밀 추종 (비교군)',
  },
];

const TRADEOFFS = [
  {
    num: '01',
    title: '병렬도(Parallelism) vs 컨택 하중 · 신호무결성(SI) · COK 비용',
    body: '256P→512P→768P로 동시 측정 수를 늘리면 Test Time이 긴 메모리에서 UPH가 비례 상승하지만, 512P 총 가압 하중이 DDR5/UFS 6~15 kN (0.6~1.5톤), LPDDR5X 315B 최대 55 kN (~5.6톤)까지 급증하여 구조 강성, 고속 신호 간섭(Crosstalk), 체인지킷(COK) 투자비가 크게 상승합니다.',
  },
  {
    num: '02',
    title: 'Test Time vs Index Time (병목 구간의 이동)',
    body: 'Test Time이 긴 대용량 NAND/DRAM(60~180초)에서는 Parallelism이 UPH를 지배하며, Test Time이 짧은 고속 DRAM(10~20초)에서는 핸들러 Index Time과 복합 암/피커 속도가 UPH의 핵심 병목이 됩니다.',
  },
  {
    num: '03',
    title: '대류형 챔버(Convection) vs 능동 열제어(ATC)',
    body: '강제 대류 챔버는 512P 초고병렬·저원가 양산에 최적이나 고발열 칩의 순간 자가발열(Tj 드리프트)에 한계가 있고, 사이트별 직접 열제어(ATC)는 Tj 정밀도가 탁월하지만 512P 확장에 비용·복잡도 장벽이 높습니다.',
  },
  {
    num: '04',
    title: '극저온(-60°C) 광대역 대응 vs LN2 비용 · 결로 리스크',
    body: '-60°C까지 지원하면 차량용·극한 신뢰성 메모리까지 단일 설비로 커버 가능하지만, LN2·초건조 GN2 소모가 급증하고 디소크(Desoak) 체류 시간이 늘어나며 미세 외기 유입에도 성에(Frost) 잼 리스크가 커집니다.',
  },
  {
    num: '05',
    title: '피커 가속도(기계적 UPH) vs Jam Rate · 솔더볼 손상',
    body: '갠트리 가감속을 극대화하면 기계적 UPH는 높아지지만 흡착 미스(Mispick)·인서트 충돌·초박형 패키지 크랙 및 BGA 솔더볼 손상으로 Jam Rate가 악화되므로 최적 S-Curve 가속과 Soft-Landing 제어가 필수입니다.',
  },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderProvenanceBadge(tag) {
  const isOfficial = String(tag).includes('공식');
  return `<span class="prov-badge ${isOfficial ? 'prov-official' : 'prov-standard'}">${escapeHtml(tag)}</span>`;
}

/**
 * Renders the Comparison Modal body HTML.
 */
export function buildCompareModalHTML({ subTab = 'dual', comparisonMatrix = [] } = {}) {
  const rows = DETAILED_COMPARISON_ROWS.length > 0 ? DETAILED_COMPARISON_ROWS : comparisonMatrix;

  const dualTableHtml = `
    <div class="compare-highlights">
      <div class="compare-card compare-card-m62">
        <div class="compare-card-head">
          <span class="machine-dot dot-m62"></span>
          <strong>Advantest M6242P</strong>
          <span class="compare-pill-m62">초고속 DRAM 양산 특화</span>
        </div>
        <p><strong>42,200 UPH</strong> 압도적 고속 처리량과 <strong>복합 암(Complex Arm)</strong> 소팅, ±1.5°C 항온 챔버 및 Advantest T5503HS Hi-Fix 직결로 대량 DRAM 테스트 원가(CoT)를 극소화합니다.</p>
      </div>
      <div class="compare-card compare-card-sth">
        <div class="compare-card-head">
          <span class="machine-dot dot-sth"></span>
          <strong>SEMES STH-5800</strong>
          <span class="compare-pill-sth">초광대역 · 멀티 ATE · 오토티칭</span>
        </div>
        <p><strong>-60°C ~ +160°C</strong> 초광대역 Tri-Temp, <strong>Vision Auto-Teaching</strong>, Advantest·Teradyne 겸용 <strong>수직 헤드 도킹</strong>으로 차세대·고신뢰성 메모리 512P 양산에 최적화되었습니다.</p>
      </div>
    </div>

    <div class="modal-table-wrap">
      <table class="eng-table compare-table">
        <thead>
          <tr>
            <th style="width:17%">비교 항목</th>
            <th style="width:30%" class="col-m62">
              <span class="machine-dot dot-m62"></span> Advantest M6242P
            </th>
            <th style="width:30%" class="col-sth">
              <span class="machine-dot dot-sth"></span> SEMES STH-5800
            </th>
            <th style="width:23%">업계 일반 기준</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `
            <tr>
              <td class="cell-cat">${escapeHtml(r.category)}</td>
              <td class="cell-m62">
                <div class="cell-text">${escapeHtml(r.m6242p)}</div>
                ${r.m6242pTag ? renderProvenanceBadge(r.m6242pTag) : ''}
              </td>
              <td class="cell-sth">
                <div class="cell-text">${escapeHtml(r.sth5800)}</div>
                ${r.sth5800Tag ? renderProvenanceBadge(r.sth5800Tag) : ''}
              </td>
              <td class="cell-base">${escapeHtml(r.baseline || r.industryBaseline || '')}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  const globalTableHtml = `
    <div class="modal-intro-note">
      본 시뮬레이터의 양대 기종(<strong>Advantest M6242P</strong>, <strong>SEMES STH-5800</strong>)과 글로벌 대표 메모리 및 ATC 테스트 핸들러 5개 기종의 핵심 아키텍처를 비교합니다.
    </div>
    <div class="modal-table-wrap">
      <table class="eng-table global-table">
        <thead>
          <tr>
            <th>장비 모델 (제조국)</th>
            <th>주요 적용 분야</th>
            <th>병렬도</th>
            <th>최대 UPH</th>
            <th>온도 대역 · 열제어</th>
            <th>도킹 · 차별화 핵심 기술</th>
          </tr>
        </thead>
        <tbody>
          ${GLOBAL_5_HANDLERS.map(
            (h) => `
            <tr>
              <td>
                <div class="global-model-name">
                  <span class="machine-dot" style="background:${h.accent}"></span>
                  <strong>${escapeHtml(h.name)}</strong>
                </div>
                <span class="global-origin">${escapeHtml(h.origin)}</span>
              </td>
              <td>${escapeHtml(h.target)}</td>
              <td class="mono-cell">${escapeHtml(h.para)}</td>
              <td class="mono-cell">${escapeHtml(h.uph)}</td>
              <td>
                <div>${escapeHtml(h.temp)}</div>
                <div class="sub-note">${escapeHtml(h.thermal)}</div>
              </td>
              <td>
                <div>${escapeHtml(h.docking)}</div>
                <div class="sub-note">${escapeHtml(h.strength)}</div>
              </td>
            </tr>
          `
          ).join('')}
        </tbody>
      </table>
    </div>
  `;

  return `
    <div class="modal-header">
      <div class="modal-title-group">
        <span class="modal-kicker">ENGINEERING SPECIFICATION MATRIX</span>
        <h2>메모리 테스트 핸들러 설비 비교표</h2>
      </div>
      <div class="modal-header-actions">
        <button type="button" class="btn-compare-3d" data-action="enter-compare-3d">
          3D 나란히 비교 보기
        </button>
        <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="닫기">✕</button>
      </div>
    </div>
    <div class="modal-subtabs">
      <button type="button" class="modal-tab-btn ${subTab === 'dual' ? 'active' : ''}" data-compare-tab="dual">
        M6242P vs STH-5800 상세 비교 (13항목)
      </button>
      <button type="button" class="modal-tab-btn ${subTab === 'global' ? 'active' : ''}" data-compare-tab="global">
        글로벌 5대 핸들러 비교 매트릭스
      </button>
    </div>
    <div class="modal-body">
      ${subTab === 'global' ? globalTableHtml : dualTableHtml}
    </div>
    <div class="modal-footer-note">
      <span>${renderProvenanceBadge('공식 확인')} 제조사 공식 자료·보도자료·카탈로그 검증 사양</span>
      <span>${renderProvenanceBadge('표준 구조')} 비공개 내부 구조에 대한 동급 512P 메모리 핸들러·특허 기반 공학 표준</span>
    </div>
  `;
}

/**
 * Renders the 5-Tab Technical Encyclopedia Modal body HTML.
 */
export function buildEncyclopediaModalHTML({
  activeTab = 'productivity',
  encyclopedia = [],
  stages = [],
  activeStageIndex = 0,
} = {}) {
  const tabs = [
    { id: 'productivity', label: '1. 생산성 · 효율' },
    { id: 'thermal', label: '2. 열제어 · 결로 방지' },
    { id: 'mechanical', label: '3. 기구 · 패키지 · 컨택' },
    { id: 'docking-safety', label: '4. 도킹 · 분류 · FA' },
    { id: 'lifecycle', label: '5. 9단계 원리 · 트레이드오프' },
  ];

  const encById = new Map(encyclopedia.map((sec) => [sec.id, sec]));

  let bodyHtml = '';

  if (activeTab === 'lifecycle') {
    bodyHtml = `
      <div class="enc-section-head">
        <h3>메모리 칩 1개의 9단계 전체 테스트 생애주기</h3>
        <span class="enc-sub">각 단계를 클릭하면 3D 시뮬레이터가 해당 공정으로 즉시 이동합니다.</span>
      </div>
      <div class="lifecycle-grid">
        ${stages
          .map(
            (st, idx) => `
          <button type="button" class="lifecycle-card ${idx === activeStageIndex ? 'is-current' : ''}" data-jump-stage="${idx}">
            <div class="lifecycle-top">
              <span class="lifecycle-num">STEP 0${idx + 1}</span>
              <span class="lifecycle-en">${escapeHtml(st.nameEn)}</span>
            </div>
            <div class="lifecycle-name">${escapeHtml(st.nameKo)}</div>
            <p class="lifecycle-desc">${escapeHtml(st.descriptionKo)}</p>
          </button>
        `
          )
          .join('')}
      </div>

      <div class="enc-section-head" style="margin-top:20px;">
        <h3>메모리 핸들러 설계의 5대 핵심 엔지니어링 트레이드오프</h3>
        <span class="enc-sub">생산성(UPH), 열정밀도, 신호무결성(SI), 투자비(CoT) 간의 공학적 균형</span>
      </div>
      <div class="tradeoff-list">
        ${TRADEOFFS.map(
          (tf) => `
          <div class="tradeoff-card">
            <div class="tradeoff-num">${tf.num}</div>
            <div>
              <div class="tradeoff-title">${escapeHtml(tf.title)}</div>
              <p class="tradeoff-body">${escapeHtml(tf.body)}</p>
            </div>
          </div>
        `
        ).join('')}
      </div>
    `;
  } else {
    const section = encById.get(activeTab) || encyclopedia[0];
    const items = section ? section.items : [];

    // Extra rich engineering visual block per tab (from docs/memory-handler-basics.md)
    let extraVisual = '';
    if (activeTab === 'productivity') {
      extraVisual = `
        <div class="formula-box">
          <div class="formula-label">UPH 핵심 산출 공식 & 512P 실산출 예시</div>
          <div class="formula-eq">UPH<sub>gross</sub> = ( 3,600 / (Test Time + Index Time) ) × Parallelism &nbsp;·&nbsp; UPH<sub>net</sub> = UPH<sub>gross</sub> × η<sub>OEE</sub></div>
          <div class="formula-examples">
            <span><strong>STH-5800 예시:</strong> 512P 기준 1BIN(STH-5700F) 최대 40,000 UPH vs <strong>3BIN 멀티스톱 P&amp;P 상한 29,000 UPH</strong> (추정 Index 5.6s)</span>
            <span><strong>M6242P 예시:</strong> 512P, 고속 DRAM 사이클 ~43.7s (추정 Index 3.7s) + 복합 암 병렬 은폐 → 최대 <strong>42,200 UPH</strong></span>
          </div>
        </div>
      `;
    } else if (activeTab === 'thermal') {
      extraVisual = `
        <div class="mini-compare-box">
          <div class="mini-compare-title">실제 반도체 회사 테스트 온도 기준 (Industry Standard Test Temperatures)</div>
          <table class="eng-table mini-table">
            <thead>
              <tr><th>응용 분야 / 규격</th><th>실제 테스트 온도 대역</th><th>대표 대상 메모리 · 목적</th></tr>
            </thead>
            <tbody>
              <tr><td><strong>컨슈머 · PC · 모바일 · 서버</strong></td><td class="mono-cell">25°C (RT) · 70~85°C (서버 ~95°C)</td><td>DDR4/DDR5, LPDDR5X, 일반 NAND 대량 양산</td></tr>
              <tr><td><strong>산업용 (Industrial)</strong></td><td class="mono-cell">-40°C ~ +85°C (확장 +105°C)</td><td>통신 기지국 · 산업 제어 · 엣지 스토리지</td></tr>
              <tr><td><strong>차량용 AEC-Q100 Grade 3 / 2</strong></td><td class="mono-cell">-40°C ~ +85°C / +105°C</td><td>인포테인먼트(IVI) · 클러스터 메모리</td></tr>
              <tr><td><strong>차량용 AEC-Q100 Grade 1</strong></td><td class="mono-cell">-40°C ~ +125°C</td><td>자율주행 ADAS · 차량용 LPDDR / UFS 주력</td></tr>
              <tr><td><strong>차량용 AEC-Q100 Grade 0</strong></td><td class="mono-cell">-40°C ~ +150°C</td><td>파워트레인 · 엔진룸 인근 초고신뢰성 제어기</td></tr>
              <tr><td><strong>군수 · 항공 (MIL-STD-883)</strong></td><td class="mono-cell">-55°C ~ +125°C</td><td>국방 · 우주항공 극한 환경 메모리</td></tr>
            </tbody>
          </table>
          <div class="sub-note" style="margin-top:7px;">
            <strong>※ 왜 STH-5800 설비 사양은 -60°C ~ +160°C 인가?</strong> 512P 동시 측정 시 패키지 자체 발열(Self-Heating)과 열손실이 발생하므로, 실제 칩을 <strong>-40°C/-55°C</strong> 또는 <strong>+150°C(Grade 0)</strong>로 정확히 유지하려면 챔버가 <strong>±5~10°C의 설비 열 마진(Thermal Guardband)</strong>을 확보해야 합니다.
          </div>
        </div>
        <div class="mini-compare-box">
          <div class="mini-compare-title">대류형 챔버 (Chamber Convection) vs 능동 열제어 (ATC)</div>
          <table class="eng-table mini-table">
            <thead>
              <tr><th>구분</th><th>대류형 챔버 (M6242P · STH-5800)</th><th>능동 열제어 ATC (Cohu T-Core 등)</th></tr>
            </thead>
            <tbody>
              <tr><td>열전달 / 병렬도</td><td>강제 대류(히터+LN2/칠러) · <strong>256P~1024P</strong> 대량 양산 최적</td><td>푸셔 직접 전도(Peltier/냉매) · <strong>1P~32P</strong> 고발열 칩 특화</td></tr>
              <tr><td>자가발열 / 정확도</td><td>챔버 균일도 ±1.0~1.5°C · 사이트당 원가 우수</td><td>실시간 Tj 폐루프 추종 (±0.5~1.5°C) · 고가/고복잡도</td></tr>
              <tr><td>결로 방지 핵심</td><td colspan="2"><strong>Dew Point(이슬점) &lt; -65°C</strong> 초건조 CDA/GN2 양압 퍼지 + <strong>Desoak</strong> 상온 복원 + 주기적 <strong>Defrost(제상)</strong></td></tr>
            </tbody>
          </table>
        </div>
      `;
    } else if (activeTab === 'mechanical') {
      extraVisual = `
        <div class="mini-compare-box">
          <div class="mini-compare-title">JEDEC 고객 트레이 (JEP95) vs 512P 테스트 캐리어 트레이</div>
          <div class="dual-mini-grid">
            <div class="dual-mini-item">
              <strong>JEDEC 고객 트레이 (322.6 × 135.9 × 7.62 mm)</strong>
              <p>45° Pin-1 챔퍼와 ESD 카본 폴리머로 제작된 팹 간 표준 물류 트레이. 내열 한계(&lt;125~150°C)와 공차 때문에 직접 컨택 불가.</p>
            </div>
            <div class="dual-mini-item">
              <strong>테스트 캐리어 트레이 (Insert · Latch · Preciser)</strong>
              <p>-60~+160°C 내열 알루미늄 프레임 + PEEK/PPS 플로팅 인서트(±0.2~0.5mm 유동 자가정렬) + 이탈 방지 래치로 512P 동시 가압(DDR5/UFS 6~15 kN [0.6~1.5톤] · LPDDR5X 315B 최대 55 kN [~5.6톤]) 지지.</p>
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === 'docking-safety') {
      extraVisual = `
        <div class="mini-compare-box">
          <div class="mini-compare-title">90° 수직 헤드 도킹 (Vertical Plane) vs 수평 하부 도킹 (Horizontal Bottom-Up) · 테스트 셀 4대 요소</div>
          <table class="eng-table mini-table">
            <thead>
              <tr><th>항목</th><th>수직 헤드 도킹 (STH-5800 등)</th><th>수평 하부 도킹 (M6242 등)</th></tr>
            </thead>
            <tbody>
              <tr><td>체결 방향 · 기구</td><td><strong>후면 90° 수직 벽체 접근</strong> · 테스트 트레이 90° 직립 전환 후 <strong>수평(+Z→-Z) 가압 푸셔</strong> (KR20080088897A, SANNER/Teradyne VPM)</td><td><strong>하부 Z축 직결(Horizontal Bottom-Up)</strong> · 수평 테스트 트레이 위로 <strong>수직 하향(-Y) 가압 푸셔</strong> (CBP N280220, T5588/T5503HS/T5833)</td></tr>
              <tr><td>512P 하중 · 정비성</td><td>후면 수직 고강성 벽체로 수평 가압 반력 지지 · 매니퓰레이터 리니어 레일 후퇴(-Z)로 수직 소켓 벽 정비 용이</td><td>하부 테스터 헤드 매니퓰레이터 직결로 중력 처짐 최소화 · 수평 트레이 구조 단순화 및 고속 인덱스 유리</td></tr>
              <tr><td>공장 자동화(FA)</td><td colspan="2"><strong>SECS/GEM (E5/E30/E37 HSMS)</strong> 레시피·BIN 업로드 + <strong>SEMI E84 PIO / 천장 OHT</strong> 무인 반송 + <strong>SEMI S2/S8</strong> 안전 인증</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    bodyHtml = `
      <div class="enc-section-head">
        <h3>${escapeHtml(section?.titleKo || '')}</h3>
        <span class="enc-sub">${escapeHtml(section?.titleEn || '')}</span>
      </div>
      ${extraVisual}
      <div class="enc-card-grid">
        ${items
          .map(
            (item) => `
          <article class="enc-card">
            <div class="enc-card-head">
              <strong>${escapeHtml(item.term)}</strong>
              <span class="enc-range-pill">${escapeHtml(item.range)}</span>
            </div>
            <p>${escapeHtml(item.detailKo)}</p>
          </article>
        `
          )
          .join('')}
      </div>
    `;
  }

  return `
    <div class="modal-header">
      <div class="modal-title-group">
        <span class="modal-kicker">MEMORY TEST HANDLER TECHNICAL ENCYCLOPEDIA</span>
        <h2>메모리 테스트 핸들러 사양 백과</h2>
      </div>
      <div class="modal-header-actions">
        <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="닫기">✕</button>
      </div>
    </div>
    <div class="modal-subtabs enc-tabs">
      ${tabs
        .map(
          (t) => `
        <button type="button" class="modal-tab-btn ${activeTab === t.id ? 'active' : ''}" data-enc-tab="${t.id}">
          ${t.label}
        </button>
      `
        )
        .join('')}
    </div>
    <div class="modal-body">
      ${bodyHtml}
    </div>
  `;
}
