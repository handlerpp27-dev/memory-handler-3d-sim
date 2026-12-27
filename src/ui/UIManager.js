import { buildCompareModalHTML, buildEncyclopediaModalHTML } from './modals.js';
import { SubsystemDetailModal, DETAIL_ZONES, resolveDetailZone } from './SubsystemDetailModal.js';
import { InnovationConceptModal } from './InnovationConceptModal.js';
import {
  MECHATRONICS_MODULES,
  MECHATRONICS_PRESETS,
  MECHATRONICS_TIERS,
  evaluateMechatronicsConfig,
} from '../data/mechatronicsCatalog.js';

const SPEED_PRESETS = [0.5, 1.0, 2.0, 5.0, 10.0, 20.0];
const SPEED_KEY_STEPS = [0.25, 0.5, 1.0, 1.5, 2.0, 3.0, 5.0, 7.5, 10.0, 15.0, 20.0];
const TEMP_PRESETS = [
  { temp: -40, label: '-40°', title: '차량·산업용 저온 (-40°C)' },
  { temp: 25, label: '25°', title: '상온 테스트 (25°C RT)' },
  { temp: 85, label: '85°', title: '일반 DRAM/NAND 고온 (85°C)' },
  { temp: 125, label: '125°', title: '차량용 AEC-Q100 Grade 1 (125°C)' },
  { temp: 150, label: '150°', title: '차량용 AEC-Q100 Grade 0 (150°C)' },
];
const PARALLELISM_OPTIONS = [
  { value: 128, label: '128P', title: '128P 동시 측정 (초기 양산 / 고속 DRAM)' },
  { value: 256, label: '256P', title: '256P 동시 측정 (필드 256-Para Kit)' },
  { value: 512, label: '512P', title: '512P 동시 측정 (M6242P / STH-5800 주력 양산 표준)' },
  { value: 768, label: '768P', title: '768P: M6242 SEC 20-F 확장 (고밀도 3D NAND / DRAM)' },
  { value: 1024, label: '1024P', title: '1024P: 차세대 모듈형 512P×2 / 256P×4 분할 가압' },
];
const DEFAULT_TIMING_PRESETS = [
  { id: 'dram-fast', labelKo: '고속 DRAM (40s)', testTimeSec: 40, indexTimeSec: { m6242p: 3.7, sth5800: 5.6 }, parallelism: 512 },
  { id: 'std-3bin', labelKo: '3BIN 기준 (58s)', testTimeSec: 58, indexTimeSec: { m6242p: 3.7, sth5800: 5.6 }, parallelism: 512 },
  { id: 'short-screen', labelKo: '단시간 (10s)', testTimeSec: 10, indexTimeSec: { m6242p: 3.7, sth5800: 5.6 }, parallelism: 512 },
  { id: 'long-nand', labelKo: '장시간 NAND (90s)', testTimeSec: 90, indexTimeSec: { m6242p: 3.7, sth5800: 5.6 }, parallelism: 512 },
  { id: 'm6242-768p-ext', labelKo: '768P 확장 (55s)', testTimeSec: 55, indexTimeSec: { m6242p: 4.1, sth5800: 6.0 }, parallelism: 768 },
  { id: 'nextgen-1024p-modular', labelKo: '1024P 모듈형 (65s)', testTimeSec: 65, indexTimeSec: { m6242p: 4.5, sth5800: 6.2 }, parallelism: 1024 },
];
const STOCKER_ROLE_ORDER = ['load', 'empty', 'pass', 'retest', 'fail'];
const DEFAULT_STOCKER_ROLES = {
  load: { id: 'load', shortM62: 'LD', shortSth: 'LD', labelKo: '로더 (공급)', shortKo: '로더', dirKo: '▲ 상승', hex: '#38BDF8' },
  empty: { id: 'empty', shortM62: 'EMP', shortSth: 'EMPTY', labelKo: '공트레이', shortKo: '공트레이', dirKo: '⇅ 버퍼', hex: '#E2E8F0' },
  pass: { id: 'pass', shortM62: 'GD', shortSth: 'BIN1', labelKo: '양품 (BIN1)', shortKo: '양품', dirKo: '▼ 하강', hex: '#22C55E' },
  retest: { id: 'retest', shortM62: 'RT', shortSth: 'BIN2', labelKo: '재검 (BIN2)', shortKo: '재검', dirKo: '▼ 하강', hex: '#F59E0B' },
  fail: { id: 'fail', shortM62: 'NG', shortSth: 'BIN3', labelKo: '불량 (BIN3)', shortKo: '불량', dirKo: '▼ 하강', hex: '#EF4444' },
};
const DEFAULT_STOCKER_CONFIG = {
  m6242p: ['load', 'load', 'load', 'empty', 'pass', 'pass', 'pass', 'retest', 'fail'],
  sth5800: ['load', 'load', 'empty', 'pass', 'pass', 'retest', 'fail'],
};
const DEFAULT_STOCKER_PRESETS = [
  {
    id: 'standard',
    labelKo: '기본 양산',
    m6242p: ['load', 'load', 'load', 'empty', 'pass', 'pass', 'pass', 'retest', 'fail'],
    sth5800: ['load', 'load', 'empty', 'pass', 'pass', 'retest', 'fail'],
  },
  {
    id: 'high-yield',
    labelKo: '양품 집중',
    m6242p: ['load', 'load', 'empty', 'pass', 'pass', 'pass', 'pass', 'retest', 'fail'],
    sth5800: ['load', 'empty', 'pass', 'pass', 'pass', 'retest', 'fail'],
  },
  {
    id: 'high-input',
    labelKo: '대량 투입',
    m6242p: ['load', 'load', 'load', 'load', 'empty', 'pass', 'pass', 'retest', 'fail'],
    sth5800: ['load', 'load', 'load', 'empty', 'pass', 'retest', 'fail'],
  },
  {
    id: 'multi-bin',
    labelKo: '다중 BIN',
    m6242p: ['load', 'load', 'empty', 'pass', 'pass', 'pass', 'retest', 'retest', 'fail'],
    sth5800: ['load', 'empty', 'pass', 'pass', 'retest', 'fail', 'fail'],
  },
];
const STOCKER_MODULE_SPECS = new Set(['loader-stocker', 'unloader-bin-stocker', 'input-loader', 'output-unloader']);

function isStockerModuleId(modId) {
  if (!modId) return false;
  const bare = String(modId).replace(/^(m6242p|sth5800)-/, '');
  return STOCKER_MODULE_SPECS.has(bare);
}
const SINGLE_CAMERA_PRESETS = ['overview', 'front', 'rearDocking', 'top', 'testSite', 'thermalSide'];
const COMPARE_CAMERA_PRESETS = ['compareOverview', 'compareFront', 'compareRear', 'compareTop'];

const SHORT_LABEL_OVERRIDES = {
  'm6242p-exterior-enclosure': '외장 하우징',
  'm6242p-loader-stocker': '스토커 ST1–ST3 (Load)',
  'm6242p-load-complex-arm': '로딩 복합 암 P&P',
  'm6242p-test-tray-shuttle': '512P 테스트 트레이',
  'm6242p-align-vision-unit': 'Set Plate · Replace (기계정렬)',
  'm6242p-soak-chamber': '소크 항온 챔버',
  'm6242p-test-site-contact': '512P 컨택 · Hi-Fix',
  'm6242p-pusher-match-kit': '푸셔 · Match Plate',
  'm6242p-tester-docking': 'T5503HS 도킹 헤드',
  'm6242p-desoak-chamber': '디소크 복온 챔버',
  'm6242p-unload-complex-arm': '듀얼 언로더 (UL-1 · UL-2)',
  'm6242p-unloader-bin-stocker': '스토커 ST4–ST9 (Emp/BIN)',
  'm6242p-thermal-utility-unit': '열교환 · LN2 유틸리티',
  'm6242p-control-hmi-safety': 'PLC · 21" HMI · 타워',
  'sth5800-enclosure-safety': '클린룸 외장 하우징',
  'sth5800-input-loader': '스토커 STK1–STK3 (Load/Emp)',
  'sth5800-input-picker': '로딩 P&P 갠트리',
  'sth5800-test-tray-loop': '512P 테스트 트레이',
  'sth5800-vision-autoteach': '오토티칭 카메라 (셋업용)',
  'sth5800-soak-chamber': '소크 챔버 (-60~160°C)',
  'sth5800-test-site-chamber': '512P 수직 테스트 사이트',
  'sth5800-pusher-matchplate': '수평 푸셔 · 매치플레이트',
  'sth5800-vertical-docking': '90° 수직 헤드 도킹',
  'sth5800-desoak-chamber': '디소크 · 디프로스트',
  'sth5800-output-picker': '언로딩 소터 갠트리',
  'sth5800-output-unloader': '스토커 STK4–STK7 (3BIN)',
  'sth5800-thermal-utility': 'LN2 · 공압 유틸리티',
  'sth5800-control-hmi': '제어부 · HMI · 타워',
};

const COMPARE_LABEL_OVERRIDES = {
  'm6242p-loader-stocker': '스토커 ST1–3',
  'm6242p-align-vision-unit': '기계식 정렬 (Set Plate)',
  'm6242p-unload-complex-arm': '듀얼 언로더 UL-1/2',
  'm6242p-unloader-bin-stocker': '스토커 ST4–9 (BIN)',
  'sth5800-input-loader': '스토커 STK1–3',
  'sth5800-vision-autoteach': '오토티칭 (셋업용)',
  'sth5800-output-unloader': '스토커 STK4–7 (3BIN)',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getThermalZone(tempC) {
  if (tempC < -40) return { label: '냉각 마진', cls: 'zone-cryo' };
  if (tempC <= -1) return { label: '차량·산업 저온', cls: 'zone-cold' };
  if (tempC <= 45) return { label: '상온 (RT)', cls: 'zone-ambient' };
  if (tempC <= 100) return { label: 'DRAM 고온', cls: 'zone-hot' };
  if (tempC <= 130) return { label: '차량 G1', cls: 'zone-ultra' };
  if (tempC <= 150) return { label: '차량 G0', cls: 'zone-ultra' };
  return { label: '가열 마진', cls: 'zone-margin' };
}

function formatSpeed(speed) {
  const v = Number(speed) || 1;
  const isQuarter = Math.abs((v * 4) % 2) > 0.01;
  return `${v.toFixed(isQuarter ? 2 : 1)}x`;
}

function formatTemp(tempC) {
  const rounded = Math.round(tempC);
  return `${rounded > 0 ? '+' : ''}${rounded}°C`;
}

function formatUphCompact(uph) {
  if (!uph || uph <= 0) return '0';
  return Math.round(uph).toLocaleString('ko-KR');
}

function formatSimClock(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function computePhysicsSnapshot(state, machineId) {
  const testTimeSec = Number(state.testTimeSec ?? 40.0);
  const parallelism = Number(state.parallelism ?? 512);
  const defaultIdx = machineId === 'sth5800' ? 5.6 : 3.7;
  const baseIdx = Number(state.indexTimeSec?.[machineId] ?? defaultIdx);
  const metricSrc = state.metrics?.[machineId];
  const absDelta = Math.abs((Number(state.temperature) || 25) - 25);
  const effectiveIndexSec =
    typeof metricSrc?.effectiveIndexSec === 'number'
      ? metricSrc.effectiveIndexSec
      : Math.round(baseIdx * (1 + Math.min(0.1, (absDelta / 135) * 0.08)) * 100) / 100;
  const tactTimeSec =
    typeof metricSrc?.tactTimeSec === 'number'
      ? metricSrc.tactTimeSec
      : Math.round((testTimeSec + effectiveIndexSec) * 100) / 100;
  const siteUph = tactTimeSec > 0 ? (3600 * parallelism) / tactTimeSec : 0;
  const baseCeiling = machineId === 'sth5800' ? 29000 : 42200;
  const effIdxClamped = Math.max(0.5, effectiveIndexSec);
  const upgradeGain = Math.max(0.45, Math.min(2.6, defaultIdx / effIdxClamped));
  const paraCeilingMult = parallelism > 512 ? parallelism / 512 : 1.0;
  const maxCap = parallelism >= 1024 ? 110000 : 95000;
  const fallbackCeilingUph = Math.min(maxCap, baseCeiling * upgradeGain * paraCeilingMult);
  const isPhysicsLive =
    (state.timingMode || 'physics') === 'physics' &&
    Boolean(state.playing && !state.emoStop && state.docked) &&
    typeof metricSrc?.uph === 'number' &&
    metricSrc.uph > 0;
  const theoreticalUph = isPhysicsLive
    ? Math.round(metricSrc.uph)
    : Math.round(Math.min(siteUph, fallbackCeilingUph));
  const isCapped = siteUph > theoreticalUph + 1;
  return {
    testTimeSec,
    parallelism,
    baseIdx,
    effectiveIndexSec,
    tactTimeSec,
    siteUph: Math.round(siteUph),
    handlerCeilingUph: Math.round(isCapped ? theoreticalUph : fallbackCeilingUph),
    isCapped,
    theoreticalUph,
  };
}

/**
 * Korean Semiconductor Cleanroom HMI & Engineering HUD Manager
 * for the Dual Memory Test Handler 3D Operating Simulator
 * (Advantest M6242P & SEMES STH-5800).
 */
export class UIManager {
  constructor({
    container,
    labelsLayer,
    sceneManager,
    simState,
    machines,
    moduleCatalog,
    moduleGroups,
    stages,
    cameraPresets,
    comparisonMatrix,
    encyclopedia,
    timingPresets,
    stockerRoles,
    stockerPresets,
    mechatronics,
  }) {
    this.container = container;
    this.labelsLayer = labelsLayer;
    this.sceneManager = sceneManager;
    this.simState = simState;
    this.machines = machines || {};
    this.moduleCatalog = moduleCatalog || { m6242p: [], sth5800: [] };
    this.moduleGroups = moduleGroups || [];
    this.stages = stages || [];
    this.cameraPresets = cameraPresets || {};
    this.comparisonMatrix = comparisonMatrix || [];
    this.encyclopedia = encyclopedia || [];
    this.mechatronics = mechatronics || null;
    this.timingPresets =
      Array.isArray(timingPresets) && timingPresets.length > 0
        ? timingPresets
        : DEFAULT_TIMING_PRESETS;
    this.stockerRoles = stockerRoles || DEFAULT_STOCKER_ROLES;
    this.stockerPresets =
      Array.isArray(stockerPresets) && stockerPresets.length > 0
        ? stockerPresets
        : DEFAULT_STOCKER_PRESETS;

    // Fast module lookup map
    this._moduleMap = new Map();
    for (const mId of ['m6242p', 'sth5800']) {
      for (const mod of this.moduleCatalog[mId] || []) {
        this._moduleMap.set(mod.id, mod);
      }
    }

    // Local UI state (panel collapse, modal tabs, compare explorer tab, click-to-popup, popovers)
    this._leftOpen = true;
    this._rightOpen = false;
    this._autoPopupOnClick = true;
    this._timingPopoverOpen = false;
    this._stockerPopoverOpen = false;
    this._stockerBrushRole = null; // null = cycle on click, or 'load'|'empty'|'pass'|'retest'|'fail'
    this._compareExplorerMachine = 'm6242p';
    this._activeModal = null; // null | 'compare' | 'encyclopedia'
    this._compareSubTab = 'dual'; // 'dual' | 'global'
    this._encTab = 'productivity';
    this._lastSelectedId = null;
    this._lastExplorerSignature = '';
    this._lastCameraMode = '';
    this._lastInspectorSignature = '';

    // 3D Close-Up Subsystem Detail Modal & Next-Gen Innovation Concept Modal
    this.detailModal = new SubsystemDetailModal({
      simState: this.simState,
      machines: this.machines,
    });
    this.innovationModal = new InnovationConceptModal({
      simState: this.simState,
    });

    // 60fps floating 3D label pool
    this._labelNodes = new Map();

    // Cached DOM refs populated in _mountShell
    this._els = {};

    this._mountShell();
    this._bindEvents();
    this._syncAll(this.simState.get());

    this._unsub = this.simState.subscribe((state, changedKeys) => {
      this._onStateChange(state, changedKeys);
    });
    this._unsubMechTiers = this.simState.on?.('mechatronicsTiers', () => {
      this._onMechatronicsChanged();
    });
    this._unsubMechApplied = this.simState.on?.('mechatronicsAppliedAt', () => {
      this._onMechatronicsApplied();
    });
    this._hwPulseTimer = null;
    this._noticeTimer = null;
    this._transientNotice = null;
  }

  _mountShell() {
    if (!this.container) return;

    this.container.innerHTML = `
      <div class="hud-shell">
        <!-- 1. TOP COMMAND BAR -->
        <header class="hud-topbar" role="banner">
          <div class="topbar-left">
            <div class="brand-chip" title="메모리 테스트 핸들러 3D 동작 시뮬레이터">
              <span class="brand-glyph" aria-hidden="true"></span>
              <span class="brand-text">HANDLER 3D</span>
            </div>

            <div class="machine-switcher" role="tablist" aria-label="설비 선택">
              <button type="button" class="ms-btn ms-m62" data-machine="m6242p" role="tab">
                <span class="ms-dot dot-m62"></span>
                <span class="ms-name">Advantest M6242P</span>
              </button>
              <button type="button" class="ms-btn ms-sth" data-machine="sth5800" role="tab">
                <span class="ms-dot dot-sth"></span>
                <span class="ms-name">SEMES STH-5800</span>
              </button>
              <button type="button" class="ms-btn ms-cmp" data-machine="compare" role="tab">
                <span class="ms-dual-dots"><i class="dot-m62"></i><i class="dot-sth"></i></span>
                <span class="ms-name">나란히 비교</span>
              </button>
            </div>
          </div>

          <div class="topbar-center">
            <div class="status-pill" id="hud-status-pill">
              <span class="status-dot"></span>
              <span id="hud-status-text">AUTO RUN</span>
            </div>
            <div class="quick-spec-pill" id="hud-quick-spec"></div>
          </div>

          <div class="topbar-right">
            <div class="segmented-ctrl" role="group" aria-label="뷰 모드">
              <button type="button" class="seg-btn" data-view="normal" title="외관 모드 (단축키 1)">외관</button>
              <button type="button" class="seg-btn" data-view="cutaway" title="내부 투시 모드 (단축키 2)">내부 투시</button>
              <button type="button" class="seg-btn" data-view="exploded" title="분해도 모드 (단축키 3)">분해도</button>
            </div>

            <div class="cam-ctrl-group">
              <select class="cam-select" id="hud-cam-select" aria-label="카메라 프리셋"></select>
              <button type="button" class="icon-pill-btn" data-action="reset-camera" title="카메라 초기화 (단축키 R)">초기화</button>
            </div>

            <div class="topbar-toggles">
              <button type="button" class="toggle-pill-btn" id="btn-toggle-labels" data-action="toggle-labels" title="3D 라벨 표시 전환 (단축키 L)">3D 라벨</button>
              <button type="button" class="toggle-pill-btn" id="btn-toggle-orbit" data-action="toggle-orbit" title="카메라 자동 회전">자동 회전</button>
            </div>

            <div class="topbar-refs">
              <button type="button" class="ref-btn ref-btn-innovation" id="btn-open-innovation-modal" data-action="open-innovation-modal" title="차세대 혁신 설비 컨셉 (Project HYPER-H1: 무챔버 ATC · MagLev 3BIN · 능동 컨택 혁신 컨셉)">🚀 혁신 컨셉</button>
              <button type="button" class="ref-btn ref-btn-upgrade" id="btn-open-upgrade-modal" data-action="open-upgrade-analyzer" title="4-Tier 모터·센서 업그레이드/제거 Before→After UPEH·품질 비교 분석기">⚡ 모터·센서 비교</button>
              <button type="button" class="ref-btn ref-btn-compare" data-open-modal="compare">설비 비교표</button>
              <button type="button" class="ref-btn ref-btn-enc" data-open-modal="encyclopedia">핸들러 사양 백과</button>
            </div>
          </div>
        </header>

        <!-- QUICK 6-ZONE 3D CLOSE-UP POPUP BAR -->
        <nav class="detail-zone-bar" id="hud-detail-zone-bar" aria-label="핵심 구역 3D 상세 팝업">
          <span class="dzb-prefix">🔍 상세 3D 팝업</span>
          <div class="dzb-chips">
            ${(DETAIL_ZONES || [])
              .map(
                (z) => `
              <button type="button" class="dzb-chip" data-detail-zone="${z.key}" title="${escapeHtml(z.labelKo)} (${escapeHtml(z.labelEn)}) 3D 근접 구조 팝업 열기">
                <span class="dzb-dot" aria-hidden="true"></span>
                <span>${escapeHtml(z.labelKo)}</span>
              </button>
            `
              )
              .join('')}
          </div>
          <button type="button" class="dzb-auto-toggle active" id="btn-auto-popup" data-action="toggle-auto-popup" title="3D 부위 또는 탐색기 클릭 시 상세 3D 팝업 자동 열기 전환">
            클릭 팝업 ON
          </button>
        </nav>

        <!-- LIVE 3D HARDWARE SPEC SWITCHER STRIP -->
        <div class="hw-spec-bar" id="hud-hw-spec-bar" role="region" aria-label="실시간 3D 하드웨어 사양 전환">
          <span class="hwb-profile-badge is-baseline" id="hw-profile-badge">표준 기준</span>
          <div class="hwb-presets" role="group" aria-label="3D 하드웨어 사양 원클릭 전환">
            <button type="button" class="hwb-btn hwb-btn-base active" data-hw-preset="baseline" title="표준 기준 OEM 사양으로 복원">현재 기준</button>
            <button type="button" class="hwb-btn hwb-btn-avail" data-hw-preset="available_full" title="현존 풀스펙 (TRL 9 즉시 적용) 3D 하드웨어 적용">현존 풀스펙</button>
            <button type="button" class="hwb-btn hwb-btn-future" data-hw-preset="future_vision" title="미래 혁신 (MagLev · Per-DUT TEC · 능동 푸셔 · AI 3D 비전) 3D 본체 즉시 변형">🚀 미래 혁신</button>
            <button type="button" class="hwb-btn hwb-btn-rem" data-hw-preset="cost_down" title="원가절감 제거/단순화 리스크 시뮬레이션">⚠️ 제거</button>
          </div>
          <span class="hwb-delta" id="hw-delta-readout" hidden></span>
          <button type="button" class="hwb-edit-btn" data-action="open-upgrade-all" title="10대 모터·센서 개별 4-Tier 세부 편집">세부 편집</button>
        </div>

        <!-- SAFETY / ALERT BANNER (EMO / UNDOCKED) -->
        <div class="hud-alert-banner" id="hud-alert-banner" hidden>
          <span class="alert-icon">!</span>
          <span class="alert-msg" id="hud-alert-msg"></span>
          <button type="button" class="alert-action-btn" id="hud-alert-btn"></button>
        </div>

        <!-- FLOATING OPTICAL VISION AUTO-TEACHING RETICLE -->
        <div class="vision-reticle-overlay" id="hud-vision-overlay" hidden aria-live="polite">
          <div class="reticle-frame">
            <div class="reticle-ring"></div>
            <div class="reticle-cross-h"></div>
            <div class="reticle-cross-v"></div>
            <div class="reticle-corner rc-tl"></div>
            <div class="reticle-corner rc-tr"></div>
            <div class="reticle-corner rc-bl"></div>
            <div class="reticle-corner rc-br"></div>
            <div class="reticle-header">
              <span class="reticle-dot"></span>
              <span>VISION AUTO-TEACHING</span>
              <span class="reticle-target" id="reticle-target-tag">STH-5800</span>
            </div>
            <div class="reticle-readout">
              <div class="reticle-metric"><span>ΔX</span><strong id="reticle-dx">+0.000 mm</strong></div>
              <div class="reticle-metric"><span>ΔY</span><strong id="reticle-dy">+0.000 mm</strong></div>
              <div class="reticle-metric"><span>Δθ</span><strong id="reticle-dtheta">+0.000°</strong></div>
            </div>
            <div class="reticle-status" id="reticle-status">OPTICAL FIDUCIAL LOCKING...</div>
          </div>
        </div>

        <!-- HOVER CHIP (subtle viewport feedback) -->
        <div class="hover-chip" id="hud-hover-chip" hidden></div>

        <!-- 2. LEFT COLLAPSIBLE PANEL: 설비 구조 탐색기 -->
        <aside class="hud-panel hud-panel-left" id="hud-panel-left" aria-label="설비 구조 탐색기">
          <button type="button" class="panel-edge-toggle edge-left" id="btn-toggle-left" title="설비 구조 탐색기 접기/펼치기">
            <span class="edge-arrow">‹</span>
            <span class="edge-label">탐색기</span>
          </button>
          <div class="panel-inner">
            <div class="panel-header">
              <div>
                <div class="panel-kicker">SUBSYSTEM EXPLORER</div>
                <h2 class="panel-title">설비 구조 탐색기</h2>
              </div>
              <span class="panel-count-badge" id="explorer-count">14 모듈</span>
            </div>

            <div class="explorer-compare-tabs" id="explorer-compare-tabs" hidden>
              <button type="button" class="exp-tab-btn exp-tab-m62 active" data-exp-machine="m6242p">
                <span class="ms-dot dot-m62"></span> M6242P <small>(14)</small>
              </button>
              <button type="button" class="exp-tab-btn exp-tab-sth" data-exp-machine="sth5800">
                <span class="ms-dot dot-sth"></span> STH-5800 <small>(14)</small>
              </button>
            </div>

            <div class="explorer-list" id="explorer-list"></div>
          </div>
        </aside>

        <!-- 3. RIGHT COLLAPSIBLE PANEL: 부위 상세 구조 · 동작 원리 -->
        <aside class="hud-panel hud-panel-right is-collapsed" id="hud-panel-right" aria-label="부위 상세 구조 및 동작 원리">
          <button type="button" class="panel-edge-toggle edge-right" id="btn-toggle-right" title="부위 상세 정보 접기/펼치기">
            <span class="edge-arrow">›</span>
            <span class="edge-label">상세정보</span>
          </button>
          <div class="panel-inner">
            <div class="panel-header">
              <div>
                <div class="panel-kicker">ENGINEERING INSPECTOR</div>
                <h2 class="panel-title">부위 상세 구조 · 동작 원리</h2>
              </div>
              <button type="button" class="panel-close-x" data-action="close-right" title="패널 접기">✕</button>
            </div>
            <div class="inspector-body" id="inspector-body"></div>
          </div>
        </aside>

        <!-- 4. BOTTOM SIMULATION CONTROL DOCK -->
        <footer class="hud-bottom-dock" id="hud-bottom-dock">
          <!-- Stage Principle 1-Line Banner -->
          <div class="stage-banner">
            <div class="stage-banner-left">
              <span class="stage-step-badge" id="dock-stage-badge">STEP 01/09</span>
              <strong class="stage-name" id="dock-stage-name">고객 트레이 투입</strong>
              <span class="stage-desc" id="dock-stage-desc"></span>
            </div>
            <div class="stage-banner-right">
              <span class="timing-mode-pill" id="dock-timing-pill">실측 물리 · Test 40.0s + Idx 3.7s</span>
              <span class="hotkey-hint" title="단축키: Space 재생 · +/- 또는 [/] 배속 · 1/2/3 뷰모드 · M 기종전환 · L 라벨 · R 초기화">Space · +/- 배속 · 1-3 · M · L · R</span>
            </div>
            <div class="stage-progress-track">
              <div class="stage-progress-fill" id="dock-progress-fill"></div>
            </div>
          </div>

          <!-- 9-Stage Pipeline Stepper -->
          <div class="pipeline-stepper" id="dock-pipeline" role="navigation" aria-label="9단계 동작 사이클">
            ${this.stages
              .map(
                (st, idx) => `
              <button type="button" class="pipe-step" data-stage-index="${idx}" title="${escapeHtml(st.nameKo)}: ${escapeHtml(st.descriptionKo)}">
                <span class="pipe-num">${idx + 1}</span>
                <span class="pipe-label">${escapeHtml(st.shortKo)}</span>
              </button>
            `
              )
              .join('')}
          </div>

          <!-- Compact Control & Telemetry Row -->
          <div class="dock-controls-row">
            <!-- Zone A: Playback + High-Speed Slider/Presets + Vision Auto-Teach + EMO -->
            <div class="dock-zone dock-zone-playback">
              <div class="playback-top-row">
                <div class="play-btn-group">
                  <button type="button" class="ctrl-btn" data-action="prev-stage" title="이전 단계">⏮</button>
                  <button type="button" class="ctrl-btn ctrl-btn-primary" id="btn-play-pause" data-action="toggle-play" title="재생 / 일시정지 (Space)">⏸</button>
                  <button type="button" class="ctrl-btn" data-action="next-stage" title="다음 단계">⏭</button>
                </div>

                <button type="button" class="vision-btn" id="btn-autoteach" data-action="autoteach" title="비전 오토티칭 광학 정렬 데모 실행">
                  <span class="vision-dot"></span>비전 오토티칭
                </button>

                <button type="button" class="emo-btn" id="btn-emo" data-action="toggle-emo" title="EMO 비상정지">
                  EMO
                </button>

                <div class="speed-readout-wrap" title="시뮬레이션 타임랩스 배속 (단축키: +/- 또는 [/] · 실측 UPH와 독립)">
                  <span class="zone-label">배속</span>
                  <span class="speed-readout" id="dock-speed-value">5.0x</span>
                </div>
              </div>

              <div class="speed-control-row">
                <input type="range" class="speed-slider" id="dock-speed-slider" min="0.25" max="20" step="0.25" value="5" aria-label="시뮬레이션 타임랩스 배속" />
                <div class="speed-pills" id="dock-speed-pills" role="group" aria-label="시뮬레이션 배속 프리셋">
                  ${SPEED_PRESETS.map(
                    (sp) =>
                      `<button type="button" class="speed-btn" data-speed="${sp}">${sp}x</button>`
                  ).join('')}
                </div>
              </div>
            </div>

            <!-- Zone B: Thermal Control (-60 ~ +160°C) -->
            <div class="dock-zone dock-zone-thermal">
              <div class="thermal-top-row">
                <span class="zone-label">챔버 온도</span>
                <span class="temp-readout" id="dock-temp-value">+85°C</span>
                <span class="thermal-zone-badge" id="dock-temp-zone">고온</span>
                <span class="thermal-advisory" id="dock-temp-advisory" hidden></span>
              </div>
              <div class="thermal-slider-row">
                <input type="range" class="temp-slider" id="dock-temp-slider" min="-60" max="160" step="1" value="85" aria-label="챔버 목표 온도" />
                <div class="temp-presets">
                  ${TEMP_PRESETS.map(
                    (p) =>
                      `<button type="button" class="temp-preset-btn" data-temp="${p.temp}" title="${escapeHtml(p.title)}">${p.label}</button>`
                  ).join('')}
                </div>
              </div>
            </div>

            <!-- Zone C: Timing Popover + ATE Docking & Live UPH/TACT/Clock/BIN Telemetry -->
            <div class="dock-zone dock-zone-ate">
              <div class="ate-dock-controls">
                <button type="button" class="stocker-btn" id="btn-stocker-popover" data-action="toggle-stocker-popover" title="공용 스토커 베이 역할 재할당 (Load / Empty / BIN)">
                  🗄 스토커
                </button>
                <button type="button" class="timing-btn" id="btn-timing-popover" data-action="toggle-timing-popover" title="실측 물리 사이클 타이밍 설정 (Test Time · Index Time · Parallelism)">
                  ⏱ 타이밍 (<span id="btn-timing-tact">43.7s</span>)
                </button>
                <div class="tester-switch" role="group" aria-label="ATE 테스터 선택">
                  <button type="button" class="tester-btn" data-tester="advantest">Advantest</button>
                  <button type="button" class="tester-btn" data-tester="teradyne">Teradyne</button>
                </div>
                <button type="button" class="dock-btn" id="btn-docking" data-action="toggle-dock">도킹 완료</button>
                <button type="button" class="reset-metrics-btn" data-action="reset-metrics" title="카운터 및 사이클 초기화">↺</button>
              </div>

              <div class="telemetry-strip" id="dock-telemetry">
                <div class="tel-item tel-uph" id="tel-uph-box">
                  <span class="tel-label">UPH</span>
                  <strong class="tel-val" id="tel-uph">42,178</strong>
                </div>
                <div class="tel-item tel-para">
                  <span class="tel-label">PARA</span>
                  <strong class="tel-val" id="tel-para">512P</strong>
                </div>
                <div class="tel-item tel-tact" id="tel-tact-item" title="Test Time + Effective Index Time">
                  <span class="tel-label">TACT</span>
                  <strong class="tel-val" id="tel-tact">43.7s</strong>
                </div>
                <div class="tel-item tel-clock" title="시뮬레이션 누적 가동 시간 (배속 반영)">
                  <span class="tel-label">가동</span>
                  <strong class="tel-val" id="tel-clock">00:00:00</strong>
                </div>
                <div class="tel-item tel-bin1">
                  <span class="tel-label"><i class="bdot bdot-pass"></i>BIN1 양품</span>
                  <strong class="tel-val" id="tel-bin1">0</strong>
                </div>
                <div class="tel-item tel-bin2">
                  <span class="tel-label"><i class="bdot bdot-retest"></i>BIN2 재검</span>
                  <strong class="tel-val" id="tel-bin2">0</strong>
                </div>
                <div class="tel-item tel-bin3">
                  <span class="tel-label"><i class="bdot bdot-fail"></i>BIN3 불량</span>
                  <strong class="tel-val" id="tel-bin3">0</strong>
                </div>
                <div class="tel-item tel-yield">
                  <span class="tel-label">수율</span>
                  <strong class="tel-val" id="tel-yield">96.5%</strong>
                </div>
              </div>
            </div>
          </div>
        </footer>

        <!-- ANCHORED CYCLE TIMING POPOVER PANEL -->
        <section class="timing-popover" id="hud-timing-popover" hidden role="dialog" aria-label="사이클 타이밍 및 실측 UPH 설정">
          <div class="tp-header">
            <div>
              <div class="panel-kicker">PHYSICS CYCLE TIMING ENGINE</div>
              <h3 class="tp-title">사이클 타이밍 · 실측 UPH 설정</h3>
            </div>
            <button type="button" class="panel-close-x" data-action="close-timing-popover" aria-label="타이밍 패널 닫기">✕</button>
          </div>

          <div class="tp-mode-switch" role="group" aria-label="타이밍 모드">
            <button type="button" class="tp-mode-btn" data-timing-mode="physics">실측 물리 (Test + Index)</button>
            <button type="button" class="tp-mode-btn" data-timing-mode="visual">균등 시각화 (12s)</button>
          </div>

          <div class="tp-visual-note" id="tp-visual-note" hidden>
            균등 시각화 모드에서는 9단계가 12.0초 동안 균등 분할되어 동작합니다. 실측 UPH·병목 분석은 <strong>실측 물리</strong> 모드를 사용하세요.
          </div>

          <div class="tp-section" id="tp-physics-controls">
            <div class="tp-row-head">
              <span class="tp-label">엔지니어링 프리셋</span>
            </div>
            <div class="tp-preset-grid">
              ${this.timingPresets
                .map(
                  (p) =>
                    `<button type="button" class="tp-preset-btn" data-timing-preset="${escapeHtml(p.id)}">${escapeHtml(p.labelKo)}</button>`
                )
                .join('')}
            </div>

            <div class="tp-slider-group">
              <div class="tp-slider-head">
                <span class="tp-label">ATE 테스트 시간 (Test Time)</span>
                <strong class="tp-val" id="tp-test-val">40.0s</strong>
              </div>
              <input type="range" class="tp-range tp-range-test" id="tp-test-slider" min="1" max="120" step="0.5" value="40" aria-label="Test Time (초)" />
            </div>

            <div class="tp-idx-grid">
              <div class="tp-slider-group">
                <div class="tp-slider-head">
                  <span class="tp-label"><i class="ms-dot dot-m62"></i> M6242P Index</span>
                  <strong class="tp-val qs-m62" id="tp-idx-m62-val">3.7s</strong>
                </div>
                <input type="range" class="tp-range tp-range-m62" id="tp-idx-m62-slider" min="1" max="15" step="0.1" value="3.7" aria-label="M6242P Index Time" />
              </div>

              <div class="tp-slider-group">
                <div class="tp-slider-head">
                  <span class="tp-label"><i class="ms-dot dot-sth"></i> STH-5800 Index</span>
                  <strong class="tp-val qs-sth" id="tp-idx-sth-val">5.6s</strong>
                </div>
                <input type="range" class="tp-range tp-range-sth" id="tp-idx-sth-slider" min="1" max="15" step="0.1" value="5.6" aria-label="STH-5800 Index Time" />
              </div>
            </div>

            <div class="tp-para-row">
              <span class="tp-label">병렬도 (PARA)</span>
              <div class="tp-para-pills" role="group" aria-label="Parallelism 선택">
                ${PARALLELISM_OPTIONS.map(
                  (p) =>
                    `<button type="button" class="tp-para-btn ${p.value >= 768 ? 'is-ext' : ''}" data-parallelism="${p.value}" title="${escapeHtml(p.title)}">${p.label}</button>`
                ).join('')}
              </div>
            </div>
          </div>

          <div class="tp-breakdown">
            <div class="tp-breakdown-head">
              <span class="tp-label">사이클 비중 &amp; 병목 분석</span>
              <span class="tp-bottleneck-badge" id="tp-bottleneck-badge">Test Time 지배</span>
            </div>
            <div class="tp-stack-bar" aria-hidden="true">
              <div class="tp-bar-test" id="tp-bar-test" style="width:91%"></div>
              <div class="tp-bar-idx" id="tp-bar-idx" style="width:9%"></div>
            </div>
            <div class="tp-stack-legend">
              <span><i class="tp-leg-dot leg-test"></i>Test Time <strong id="tp-pct-test">91.5%</strong></span>
              <span><i class="tp-leg-dot leg-idx"></i>Effective Index <strong id="tp-pct-idx">8.5%</strong></span>
            </div>
            <div class="tp-formula-box" id="tp-formula-box"></div>
          </div>
        </section>

        <!-- ANCHORED MODULAR STOCKER BAY ASSIGNMENT POPOVER -->
        <section class="stocker-popover" id="hud-stocker-popover" hidden role="dialog" aria-label="공용 스토커 베이 역할 할당">
          <div class="tp-header">
            <div>
              <div class="panel-kicker">MODULAR STOCKER BAY ROLE MATRIX</div>
              <h3 class="tp-title">공용 스토커 베이 역할 할당</h3>
            </div>
            <div class="sp-header-actions">
              <button type="button" class="sp-reset-btn" data-action="reset-stocker" title="기본 스토커 베이 구성으로 초기화">초기화</button>
              <button type="button" class="panel-close-x" data-action="close-stocker-popover" aria-label="스토커 패널 닫기">✕</button>
            </div>
          </div>

          <div class="sp-callout">
            로더·언로더 스토커는 동일한 공용 수직 엘리베이터 모듈입니다. 베이를 클릭해 역할을 바꾸면 승강 방향(<strong>▲상승공급 ↔ ▼하강적재</strong>)과 3D 헤더·LED·피커 경로가 실시간 전환됩니다.
          </div>

          <div class="sp-preset-bar">
            <span class="tp-label">추천 프리셋</span>
            <div class="sp-preset-pills">
              ${this.stockerPresets
                .map(
                  (p) =>
                    `<button type="button" class="sp-preset-btn" data-stocker-preset="${escapeHtml(p.id)}">${escapeHtml(p.labelKo)}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="sp-brush-bar" role="group" aria-label="베이 클릭 적용 모드">
            <span class="tp-label">클릭 동작</span>
            <div class="sp-brush-pills">
              <button type="button" class="sp-brush-btn active" data-stocker-brush="cycle">순환 변경</button>
              ${STOCKER_ROLE_ORDER.map((rKey) => {
                const r = this.stockerRoles[rKey] || DEFAULT_STOCKER_ROLES[rKey];
                const shortTxt = DEFAULT_STOCKER_ROLES[rKey]?.shortKo || r.labelKo;
                return `<button type="button" class="sp-brush-btn" data-stocker-brush="${rKey}"><i class="sp-bdot" style="background:${r.hex}"></i>${escapeHtml(shortTxt)}</button>`;
              }).join('')}
            </div>
          </div>

          <div class="sp-bays-wrap" id="sp-bays-wrap"></div>

          <div class="sp-summary" id="sp-summary"></div>
        </section>

        <!-- 5. REFERENCE MODAL BACKDROP & DIALOG -->
        <div class="hud-modal-backdrop" id="hud-modal-backdrop" hidden role="dialog" aria-modal="true">
          <div class="hud-modal-dialog" id="hud-modal-dialog"></div>
        </div>
      </div>
    `;

    // Cache hot DOM references
    const q = (sel) => this.container.querySelector(sel);
    this._els = {
      statusPill: q('#hud-status-pill'),
      statusText: q('#hud-status-text'),
      quickSpec: q('#hud-quick-spec'),
      camSelect: q('#hud-cam-select'),
      btnLabels: q('#btn-toggle-labels'),
      btnOrbit: q('#btn-toggle-orbit'),
      detailZoneBar: q('#hud-detail-zone-bar'),
      btnAutoPopup: q('#btn-auto-popup'),
      hwSpecBar: q('#hud-hw-spec-bar'),
      hwProfileBadge: q('#hw-profile-badge'),
      hwDeltaReadout: q('#hw-delta-readout'),
      alertBanner: q('#hud-alert-banner'),
      alertMsg: q('#hud-alert-msg'),
      alertBtn: q('#hud-alert-btn'),
      visionOverlay: q('#hud-vision-overlay'),
      reticleTarget: q('#reticle-target-tag'),
      reticleDx: q('#reticle-dx'),
      reticleDy: q('#reticle-dy'),
      reticleDtheta: q('#reticle-dtheta'),
      reticleStatus: q('#reticle-status'),
      hoverChip: q('#hud-hover-chip'),
      panelLeft: q('#hud-panel-left'),
      panelRight: q('#hud-panel-right'),
      explorerCount: q('#explorer-count'),
      explorerCompareTabs: q('#explorer-compare-tabs'),
      explorerList: q('#explorer-list'),
      inspectorBody: q('#inspector-body'),
      stageBadge: q('#dock-stage-badge'),
      stageName: q('#dock-stage-name'),
      stageDesc: q('#dock-stage-desc'),
      timingPill: q('#dock-timing-pill'),
      progressFill: q('#dock-progress-fill'),
      pipeline: q('#dock-pipeline'),
      btnPlayPause: q('#btn-play-pause'),
      btnAutoTeach: q('#btn-autoteach'),
      btnEmo: q('#btn-emo'),
      speedSlider: q('#dock-speed-slider'),
      speedValue: q('#dock-speed-value'),
      tempValue: q('#dock-temp-value'),
      tempZone: q('#dock-temp-zone'),
      tempAdvisory: q('#dock-temp-advisory'),
      tempSlider: q('#dock-temp-slider'),
      btnStockerPopover: q('#btn-stocker-popover'),
      btnTimingPopover: q('#btn-timing-popover'),
      btnTimingTact: q('#btn-timing-tact'),
      btnDocking: q('#btn-docking'),
      telUphBox: q('#tel-uph-box'),
      telPara: q('#tel-para'),
      telTactItem: q('#tel-tact-item'),
      telTact: q('#tel-tact'),
      telClock: q('#tel-clock'),
      telBin1: q('#tel-bin1'),
      telBin2: q('#tel-bin2'),
      telBin3: q('#tel-bin3'),
      telYield: q('#tel-yield'),
      stockerPopover: q('#hud-stocker-popover'),
      spBaysWrap: q('#sp-bays-wrap'),
      spSummary: q('#sp-summary'),
      timingPopover: q('#hud-timing-popover'),
      tpVisualNote: q('#tp-visual-note'),
      tpPhysicsControls: q('#tp-physics-controls'),
      tpTestSlider: q('#tp-test-slider'),
      tpTestVal: q('#tp-test-val'),
      tpIdxM62Slider: q('#tp-idx-m62-slider'),
      tpIdxM62Val: q('#tp-idx-m62-val'),
      tpIdxSthSlider: q('#tp-idx-sth-slider'),
      tpIdxSthVal: q('#tp-idx-sth-val'),
      tpBottleneckBadge: q('#tp-bottleneck-badge'),
      tpBarTest: q('#tp-bar-test'),
      tpBarIdx: q('#tp-bar-idx'),
      tpPctTest: q('#tp-pct-test'),
      tpPctIdx: q('#tp-pct-idx'),
      tpFormulaBox: q('#tp-formula-box'),
      modalBackdrop: q('#hud-modal-backdrop'),
      modalDialog: q('#hud-modal-dialog'),
    };
  }

  _bindEvents() {
    if (!this.container) return;

    // Event delegation on container for clean lifecycle & zero orphan listeners
    this._onClick = (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      // Machine switcher
      const machineBtn = target.closest('[data-machine]');
      if (machineBtn) {
        const nextMachine = machineBtn.dataset.machine;
        this.simState.setMachine(nextMachine);
        return;
      }

      // View mode switcher
      const viewBtn = target.closest('[data-view]');
      if (viewBtn) {
        this.simState.set({ viewMode: viewBtn.dataset.view });
        return;
      }

      // Open reference modal
      const openModalBtn = target.closest('[data-open-modal]');
      if (openModalBtn) {
        this._openModal(openModalBtn.dataset.openModal);
        return;
      }

      // Open 3D close-up subsystem detail popup from Quick 6-Zone bar
      const detailZoneBtn = target.closest('[data-detail-zone]');
      if (detailZoneBtn) {
        const zoneKey = detailZoneBtn.dataset.detailZone;
        if (zoneKey) {
          this._openDetailZone(zoneKey);
        }
        return;
      }

      // Live 3D hardware spec 1-click preset switcher
      const hwPresetBtn = target.closest('[data-hw-preset]');
      if (hwPresetBtn) {
        const presetId = hwPresetBtn.dataset.hwPreset;
        if (presetId) {
          this._applyHwPreset(presetId);
        }
        return;
      }

      // Compare modal sub-tab
      const cmpTabBtn = target.closest('[data-compare-tab]');
      if (cmpTabBtn) {
        this._compareSubTab = cmpTabBtn.dataset.compareTab;
        this._renderModalContent();
        return;
      }

      // Encyclopedia modal tab
      const encTabBtn = target.closest('[data-enc-tab]');
      if (encTabBtn) {
        this._encTab = encTabBtn.dataset.encTab;
        this._renderModalContent();
        return;
      }

      // Jump to stage from Encyclopedia Lifecycle card
      const jumpStageCard = target.closest('[data-jump-stage]');
      if (jumpStageCard) {
        const idx = Number(jumpStageCard.dataset.jumpStage);
        this.simState.jumpToStage(idx);
        this._closeModal();
        return;
      }

      // Left explorer compare machine tab
      const expMachineBtn = target.closest('[data-exp-machine]');
      if (expMachineBtn) {
        this._compareExplorerMachine = expMachineBtn.dataset.expMachine;
        this._lastExplorerSignature = '';
        this._renderExplorer(this.simState.get());
        return;
      }

      // Left explorer module click
      const expModBtn = target.closest('[data-module-id]');
      if (expModBtn) {
        const modId = expModBtn.dataset.moduleId;
        const alreadySelected = modId === this.simState.selectedId;
        this.sceneManager.selectComponent(modId, { focus: true });
        this._setRightOpen(true);
        if (alreadySelected) {
          this._maybeOpenDetailPopupForModule(modId);
        }
        return;
      }

      // 9-Stage pipeline click
      const pipeBtn = target.closest('[data-stage-index]');
      if (pipeBtn) {
        const idx = Number(pipeBtn.dataset.stageIndex);
        this.simState.jumpToStage(idx);
        return;
      }

      // Speed button
      const speedBtn = target.closest('[data-speed]');
      if (speedBtn) {
        this.simState.set({ speed: Number(speedBtn.dataset.speed) });
        return;
      }

      // Temperature preset
      const tempBtn = target.closest('[data-temp]');
      if (tempBtn) {
        this.simState.set({ temperature: Number(tempBtn.dataset.temp) });
        return;
      }

      // ATE tester type
      const testerBtn = target.closest('[data-tester]');
      if (testerBtn) {
        this.simState.set({ testerType: testerBtn.dataset.tester });
        return;
      }

      // Timing popover mode / preset / parallelism buttons
      const timingModeBtn = target.closest('[data-timing-mode]');
      if (timingModeBtn) {
        const mode = timingModeBtn.dataset.timingMode;
        if (typeof this.simState.setTimingMode === 'function') {
          this.simState.setTimingMode(mode);
        } else {
          this.simState.set({ timingMode: mode });
        }
        return;
      }

      const timingPresetBtn = target.closest('[data-timing-preset]');
      if (timingPresetBtn) {
        const presetId = timingPresetBtn.dataset.timingPreset;
        if (typeof this.simState.applyTimingPreset === 'function') {
          this.simState.applyTimingPreset(presetId);
        } else {
          const p = this.timingPresets.find((item) => item.id === presetId);
          if (p) {
            this.simState.set({
              timingMode: 'physics',
              testTimeSec: p.testTimeSec,
              indexTimeSec: { ...p.indexTimeSec },
              parallelism: p.parallelism,
            });
          }
        }
        return;
      }

      const paraBtn = target.closest('[data-parallelism]');
      if (paraBtn) {
        const pVal = Number(paraBtn.dataset.parallelism);
        if (typeof this.simState.setParallelism === 'function') {
          this.simState.setParallelism(pVal);
        } else {
          this.simState.set({ parallelism: pVal });
        }
        return;
      }

      // Stocker popover preset / brush / bay click
      const stockerPresetBtn = target.closest('[data-stocker-preset]');
      if (stockerPresetBtn) {
        const presetId = stockerPresetBtn.dataset.stockerPreset;
        const activeM = this.simState.activeMachine;
        if (typeof this.simState.applyStockerPreset === 'function') {
          this.simState.applyStockerPreset(activeM, presetId);
        } else {
          const p = this.stockerPresets.find((item) => item.id === presetId);
          if (p) {
            const cur = this.simState.stockerConfig || DEFAULT_STOCKER_CONFIG;
            const next = {
              m6242p: activeM === 'sth5800' ? [...(cur.m6242p || DEFAULT_STOCKER_CONFIG.m6242p)] : [...p.m6242p],
              sth5800: activeM === 'm6242p' ? [...(cur.sth5800 || DEFAULT_STOCKER_CONFIG.sth5800)] : [...p.sth5800],
            };
            this.simState.set({ stockerConfig: next });
          }
        }
        return;
      }

      const stockerBrushBtn = target.closest('[data-stocker-brush]');
      if (stockerBrushBtn) {
        const brush = stockerBrushBtn.dataset.stockerBrush;
        this._stockerBrushRole = brush === 'cycle' ? null : brush;
        this._syncStockerPopover(this.simState.get());
        return;
      }

      const stockerBayBtn = target.closest('[data-stocker-bay]');
      if (stockerBayBtn) {
        const mId = stockerBayBtn.dataset.stockerMachine;
        const idx = Number(stockerBayBtn.dataset.stockerBay);
        if (this._stockerBrushRole) {
          if (typeof this.simState.setStockerBayRole === 'function') {
            this.simState.setStockerBayRole(mId, idx, this._stockerBrushRole);
          } else {
            const cur = this.simState.stockerConfig || DEFAULT_STOCKER_CONFIG;
            const arr = [...(cur[mId] || DEFAULT_STOCKER_CONFIG[mId])];
            arr[idx] = this._stockerBrushRole;
            this.simState.set({ stockerConfig: { ...cur, [mId]: arr } });
          }
        } else if (typeof this.simState.cycleStockerBayRole === 'function') {
          this.simState.cycleStockerBayRole(mId, idx);
        } else {
          const cur = this.simState.stockerConfig || DEFAULT_STOCKER_CONFIG;
          const arr = [...(cur[mId] || DEFAULT_STOCKER_CONFIG[mId])];
          const nextIdx = (STOCKER_ROLE_ORDER.indexOf(arr[idx]) + 1) % STOCKER_ROLE_ORDER.length;
          arr[idx] = STOCKER_ROLE_ORDER[nextIdx];
          this.simState.set({ stockerConfig: { ...cur, [mId]: arr } });
        }
        return;
      }

      // Panel edge toggles
      if (target.closest('#btn-toggle-left')) {
        this._setLeftOpen(!this._leftOpen);
        return;
      }
      if (target.closest('#btn-toggle-right')) {
        this._setRightOpen(!this._rightOpen);
        return;
      }

      // Generic data-action buttons
      const actionBtn = target.closest('[data-action]');
      if (actionBtn) {
        this._handleAction(actionBtn.dataset.action, actionBtn);
        return;
      }

      // Modal backdrop click to close
      if (target === this._els.modalBackdrop) {
        this._closeModal();
      }
    };

    this._onInput = (e) => {
      if (e.target === this._els.tempSlider) {
        this.simState.set({ temperature: Number(e.target.value) });
      } else if (e.target === this._els.speedSlider) {
        this.simState.set({ speed: Number(e.target.value) });
      } else if (e.target === this._els.tpTestSlider) {
        const v = Number(e.target.value);
        if (typeof this.simState.setTestTime === 'function') {
          this.simState.setTestTime(v);
        } else {
          this.simState.set({ testTimeSec: v });
        }
      } else if (e.target === this._els.tpIdxM62Slider) {
        const v = Number(e.target.value);
        if (typeof this.simState.setIndexTime === 'function') {
          this.simState.setIndexTime('m6242p', v);
        } else {
          this.simState.set({
            indexTimeSec: { ...(this.simState.indexTimeSec || { m6242p: 3.7, sth5800: 5.6 }), m6242p: v },
          });
        }
      } else if (e.target === this._els.tpIdxSthSlider) {
        const v = Number(e.target.value);
        if (typeof this.simState.setIndexTime === 'function') {
          this.simState.setIndexTime('sth5800', v);
        } else {
          this.simState.set({
            indexTimeSec: { ...(this.simState.indexTimeSec || { m6242p: 3.7, sth5800: 5.6 }), sth5800: v },
          });
        }
      }
    };

    this._onDocumentPointerDown = (e) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (this._timingPopoverOpen) {
        if (!this._els.timingPopover?.contains(target) && !this._els.btnTimingPopover?.contains(target)) {
          this._setTimingPopoverOpen(false);
        }
      }
      if (this._stockerPopoverOpen) {
        if (
          !this._els.stockerPopover?.contains(target) &&
          !this._els.btnStockerPopover?.contains(target) &&
          !(target instanceof Element && target.closest('[data-action="open-stocker-popover"]'))
        ) {
          this._setStockerPopoverOpen(false);
        }
      }
    };

    this._onChange = (e) => {
      if (e.target === this._els.camSelect) {
        const presetId = e.target.value;
        if (presetId) {
          this.sceneManager.setCameraPreset(presetId, 0.85);
        }
      }
    };

    this._onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;

      if (e.key === 'Escape') {
        if (this.innovationModal?.isOpen()) {
          e.preventDefault();
          this.innovationModal.close();
        } else if (this.detailModal?.isOpen()) {
          e.preventDefault();
          this.detailModal.close();
        } else if (this._activeModal) {
          e.preventDefault();
          this._closeModal();
        } else if (this._stockerPopoverOpen) {
          e.preventDefault();
          this._setStockerPopoverOpen(false);
        } else if (this._timingPopoverOpen) {
          e.preventDefault();
          this._setTimingPopoverOpen(false);
        } else if (this.simState.selectedId) {
          e.preventDefault();
          this.sceneManager.selectComponent(null);
        }
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this._togglePlay();
      } else if (e.key === '1') {
        this.simState.set({ viewMode: 'normal' });
      } else if (e.key === '2') {
        this.simState.set({ viewMode: 'cutaway' });
      } else if (e.key === '3') {
        this.simState.set({ viewMode: 'exploded' });
      } else if (e.key === 'm' || e.key === 'M') {
        const order = ['m6242p', 'sth5800', 'compare'];
        const curIdx = order.indexOf(this.simState.activeMachine);
        this.simState.setMachine(order[(curIdx + 1) % order.length]);
      } else if (e.key === 'l' || e.key === 'L') {
        this.simState.set({ showLabels: !this.simState.showLabels });
      } else if (e.key === 'r' || e.key === 'R') {
        this.sceneManager.resetCamera(0.85);
      } else if (e.key === '+' || e.key === '=' || e.key === ']') {
        e.preventDefault();
        this._stepSpeed(1);
      } else if (e.key === '-' || e.key === '[') {
        e.preventDefault();
        this._stepSpeed(-1);
      }
    };

    this.container.addEventListener('click', this._onClick);
    this.container.addEventListener('input', this._onInput);
    this.container.addEventListener('change', this._onChange);
    document.addEventListener('pointerdown', this._onDocumentPointerDown);
    window.addEventListener('keydown', this._onKeyDown);
  }

  _handleAction(action, btn) {
    const state = this.simState.get();
    switch (action) {
      case 'reset-camera':
        this.sceneManager.resetCamera(0.85);
        this._syncCameraPresetSelect(state);
        break;
      case 'toggle-labels':
        this.simState.set({ showLabels: !state.showLabels });
        break;
      case 'toggle-orbit':
        this.simState.set({ autoOrbit: !state.autoOrbit });
        break;
      case 'toggle-auto-popup':
        this._autoPopupOnClick = !this._autoPopupOnClick;
        this._syncDetailZoneBar(state);
        break;
      case 'open-detail-for-selected':
        if (state.selectedId) {
          this._maybeOpenDetailPopupForModule(state.selectedId, { force: true });
        }
        break;
      case 'open-upgrade-for-selected':
        if (state.selectedId) {
          this._maybeOpenDetailPopupForModule(state.selectedId, { force: true, tab: 'upgrade' });
        }
        break;
      case 'open-upgrade-analyzer': {
        const selZone = state.selectedId ? resolveDetailZone(state.selectedId) : null;
        const activeZone = selZone || resolveDetailZone(state.activeSubsystemKey || '') || 'contact';
        const mod = state.selectedId ? this._moduleMap.get(state.selectedId) : null;
        this._openDetailZone(activeZone, mod?.machineId || null, { tab: 'upgrade' });
        break;
      }
      case 'open-upgrade-all': {
        const selZone = state.selectedId ? resolveDetailZone(state.selectedId) : null;
        const activeZone = selZone || resolveDetailZone(state.activeSubsystemKey || '') || 'contact';
        const mod = state.selectedId ? this._moduleMap.get(state.selectedId) : null;
        this._openDetailZone(activeZone, mod?.machineId || null, { tab: 'upgrade', scope: 'all' });
        break;
      }
      case 'open-innovation-modal':
        this._openInnovationModal('overview');
        break;
      case 'toggle-play':
        this._togglePlay();
        break;
      case 'prev-stage':
        this.simState.stepStage(-1);
        break;
      case 'next-stage':
        this.simState.stepStage(1);
        break;
      case 'autoteach':
        if (!this._isAutoTeachSupported(state)) {
          this._showTransientNotice(
            'STH-5800 전용 기능입니다 (M6242 표준 사양은 로딩 비전 미탑재 · 현존 고급 이상 업그레이드 또는 STH-5800 전환 시 사용 가능).',
            'STH-5800 전환',
            'switch-sth-autoteach'
          );
        } else {
          this.simState.triggerAutoTeaching();
        }
        break;
      case 'switch-sth-autoteach':
        this._clearTransientNotice();
        this.simState.setMachine('sth5800');
        setTimeout(() => {
          if (this._isAutoTeachSupported(this.simState.get())) {
            this.simState.triggerAutoTeaching();
          }
        }, 180);
        break;
      case 'dismiss-notice':
        this._clearTransientNotice();
        break;
      case 'toggle-emo':
        this.simState.toggleEmo();
        break;
      case 'toggle-dock':
        this.simState.set({ docked: !state.docked });
        break;
      case 'toggle-timing-popover':
        this._setTimingPopoverOpen(!this._timingPopoverOpen);
        break;
      case 'close-timing-popover':
        this._setTimingPopoverOpen(false);
        break;
      case 'toggle-stocker-popover':
        this._setStockerPopoverOpen(!this._stockerPopoverOpen);
        break;
      case 'open-stocker-popover':
        this._setStockerPopoverOpen(true);
        break;
      case 'close-stocker-popover':
        this._setStockerPopoverOpen(false);
        break;
      case 'reset-stocker':
        if (typeof this.simState.resetStockerConfig === 'function') {
          this.simState.resetStockerConfig(state.activeMachine);
        } else {
          this.simState.set({
            stockerConfig: {
              m6242p: [...DEFAULT_STOCKER_CONFIG.m6242p],
              sth5800: [...DEFAULT_STOCKER_CONFIG.sth5800],
            },
          });
        }
        break;
      case 'reset-metrics':
        this.simState.resetMetrics();
        break;
      case 'close-right':
        this._setRightOpen(false);
        break;
      case 'focus-selected':
        if (state.selectedId) {
          this.sceneManager.focusOnComponent(state.selectedId, 0.85);
        }
        break;
      case 'jump-module-stage': {
        const idx = Number(btn?.dataset?.stage ?? 0);
        this.simState.jumpToStage(idx);
        break;
      }
      case 'deselect-module':
        this.sceneManager.selectComponent(null);
        break;
      case 'close-modal':
        this._closeModal();
        break;
      case 'enter-compare-3d':
        this.simState.setMachine('compare');
        this._closeModal();
        break;
      default:
        break;
    }
  }

  _stepSpeed(direction) {
    const cur = Number(this.simState.speed) || 1.0;
    if (direction > 0) {
      const next = SPEED_KEY_STEPS.find((s) => s > cur + 0.01);
      this.simState.set({ speed: next ?? SPEED_KEY_STEPS[SPEED_KEY_STEPS.length - 1] });
    } else {
      let prev = SPEED_KEY_STEPS[0];
      for (let i = SPEED_KEY_STEPS.length - 1; i >= 0; i--) {
        if (SPEED_KEY_STEPS[i] < cur - 0.01) {
          prev = SPEED_KEY_STEPS[i];
          break;
        }
      }
      this.simState.set({ speed: prev });
    }
  }

  _togglePlay() {
    const s = this.simState.get();
    if (s.emoStop) return;
    if (!s.docked) {
      this.simState.set({ docked: true, playing: true });
      return;
    }
    this.simState.set({ playing: !s.playing });
  }

  _setLeftOpen(open) {
    this._leftOpen = Boolean(open);
    this._els.panelLeft?.classList.toggle('is-collapsed', !this._leftOpen);
  }

  _setRightOpen(open) {
    this._rightOpen = Boolean(open);
    this._els.panelRight?.classList.toggle('is-collapsed', !this._rightOpen);
  }

  _setTimingPopoverOpen(open) {
    this._timingPopoverOpen = Boolean(open);
    if (this._timingPopoverOpen && this._stockerPopoverOpen) {
      this._setStockerPopoverOpen(false);
    }
    if (this._els.timingPopover) {
      this._els.timingPopover.hidden = !this._timingPopoverOpen;
    }
    this._els.btnTimingPopover?.classList.toggle('is-open', this._timingPopoverOpen);
    if (this._timingPopoverOpen) {
      this._syncTimingPopover(this.simState.get());
    }
  }

  _setStockerPopoverOpen(open) {
    this._stockerPopoverOpen = Boolean(open);
    if (this._stockerPopoverOpen && this._timingPopoverOpen) {
      this._setTimingPopoverOpen(false);
    }
    if (this._els.stockerPopover) {
      this._els.stockerPopover.hidden = !this._stockerPopoverOpen;
    }
    this._els.btnStockerPopover?.classList.toggle('is-open', this._stockerPopoverOpen);
    if (this._stockerPopoverOpen) {
      this._syncStockerPopover(this.simState.get());
    }
  }

  _openInnovationModal(pillarKey = 'overview') {
    if (!this.innovationModal) return;
    if (this._activeModal) this._closeModal();
    if (this.detailModal?.isOpen()) this.detailModal.close();
    if (this._timingPopoverOpen) this._setTimingPopoverOpen(false);
    if (this._stockerPopoverOpen) this._setStockerPopoverOpen(false);
    this.innovationModal.open(pillarKey);
  }

  _openDetailZone(zoneKey, machineId = null, opts = {}) {
    if (!this.detailModal || !zoneKey) return;
    if (this._activeModal) this._closeModal();
    if (this.innovationModal?.isOpen()) this.innovationModal.close();
    if (this._timingPopoverOpen) this._setTimingPopoverOpen(false);
    if (this._stockerPopoverOpen) this._setStockerPopoverOpen(false);
    const state = this.simState.get();
    const resolvedMachine =
      machineId ||
      (state.activeMachine === 'sth5800'
        ? 'sth5800'
        : state.activeMachine === 'compare'
          ? this._compareExplorerMachine
          : 'm6242p');
    this.detailModal.open(zoneKey, resolvedMachine, opts);
  }

  _maybeOpenDetailPopupForModule(modId, { force = false, tab = undefined } = {}) {
    if (!modId || !this.detailModal) return false;
    if (!force && !this._autoPopupOnClick) return false;
    const zoneKey = resolveDetailZone(modId);
    if (!zoneKey) return false;

    const mod = this._moduleMap.get(modId);
    let machineId = mod?.machineId || null;
    if (!machineId) {
      if (modId.startsWith('sth5800-')) machineId = 'sth5800';
      else if (modId.startsWith('m6242p-')) machineId = 'm6242p';
      else machineId = this.simState.activeMachine === 'sth5800' ? 'sth5800' : 'm6242p';
    }
    this._openDetailZone(zoneKey, machineId, tab ? { tab } : {});
    return true;
  }

  _openModal(type) {
    if (this.detailModal?.isOpen()) {
      this.detailModal.close();
    }
    if (this.innovationModal?.isOpen()) {
      this.innovationModal.close();
    }
    if (this._timingPopoverOpen) this._setTimingPopoverOpen(false);
    if (this._stockerPopoverOpen) this._setStockerPopoverOpen(false);
    this._activeModal = type;
    this._renderModalContent();
    if (this._els.modalBackdrop) {
      this._els.modalBackdrop.hidden = false;
    }
  }

  _closeModal() {
    this._activeModal = null;
    if (this._els.modalBackdrop) {
      this._els.modalBackdrop.hidden = true;
    }
  }

  _renderModalContent() {
    if (!this._els.modalDialog || !this._activeModal) return;
    if (this._activeModal === 'compare') {
      this._els.modalDialog.innerHTML = buildCompareModalHTML({
        subTab: this._compareSubTab,
        comparisonMatrix: this.comparisonMatrix,
      });
    } else if (this._activeModal === 'encyclopedia') {
      this._els.modalDialog.innerHTML = buildEncyclopediaModalHTML({
        activeTab: this._encTab,
        encyclopedia: this.encyclopedia,
        stages: this.stages,
        activeStageIndex: this.simState.activeStage,
      });
    }
  }

  _onStateChange(state, changedKeys) {
    // Auto-open right inspector panel (and 3D close-up popup if enabled) when a module is newly selected
    if (changedKeys.includes('selectedId')) {
      if (state.selectedId && state.selectedId !== this._lastSelectedId) {
        this._setRightOpen(true);
        const mod = this._moduleMap.get(state.selectedId);
        if (mod && state.activeMachine === 'compare' && mod.machineId !== this._compareExplorerMachine) {
          this._compareExplorerMachine = mod.machineId;
          this._lastExplorerSignature = '';
        }
        this._maybeOpenDetailPopupForModule(state.selectedId);
      }
      this._lastSelectedId = state.selectedId;
    }

    this._syncAll(state);
  }

  _applyHwPreset(presetId) {
    const state = this.simState.get();
    const targets = state.activeMachine === 'compare' ? ['m6242p', 'sth5800'] : [state.activeMachine];
    for (const mId of targets) {
      if (typeof this.simState.applyMechatronicsPresetAndCommit === 'function') {
        this.simState.applyMechatronicsPresetAndCommit(mId, presetId);
      } else {
        if (presetId === 'baseline') {
          this.simState.resetMechatronicsTiers?.(mId);
        } else {
          this.simState.applyMechatronicsPreset?.(mId, presetId);
        }
        this.simState.applyMechatronicsToSim?.(mId);
      }
    }
    this._pulseHwBar();
    this._syncHwSpecBar(this.simState.get());
  }

  _onMechatronicsChanged() {
    const state = this.simState.get();
    this._lastInspectorSignature = '';
    this._syncHwSpecBar(state);
    this._renderInspector(state);
    this._syncBottomDock(state);
    this._syncVisionReticle(state);
  }

  _onMechatronicsApplied() {
    this._pulseHwBar();
    this._onMechatronicsChanged();
  }

  _pulseHwBar() {
    const bar = this._els.hwSpecBar;
    if (!bar) return;
    bar.classList.remove('is-just-applied');
    void bar.offsetWidth;
    bar.classList.add('is-just-applied');
    if (this._hwPulseTimer) clearTimeout(this._hwPulseTimer);
    this._hwPulseTimer = setTimeout(() => {
      bar.classList.remove('is-just-applied');
      this._hwPulseTimer = null;
    }, 950);
  }

  _getMechatronicsCatalog() {
    return {
      modules: this.mechatronics?.modules || MECHATRONICS_MODULES,
      presets: this.mechatronics?.presets || MECHATRONICS_PRESETS,
      tiers: this.mechatronics?.tiers || MECHATRONICS_TIERS,
      evaluate: this.mechatronics?.evaluate || evaluateMechatronicsConfig,
    };
  }

  _detectHwProfile(tierMap) {
    const { modules, presets } = this._getMechatronicsCatalog();
    const map = tierMap || {};
    let changedCount = 0;
    for (const m of modules) {
      const t = map[m.key] || 'baseline';
      if (t !== 'baseline') changedCount++;
    }
    if (changedCount === 0) {
      return { presetId: 'baseline', label: '표준 기준', cls: 'is-baseline', changedCount: 0 };
    }
    for (const p of presets) {
      const match = modules.every((m) => (map[m.key] || 'baseline') === (p.states?.[m.key] || 'baseline'));
      if (match) {
        if (p.id === 'future_vision') {
          return { presetId: p.id, label: '🚀 미래 혁신 적용 중', cls: 'is-future', changedCount };
        }
        if (p.id === 'available_full') {
          return { presetId: p.id, label: '현존 풀스펙', cls: 'is-available', changedCount };
        }
        if (p.id === 'high_roi') {
          return { presetId: p.id, label: '고효율 ROI', cls: 'is-roi', changedCount };
        }
        if (p.id === 'cost_down') {
          return { presetId: p.id, label: '제거 리스크', cls: 'is-removed', changedCount };
        }
      }
    }
    return {
      presetId: 'custom',
      label: `커스텀 (${changedCount}/${modules.length} 변형)`,
      cls: 'is-custom',
      changedCount,
    };
  }

  _syncHwSpecBar(state) {
    const bar = this._els.hwSpecBar;
    if (!bar) return;

    const targetMachine =
      state.activeMachine === 'sth5800'
        ? 'sth5800'
        : state.activeMachine === 'compare'
          ? this._compareExplorerMachine
          : 'm6242p';
    const tierMap = state.mechatronicsTiers?.[targetMachine] || {};
    const profile = this._detectHwProfile(tierMap);

    bar.classList.remove('mode-baseline', 'mode-available', 'mode-roi', 'mode-future', 'mode-removed', 'mode-custom');
    bar.classList.add(profile.cls.replace('is-', 'mode-'));

    if (this._els.hwProfileBadge) {
      this._els.hwProfileBadge.textContent = profile.label;
      this._els.hwProfileBadge.className = `hwb-profile-badge ${profile.cls}`;
    }

    bar.querySelectorAll('[data-hw-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.hwPreset === profile.presetId);
    });

    if (this._els.hwDeltaReadout) {
      if (profile.changedCount === 0) {
        this._els.hwDeltaReadout.hidden = true;
      } else {
        const { evaluate } = this._getMechatronicsCatalog();
        const res = evaluate(targetMachine, tierMap, {
          testTimeSec: state.testTimeSec,
          parallelism: state.parallelism,
          temperature: state.temperature,
        });
        const idxStr = `${res.current.indexTimeSec.toFixed(2)}s`;
        const pct = res.delta.effectiveUpehPct;
        const pctStr = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
        this._els.hwDeltaReadout.hidden = false;
        this._els.hwDeltaReadout.className = `hwb-delta ${pct > 0 ? 'is-pos' : pct < 0 ? 'is-neg' : ''}`;
        this._els.hwDeltaReadout.textContent = `Idx ${idxStr} · UPEH ${pctStr}`;
        this._els.hwDeltaReadout.title = `${res.machineName} 실효 UPEH ${res.baseline.effectiveUpeh.toLocaleString('ko-KR')} → ${res.current.effectiveUpeh.toLocaleString('ko-KR')} (${pctStr})`;
      }
    }
  }

  _syncAll(state) {
    this._syncTopBar(state);
    this._syncDetailZoneBar(state);
    this._syncHwSpecBar(state);
    this._syncAlerts(state);
    this._syncVisionReticle(state);
    this._syncHoverChip(state);
    this._renderExplorer(state);
    this._syncExplorerHighlights(state);
    this._renderInspector(state);
    this._syncBottomDock(state);
  }

  _syncDetailZoneBar(state) {
    if (this._els.btnAutoPopup) {
      this._els.btnAutoPopup.classList.toggle('active', this._autoPopupOnClick);
      this._els.btnAutoPopup.textContent = this._autoPopupOnClick ? '클릭 팝업 ON' : '클릭 팝업 OFF';
    }
    if (!this._els.detailZoneBar) return;
    const activeZone = resolveDetailZone(state.activeSubsystemKey || '');
    const selectedZone = state.selectedId ? resolveDetailZone(state.selectedId) : null;
    this._els.detailZoneBar.querySelectorAll('[data-detail-zone]').forEach((btn) => {
      const z = btn.dataset.detailZone;
      btn.classList.toggle('is-stage-active', z === activeZone);
      btn.classList.toggle('is-selected', z === selectedZone);
    });
  }

  _syncTopBar(state) {
    // Machine switcher active state
    this.container.querySelectorAll('[data-machine]').forEach((btn) => {
      const isAct = btn.dataset.machine === state.activeMachine;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    // View mode active state
    this.container.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.viewMode);
    });

    // Status pill
    const pill = this._els.statusPill;
    const text = this._els.statusText;
    if (pill && text) {
      pill.classList.remove('st-run', 'st-pause', 'st-emo', 'st-undocked');
      if (state.emoStop) {
        pill.classList.add('st-emo');
        text.textContent = 'EMO STOP';
      } else if (!state.docked) {
        pill.classList.add('st-undocked');
        text.textContent = 'UNDOCKED';
      } else if (state.playing) {
        pill.classList.add('st-run');
        text.textContent = 'AUTO RUN';
      } else {
        pill.classList.add('st-pause');
        text.textContent = 'PAUSED';
      }
    }

    // Active machine quick spec pill (reactive to live parallelism & physical UPH)
    if (this._els.quickSpec) {
      const para = Number(state.parallelism ?? 512);
      const m62Snap = computePhysicsSnapshot(state, 'm6242p');
      const sthSnap = computePhysicsSnapshot(state, 'sth5800');
      if (state.activeMachine === 'm6242p') {
        this._els.quickSpec.innerHTML = `<span class="qs-m62">${formatUphCompact(m62Snap.theoreticalUph)} UPH</span><span class="qs-sep">·</span><span>${para}P</span>`;
        this._els.quickSpec.title = `Advantest M6242P · -10~+100°C (확장 -40~+125°C / 냉각 -55°C)`;
      } else if (state.activeMachine === 'sth5800') {
        this._els.quickSpec.innerHTML = `<span class="qs-sth">${formatUphCompact(sthSnap.theoreticalUph)} UPH</span><span class="qs-sep">·</span><span>${para}P</span>`;
        this._els.quickSpec.title = `SEMES STH-5800 · -60°C ~ +160°C 광대역 Tri-Temp`;
      } else {
        this._els.quickSpec.innerHTML = `<span class="qs-m62">${(m62Snap.theoreticalUph / 1000).toFixed(1)}k</span><span class="qs-sep">vs</span><span class="qs-sth">${(sthSnap.theoreticalUph / 1000).toFixed(1)}k</span>`;
        this._els.quickSpec.title = `M6242P vs STH-5800 실시간 이론 UPH 비교 (${para}P)`;
      }
    }

    // Camera presets dropdown synced to mode
    this._syncCameraPresetSelect(state);

    // Quick toggles
    this._els.btnLabels?.classList.toggle('active', Boolean(state.showLabels));
    this._els.btnOrbit?.classList.toggle('active', Boolean(state.autoOrbit));
  }

  _syncCameraPresetSelect(state) {
    const modeKey = state.activeMachine === 'compare' ? 'compare' : 'single';
    if (modeKey === this._lastCameraMode || !this._els.camSelect) return;
    this._lastCameraMode = modeKey;

    const list = modeKey === 'compare' ? COMPARE_CAMERA_PRESETS : SINGLE_CAMERA_PRESETS;
    this._els.camSelect.innerHTML = list
      .map((id) => {
        const p = this.cameraPresets[id];
        if (!p) return '';
        return `<option value="${id}">시점: ${escapeHtml(p.labelKo)}</option>`;
      })
      .join('');
  }

  _isAutoTeachSupported(state) {
    const m = state.activeMachine;
    const m62Tier = state.mechatronicsTiers?.m6242p?.vision_autoteach || 'baseline';
    const sthTier = state.mechatronicsTiers?.sth5800?.vision_autoteach || 'baseline';
    if (m === 'm6242p') {
      return m62Tier === 'available' || m62Tier === 'future';
    }
    if (m === 'sth5800') {
      return sthTier !== 'removed';
    }
    return sthTier !== 'removed' || m62Tier === 'available' || m62Tier === 'future';
  }

  _showTransientNotice(msg, btnLabel = '닫기', btnAction = 'dismiss-notice') {
    this._transientNotice = { msg, btnLabel, btnAction };
    if (this._noticeTimer) clearTimeout(this._noticeTimer);
    this._syncAlerts(this.simState.get());
    this._noticeTimer = setTimeout(() => {
      this._clearTransientNotice();
    }, 4500);
  }

  _clearTransientNotice() {
    this._transientNotice = null;
    if (this._noticeTimer) {
      clearTimeout(this._noticeTimer);
      this._noticeTimer = null;
    }
    this._syncAlerts(this.simState.get());
  }

  _syncAlerts(state) {
    const banner = this._els.alertBanner;
    if (!banner) return;

    if (state.emoStop) {
      banner.hidden = false;
      banner.className = 'hud-alert-banner alert-emo';
      this._els.alertMsg.textContent =
        '비상정지(EMO) 작동 중 — 모든 구동축 및 컨택 프레스가 안전 차단되었습니다.';
      this._els.alertBtn.textContent = 'EMO 해제';
      this._els.alertBtn.dataset.action = 'toggle-emo';
    } else if (!state.docked) {
      banner.hidden = false;
      banner.className = 'hud-alert-banner alert-undocked';
      this._els.alertMsg.textContent =
        'ATE 테스트 헤드 언도킹(정비) 상태 — 자동 사이클 운전을 위해 도킹을 체결하세요.';
      this._els.alertBtn.textContent = '도킹 체결';
      this._els.alertBtn.dataset.action = 'toggle-dock';
    } else if (this._transientNotice) {
      banner.hidden = false;
      banner.className = 'hud-alert-banner alert-undocked';
      this._els.alertMsg.textContent = this._transientNotice.msg;
      this._els.alertBtn.textContent = this._transientNotice.btnLabel;
      this._els.alertBtn.dataset.action = this._transientNotice.btnAction;
    } else {
      banner.hidden = true;
    }
  }

  _syncVisionReticle(state) {
    const overlay = this._els.visionOverlay;
    if (!overlay) return;

    const active = Boolean(state.autoTeaching && !state.emoStop && this._isAutoTeachSupported(state));
    overlay.hidden = !active;
    if (!active) return;

    const targetLabel =
      state.activeMachine === 'm6242p' ? 'Advantest M6242P' : 'SEMES STH-5800';
    if (this._els.reticleTarget) this._els.reticleTarget.textContent = targetLabel;

    const off = state.autoTeachOffset || { dx: 0, dy: 0, dTheta: 0 };
    const fmt = (v, unit) => `${v >= 0 ? '+' : ''}${Number(v).toFixed(3)}${unit}`;
    if (this._els.reticleDx) this._els.reticleDx.textContent = fmt(off.dx, ' mm');
    if (this._els.reticleDy) this._els.reticleDy.textContent = fmt(off.dy, ' mm');
    if (this._els.reticleDtheta) this._els.reticleDtheta.textContent = fmt(off.dTheta, '°');

    const converged = Math.abs(off.dx) < 0.015 && Math.abs(off.dy) < 0.015;
    if (this._els.reticleStatus) {
      this._els.reticleStatus.textContent = converged
        ? 'CALIBRATION LOCKED (±0.01 mm)'
        : 'OPTICAL FIDUCIAL ALIGNING...';
      this._els.reticleStatus.classList.toggle('is-locked', converged);
    }
  }

  _syncHoverChip(state) {
    const chip = this._els.hoverChip;
    if (!chip) return;
    if (!state.hoveredId || this._activeModal) {
      chip.hidden = true;
      return;
    }
    const mod = this._moduleMap.get(state.hoveredId);
    if (!mod) {
      chip.hidden = true;
      return;
    }
    const isM62 = mod.machineId === 'm6242p';
    chip.hidden = false;
    chip.innerHTML = `
      <span class="ms-dot ${isM62 ? 'dot-m62' : 'dot-sth'}"></span>
      <span class="hover-chip-tag">${isM62 ? 'M6242P' : 'STH-5800'}</span>
      <strong>${escapeHtml(mod.nameKo)}</strong>
      <span class="hover-chip-hint">클릭하여 상세 보기</span>
    `;
  }

  _renderExplorer(state) {
    const isCompare = state.activeMachine === 'compare';
    const displayMachine = isCompare ? this._compareExplorerMachine : state.activeMachine;
    const signature = `${isCompare ? 'cmp' : 'sgl'}:${displayMachine}`;

    if (this._els.explorerCompareTabs) {
      this._els.explorerCompareTabs.hidden = !isCompare;
      if (isCompare) {
        this._els.explorerCompareTabs.querySelectorAll('[data-exp-machine]').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.expMachine === displayMachine);
        });
      }
    }

    if (signature === this._lastExplorerSignature) return;
    this._lastExplorerSignature = signature;

    const modules = this.moduleCatalog[displayMachine] || [];
    if (this._els.explorerCount) {
      this._els.explorerCount.textContent = isCompare ? `28 모듈` : `${modules.length} 모듈`;
    }

    const groupedHtml = this.moduleGroups
      .map((grp) => {
        const items = modules.filter((m) => m.group === grp.id);
        if (items.length === 0) return '';
        return `
          <div class="exp-group">
            <div class="exp-group-head">
              <span class="exp-group-bar" style="background:${grp.accent}"></span>
              <span class="exp-group-title">${escapeHtml(grp.labelKo)}</span>
              <span class="exp-group-cnt">${items.length}</span>
            </div>
            <div class="exp-group-items">
              ${items
                .map((m) => {
                  const isOfficial = String(m.provenance || '').includes('공식');
                  return `
                  <button type="button" class="exp-item" data-module-id="${m.id}" data-subsystem="${m.subsystemKey}">
                    <span class="exp-live-dot" aria-hidden="true"></span>
                    <span class="exp-item-texts">
                      <span class="exp-item-ko">${escapeHtml(m.nameKo)}</span>
                      <span class="exp-item-en">${escapeHtml(m.nameEn)}</span>
                    </span>
                    ${isOfficial ? '<span class="exp-official-tag" title="공식 확인 사양">공식</span>' : ''}
                  </button>
                `;
                })
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    if (this._els.explorerList) {
      this._els.explorerList.innerHTML = groupedHtml;
    }
  }

  _syncExplorerHighlights(state) {
    if (!this._els.explorerList) return;
    const isRunning = state.playing && !state.emoStop && state.docked;
    this._els.explorerList.querySelectorAll('.exp-item').forEach((btn) => {
      const id = btn.dataset.moduleId;
      const sub = btn.dataset.subsystem;
      btn.classList.toggle('is-selected', id === state.selectedId);
      btn.classList.toggle('is-hovered', id === state.hoveredId);
      btn.classList.toggle('is-stage-active', sub === state.activeSubsystemKey && isRunning);
      btn.classList.toggle('is-stage-current', sub === state.activeSubsystemKey);
    });
  }

  _renderInspector(state) {
    if (!this._els.inspectorBody) return;
    const mod = state.selectedId ? this._moduleMap.get(state.selectedId) : null;
    const tierMapForMod = mod ? state.mechatronicsTiers?.[mod.machineId] || {} : null;
    const mechSig = tierMapForMod ? Object.values(tierMapForMod).join(',') : '';
    const sig = `${state.selectedId || 'none'}|${state.activeMachine}|${state.activeStage}|${Math.round(state.temperature)}|${state.docked}|${state.emoStop}|${mechSig}`;
    if (sig === this._lastInspectorSignature) return;
    this._lastInspectorSignature = sig;

    if (!mod) {
      this._renderInspectorOverview(state);
      return;
    }

    const machine = this.machines[mod.machineId];
    const isM62 = mod.machineId === 'm6242p';
    const isOfficial = String(mod.provenance || '').includes('공식');
    const stageObj = this.stages[mod.stageIndex] || this.stages[0];
    const isCurrentStage = mod.subsystemKey === state.activeSubsystemKey;
    const tZone = getThermalZone(state.temperature);

    const specRows = Object.entries(mod.specs || {})
      .map(
        ([k, v]) => `
        <tr>
          <th>${escapeHtml(k)}</th>
          <td>${escapeHtml(v)}</td>
        </tr>
      `
      )
      .join('');

    const mappedZone = resolveDetailZone(mod.id);
    const isStockerMod = isStockerModuleId(mod.id);

    // Linked mechatronics motor/sensor hardware modules for this 3D component
    const { modules: mechModules, tiers: mechTiers } = this._getMechatronicsCatalog();
    const bareSpecId = mod.specId || String(mod.id).replace(/^(m6242p|sth5800)-/, '');
    const linkedMech = mechModules.filter((mm) =>
      Array.isArray(mm.linked3dModules?.[mod.machineId]) &&
      mm.linked3dModules[mod.machineId].includes(bareSpecId)
    );
    const linkedMechHtml =
      linkedMech.length > 0
        ? `
      <section class="insp-card insp-hw-card">
        <div class="insp-hw-head">
          <h4>연동 모터 · 센서 사양 (${linkedMech.length})</h4>
          <button type="button" class="insp-hw-jump" data-action="open-upgrade-for-selected">업그레이드 →</button>
        </div>
        <div class="insp-hw-list">
          ${linkedMech
            .map((mm) => {
              const curTier = (tierMapForMod && tierMapForMod[mm.key]) || 'baseline';
              const tMeta = mechTiers[curTier] || MECHATRONICS_TIERS[curTier] || MECHATRONICS_TIERS.baseline;
              const stSpec = mm.states?.[curTier]?.shortSpecKo || '';
              return `
                <div class="insp-hw-item tier-${escapeHtml(curTier)}">
                  <div class="insp-hw-row">
                    <span class="insp-hw-name">${escapeHtml(mm.nameKo)}</span>
                    <span class="insp-tier-pill tier-${escapeHtml(curTier)}">${escapeHtml(tMeta.shortKo || tMeta.labelKo)}</span>
                  </div>
                  <div class="insp-hw-spec">${escapeHtml(stSpec)}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>`
        : '';

    this._els.inspectorBody.innerHTML = `
      <div class="insp-badges">
        <span class="insp-machine-badge ${isM62 ? 'badge-m62' : 'badge-sth'}">
          <span class="ms-dot ${isM62 ? 'dot-m62' : 'dot-sth'}"></span>
          ${escapeHtml(machine ? `${machine.brand} ${machine.modelName}` : mod.machineId)}
        </span>
        <span class="prov-badge ${isOfficial ? 'prov-official' : 'prov-standard'}">
          ${escapeHtml(mod.provenance || '표준 구조')}
        </span>
      </div>

      <div class="insp-title-block">
        <h3 class="insp-name-ko">${escapeHtml(mod.nameKo)}</h3>
        <div class="insp-name-en">${escapeHtml(mod.nameEn)}</div>
      </div>

      <div class="insp-live-strip">
        <div class="insp-live-cell">
          <span class="il-label">챔버 온도</span>
          <strong class="il-val ${tZone.cls}">${formatTemp(state.temperature)} (${tZone.label})</strong>
        </div>
        <div class="insp-live-cell">
          <span class="il-label">도킹 상태</span>
          <strong class="il-val ${state.docked ? 'txt-ok' : 'txt-warn'}">${state.docked ? '도킹 체결' : '언도킹'}</strong>
        </div>
        <div class="insp-live-cell">
          <span class="il-label">동작 공정</span>
          <strong class="il-val ${isCurrentStage ? 'txt-cyan' : ''}">
            ${isCurrentStage ? '● 현재 가동 중' : `STEP ${(mod.stageIndex ?? 0) + 1} · ${escapeHtml(stageObj?.shortKo || '')}`}
          </strong>
        </div>
      </div>

      <section class="insp-card">
        <h4>부위별 핵심 역할</h4>
        <p>${escapeHtml(mod.role)}</p>
      </section>

      <section class="insp-card">
        <h4>기계 구조 및 동작 원리</h4>
        <p>${escapeHtml(mod.principle)}</p>
      </section>

      <section class="insp-card">
        <h4>주요 사양</h4>
        <table class="insp-spec-table">
          <tbody>${specRows}</tbody>
        </table>
      </section>

      ${linkedMechHtml}

      ${
        mappedZone
          ? `<div class="insp-dual-cta">
               <button type="button" class="insp-detail-popup-btn" data-action="open-detail-for-selected">
                 🔍 상세 3D 팝업 보기
               </button>
               <button type="button" class="insp-upgrade-cta-btn" data-action="open-upgrade-for-selected">
                 ⚡ 모터·센서 업그레이드
               </button>
             </div>`
          : ''
      }
      ${
        isStockerMod
          ? `<button type="button" class="insp-stocker-cta-btn" data-action="open-stocker-popover">
               🗄 베이 역할 재할당
             </button>`
          : ''
      }

      <div class="insp-actions">
        <button type="button" class="insp-btn insp-btn-primary" data-action="focus-selected">카메라 집중</button>
        <button type="button" class="insp-btn" data-action="jump-module-stage" data-stage="${mod.stageIndex ?? 0}">관련 공정 이동</button>
        <button type="button" class="insp-btn insp-btn-ghost" data-action="deselect-module">닫기</button>
      </div>
    `;
  }

  _renderInspectorOverview(state) {
    if (state.activeMachine === 'compare') {
      const m62 = this.machines.m6242p;
      const sth = this.machines.sth5800;
      this._els.inspectorBody.innerHTML = `
        <div class="insp-empty-hero">
          <div class="insp-empty-badge">DUAL COMPARE MODE</div>
          <h3>양 기종 나란히 비교 모드</h3>
          <p>좌측 <strong>Advantest M6242P</strong>와 우측 <strong>SEMES STH-5800</strong>의 외형·기구·동작 사이클을 실시간 비교할 수 있습니다. 3D 부위나 좌측 탐색기를 클릭하면 상세 구조가 표시됩니다.</p>
        </div>
        <div class="insp-card">
          <h4><span class="ms-dot dot-m62"></span> ${escapeHtml(m62?.brand)} ${escapeHtml(m62?.modelName)}</h4>
          <p>${escapeHtml(m62?.summaryKo)}</p>
        </div>
        <div class="insp-card">
          <h4><span class="ms-dot dot-sth"></span> ${escapeHtml(sth?.brand)} ${escapeHtml(sth?.modelName)}</h4>
          <p>${escapeHtml(sth?.summaryKo)}</p>
        </div>
      `;
      return;
    }

    const m = this.machines[state.activeMachine] || this.machines.m6242p;
    const isM62 = m?.id === 'm6242p';
    this._els.inspectorBody.innerHTML = `
      <div class="insp-empty-hero">
        <span class="insp-machine-badge ${isM62 ? 'badge-m62' : 'badge-sth'}">
          <span class="ms-dot ${isM62 ? 'dot-m62' : 'dot-sth'}"></span>
          ${escapeHtml(m?.brand)} ${escapeHtml(m?.modelName)}
        </span>
        <h3>${escapeHtml(m?.fullNameKo)}</h3>
        <p>${escapeHtml(m?.summaryKo)}</p>
      </div>

      <section class="insp-card">
        <h4>핵심 마스터 사양</h4>
        <table class="insp-spec-table">
          <tbody>
            <tr><th>최대 처리량</th><td>${m?.maxUph?.toLocaleString('ko-KR')} UPH</td></tr>
            <tr><th>병렬도</th><td>${escapeHtml(m?.parallelismLabel)}</td></tr>
            <tr><th>온도 대역</th><td>${escapeHtml(m?.tempRange?.label)}</td></tr>
            <tr><th>도킹 시스템</th><td>${escapeHtml(m?.dockingType)}</td></tr>
            <tr><th>BIN 분류</th><td>${escapeHtml(m?.binConfig)}</td></tr>
          </tbody>
        </table>
      </section>

      <div class="insp-tip-box">
        <strong>사용 가이드</strong>
        <p>3D 뷰포트의 설비 부위, 떠 있는 3D 라벨, 또는 좌측 <strong>설비 구조 탐색기</strong>에서 원하는 모듈을 클릭하면 카메라가 자동 포커싱되고 상세 구조·동작 원리가 열립니다.</p>
      </div>
    `;
  }

  _syncBottomDock(state) {
    // Stage 1-line principle banner, timing mode pill & progress bar
    const isPhysics = (state.timingMode || 'physics') === 'physics';
    const m62Snap = computePhysicsSnapshot(state, 'm6242p');
    const sthSnap = computePhysicsSnapshot(state, 'sth5800');
    const activeSnap = state.activeMachine === 'sth5800' ? sthSnap : m62Snap;

    const stage = this.stages[state.activeStage] || this.stages[0];
    if (stage) {
      if (this._els.stageBadge) {
        this._els.stageBadge.textContent = `STEP 0${state.activeStage + 1}/0${this.stages.length}`;
      }
      if (this._els.stageName) this._els.stageName.textContent = stage.nameKo;
      if (this._els.stageDesc) this._els.stageDesc.textContent = stage.descriptionKo;
    }

    if (this._els.timingPill) {
      if (isPhysics) {
        if (state.activeMachine === 'compare') {
          this._els.timingPill.textContent = `실측 물리 · Test ${activeSnap.testTimeSec.toFixed(1)}s · M62 ${m62Snap.effectiveIndexSec.toFixed(1)}s / STH ${sthSnap.effectiveIndexSec.toFixed(1)}s`;
        } else {
          this._els.timingPill.textContent = `실측 물리 · Test ${activeSnap.testTimeSec.toFixed(1)}s + Idx ${activeSnap.effectiveIndexSec.toFixed(1)}s`;
        }
        this._els.timingPill.classList.remove('is-visual');
      } else {
        this._els.timingPill.textContent = '균등 시각화 · 12.0s';
        this._els.timingPill.classList.add('is-visual');
      }
    }

    if (this._els.progressFill) {
      const pct = Math.max(0, Math.min(100, (state.cyclePhase || 0) * 100));
      this._els.progressFill.style.width = `${pct.toFixed(1)}%`;
    }

    // 9-stage stepper active, completed & Stage-6 duration feedback
    if (this._els.pipeline) {
      this._els.pipeline.querySelectorAll('.pipe-step').forEach((btn) => {
        const idx = Number(btn.dataset.stageIndex);
        btn.classList.toggle('is-active', idx === state.activeStage);
        btn.classList.toggle('is-done', idx < state.activeStage);
        if (idx === 5) {
          const lbl = btn.querySelector('.pipe-label');
          if (lbl) {
            const baseLabel = this.stages[5]?.shortKo || '병렬 테스트';
            lbl.textContent = isPhysics ? `${baseLabel} ${Math.round(activeSnap.testTimeSec)}s` : baseLabel;
          }
        }
      });
    }

    // Play/Pause button
    if (this._els.btnPlayPause) {
      const running = state.playing && !state.emoStop && state.docked;
      this._els.btnPlayPause.textContent = running ? '⏸' : '▶';
      this._els.btnPlayPause.classList.toggle('is-playing', running);
      this._els.btnPlayPause.disabled = Boolean(state.emoStop);
    }

    // Speed readout, slider & preset pills (0.25x .. 20.0x)
    const speed = Number(state.speed) || 1.0;
    if (this._els.speedValue) {
      this._els.speedValue.textContent = formatSpeed(speed);
      this._els.speedValue.classList.toggle('is-fast', speed >= 5 && speed < 10);
      this._els.speedValue.classList.toggle('is-turbo', speed >= 10);
    }
    if (this._els.speedSlider && Math.abs(Number(this._els.speedSlider.value) - speed) > 0.001) {
      this._els.speedSlider.value = String(speed);
    }
    this.container.querySelectorAll('[data-speed]').forEach((btn) => {
      btn.classList.toggle('active', Math.abs(Number(btn.dataset.speed) - speed) < 0.01);
    });

    // Vision Auto-Teach & EMO buttons
    if (this._els.btnAutoTeach) {
      const supported = this._isAutoTeachSupported(state);
      this._els.btnAutoTeach.classList.toggle('is-active', Boolean(state.autoTeaching && supported));
      this._els.btnAutoTeach.disabled = Boolean(state.emoStop);
      this._els.btnAutoTeach.style.opacity = !state.emoStop && !supported ? '0.62' : '';
      this._els.btnAutoTeach.title = supported
        ? '비전 오토티칭 광학 정렬 데모 실행'
        : 'STH-5800 전용 (M6242 표준 비전 없음 — 비전 업그레이드 또는 STH-5800 전환 시 활성화)';
    }
    if (this._els.btnEmo) {
      this._els.btnEmo.classList.toggle('is-engaged', Boolean(state.emoStop));
    }

    // Temperature controls
    const temp = Math.round(state.temperature);
    const tZone = getThermalZone(temp);
    if (this._els.tempValue) {
      this._els.tempValue.textContent = formatTemp(temp);
      this._els.tempValue.className = `temp-readout ${tZone.cls}`;
    }
    if (this._els.tempZone) {
      this._els.tempZone.textContent = tZone.label;
      this._els.tempZone.className = `thermal-zone-badge ${tZone.cls}`;
    }
    if (this._els.tempSlider && Number(this._els.tempSlider.value) !== temp) {
      this._els.tempSlider.value = String(temp);
    }
    this.container.querySelectorAll('[data-temp]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.temp) === temp);
    });

    // Thermal Guardband & M6242P Range Advisory Tag (M6242: std -10~100°C, ext -40~125°C, LN2 cold -55°C [GATT10006])
    if (this._els.tempAdvisory) {
      const relevantM62 = state.activeMachine === 'm6242p' || state.activeMachine === 'compare';
      if (temp < -55) {
        const msg = relevantM62
          ? 'M62 LN2 옵션 -55~125°C 초과'
          : '설비 냉각 마진 (-40°/-55°C 512P 발열 보상)';
        this._els.tempAdvisory.hidden = false;
        this._els.tempAdvisory.className = `thermal-advisory ${relevantM62 ? 'adv-warn' : 'adv-info'}`;
        this._els.tempAdvisory.textContent = msg;
        this._els.tempAdvisory.title =
          '설비 냉각 마진 (-40°C / -55°C 실측 시 512P 자가발열 보상용 · M6242P LN2 저온 옵션 -55~125°C 초과)';
      } else if (temp < -40) {
        const msg = relevantM62
          ? 'M6242 -55°C LN2 저온 옵션 영역'
          : '설비 냉각 마진 (-40°/-55°C 512P 발열 보상)';
        this._els.tempAdvisory.hidden = false;
        this._els.tempAdvisory.className = 'thermal-advisory adv-info';
        this._els.tempAdvisory.textContent = msg;
        this._els.tempAdvisory.title =
          'M6242P -55°C LN2 저온 옵션(GATT10006 실물 확인) / 설비 냉각 마진 (-40°C·-55°C 실측 512P 발열 보상)';
      } else if (temp > 150) {
        const msg = relevantM62
          ? 'M62 확장 -55~125°C 초과'
          : '설비 가열 마진 (Grade 0 150°C 실측 마진)';
        this._els.tempAdvisory.hidden = false;
        this._els.tempAdvisory.className = `thermal-advisory ${relevantM62 ? 'adv-warn' : 'adv-info'}`;
        this._els.tempAdvisory.textContent = msg;
        this._els.tempAdvisory.title =
          '설비 가열 마진 (AEC-Q100 Grade 0 150°C 실측 마진 · M6242P 기본 -10~100°C / 확장·LN2 -55~125°C)';
      } else if (relevantM62 && temp > 125) {
        this._els.tempAdvisory.hidden = false;
        this._els.tempAdvisory.className = 'thermal-advisory adv-warn';
        this._els.tempAdvisory.textContent = 'M62 확장(-55~125°C) 초과';
        this._els.tempAdvisory.title =
          'M6242P 기본 -10~100°C / 확장·LN2 -55~125°C 초과 · STH-5800 전용 대역';
      } else if (relevantM62 && (temp < -10 || temp > 100)) {
        this._els.tempAdvisory.hidden = false;
        this._els.tempAdvisory.className = 'thermal-advisory adv-info';
        this._els.tempAdvisory.textContent = 'M62 확장 (-40~125°C)';
        this._els.tempAdvisory.title = 'M6242P 기본 -10~100°C 초과 · 확장 옵션 대역 (-40~125°C / LN2 -55°C)';
      } else {
        this._els.tempAdvisory.hidden = true;
        this._els.tempAdvisory.title = '';
      }
    }

    // ATE tester & docking controls
    this.container.querySelectorAll('[data-tester]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tester === state.testerType);
    });
    if (this._els.btnDocking) {
      this._els.btnDocking.textContent = state.docked ? '도킹 완료' : '언도킹 상태';
      this._els.btnDocking.classList.toggle('is-docked', Boolean(state.docked));
    }

    // Timing button label + Live Telemetry (UPH, PARA, TACT, Clock, BIN1/2/3, Yield)
    const m = state.metrics || {};
    const para = Number(state.parallelism ?? m.parallelism ?? 512);
    if (this._els.btnTimingTact) {
      this._els.btnTimingTact.textContent = isPhysics
        ? `${activeSnap.tactTimeSec.toFixed(1)}s`
        : '12.0s';
    }
    this._els.btnTimingPopover?.classList.toggle('is-physics', isPhysics);

    if (this._els.telUphBox) {
      if (state.activeMachine === 'compare') {
        const uM62 = formatUphCompact(m.m6242p?.uph || 0);
        const uSth = formatUphCompact(m.sth5800?.uph || 0);
        this._els.telUphBox.innerHTML = `
          <span class="tel-label">UPH 비교</span>
          <strong class="tel-val tel-val-compare">
            <span class="qs-m62">${uM62}</span><span class="tel-slash">/</span><span class="qs-sth">${uSth}</span>
          </strong>
        `;
      } else {
        this._els.telUphBox.innerHTML = `
          <span class="tel-label">UPH</span>
          <strong class="tel-val">${formatUphCompact(m.uph || 0)}</strong>
        `;
      }
    }
    if (this._els.telPara) this._els.telPara.textContent = `${para}P`;
    if (this._els.telTact) {
      if (!isPhysics) {
        this._els.telTact.textContent = '12.0s';
        if (this._els.telTactItem) this._els.telTactItem.title = '균등 시각화 모드 (12.0s 고정)';
      } else if (state.activeMachine === 'compare') {
        this._els.telTact.innerHTML = `<span class="qs-m62">${m62Snap.tactTimeSec.toFixed(1)}</span><span class="tel-slash">/</span><span class="qs-sth">${sthSnap.tactTimeSec.toFixed(1)}s</span>`;
        if (this._els.telTactItem) {
          this._els.telTactItem.title = `Test ${activeSnap.testTimeSec.toFixed(1)}s + M62 Idx ${m62Snap.effectiveIndexSec.toFixed(1)}s / STH Idx ${sthSnap.effectiveIndexSec.toFixed(1)}s`;
        }
      } else {
        this._els.telTact.textContent = `${activeSnap.tactTimeSec.toFixed(1)}s`;
        if (this._els.telTactItem) {
          this._els.telTactItem.title = `Test ${activeSnap.testTimeSec.toFixed(1)}s + Idx ${activeSnap.effectiveIndexSec.toFixed(1)}s`;
        }
      }
    }
    if (this._els.telClock) {
      this._els.telClock.textContent = formatSimClock(m.simClockSec ?? m.cycleTimeSec ?? 0);
    }
    if (this._els.telBin1) this._els.telBin1.textContent = (m.passCount || 0).toLocaleString('ko-KR');
    if (this._els.telBin2) this._els.telBin2.textContent = (m.retestCount || 0).toLocaleString('ko-KR');
    if (this._els.telBin3) this._els.telBin3.textContent = (m.failCount || 0).toLocaleString('ko-KR');
    if (this._els.telYield) this._els.telYield.textContent = `${Number(m.yieldPct ?? 96.5).toFixed(1)}%`;

    if (this._timingPopoverOpen) {
      this._syncTimingPopover(state);
    }
    if (this._stockerPopoverOpen) {
      this._syncStockerPopover(state);
    }
  }

  _syncStockerPopover(state) {
    const pop = this._els.stockerPopover;
    if (!pop) return;

    const cfg = state.stockerConfig || DEFAULT_STOCKER_CONFIG;
    const m62Arr = cfg.m6242p || DEFAULT_STOCKER_CONFIG.m6242p;
    const sthArr = cfg.sth5800 || DEFAULT_STOCKER_CONFIG.sth5800;
    const activeM = state.activeMachine || 'm6242p';

    // Preset active state
    pop.querySelectorAll('[data-stocker-preset]').forEach((btn) => {
      const p = this.stockerPresets.find((item) => item.id === btn.dataset.stockerPreset);
      if (!p) return;
      const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
      const match =
        activeM === 'm6242p'
          ? eq(m62Arr, p.m6242p)
          : activeM === 'sth5800'
            ? eq(sthArr, p.sth5800)
            : eq(m62Arr, p.m6242p) && eq(sthArr, p.sth5800);
      btn.classList.toggle('active', match);
    });

    // Click mode / brush active state
    pop.querySelectorAll('[data-stocker-brush]').forEach((btn) => {
      const b = btn.dataset.stockerBrush;
      const isAct = (b === 'cycle' && !this._stockerBrushRole) || b === this._stockerBrushRole;
      btn.classList.toggle('active', isAct);
    });

    const renderBayRow = (mId, arr, label, isCompare) => {
      const prefix = mId === 'sth5800' ? 'STK' : 'ST';
      const dotCls = mId === 'sth5800' ? 'dot-sth' : 'dot-m62';
      const cols = arr.length;
      return `
        <div class="sp-machine-block">
          ${
            isCompare
              ? `<div class="sp-machine-head"><span class="ms-dot ${dotCls}"></span><strong>${escapeHtml(label)}</strong><span>(${cols}베이)</span></div>`
              : ''
          }
          <div class="sp-bay-grid" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr));">
            ${arr
              .map((roleId, idx) => {
                const roleObj = this.stockerRoles[roleId] || DEFAULT_STOCKER_ROLES[roleId] || DEFAULT_STOCKER_ROLES.load;
                const defObj = DEFAULT_STOCKER_ROLES[roleId] || DEFAULT_STOCKER_ROLES.load;
                const shortTxt = defObj.shortKo || roleObj.labelKo;
                const dirTxt = defObj.dirKo || roleObj.dirKo || '';
                const code = `${prefix}${idx + 1}`;
                return `
                  <button type="button" class="sp-bay-card role-${escapeHtml(roleId)}" data-stocker-machine="${mId}" data-stocker-bay="${idx}" style="--role-hex:${roleObj.hex}" title="${code} 클릭하여 역할 변경 (${escapeHtml(roleObj.labelKo)} · ${escapeHtml(roleObj.dirKo || dirTxt)})">
                    <span class="sp-bay-led"></span>
                    <span class="sp-bay-code">${code}</span>
                    <span class="sp-bay-role">${escapeHtml(shortTxt)}</span>
                    <span class="sp-bay-dir">${escapeHtml(dirTxt)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    };

    const summarize = (label, arr, dotCls) => {
      const c = { load: 0, empty: 0, pass: 0, retest: 0, fail: 0 };
      for (const r of arr) if (r in c) c[r]++;
      return `
        <div class="sp-sum-line">
          ${label ? `<span class="sp-sum-m"><i class="ms-dot ${dotCls}"></i>${label}</span>` : ''}
          <span><i class="sp-bdot" style="background:#38BDF8"></i>Load <strong>${c.load}</strong></span>
          <span><i class="sp-bdot" style="background:#E2E8F0"></i>Empty <strong>${c.empty}</strong></span>
          <span><i class="sp-bdot" style="background:#22C55E"></i>BIN1 <strong>${c.pass}</strong></span>
          <span><i class="sp-bdot" style="background:#F59E0B"></i>BIN2 <strong>${c.retest}</strong></span>
          <span><i class="sp-bdot" style="background:#EF4444"></i>BIN3 <strong>${c.fail}</strong></span>
        </div>
      `;
    };

    if (this._els.spBaysWrap) {
      if (activeM === 'compare') {
        this._els.spBaysWrap.innerHTML =
          renderBayRow('m6242p', m62Arr, 'Advantest M6242P', true) +
          renderBayRow('sth5800', sthArr, 'SEMES STH-5800', true);
      } else if (activeM === 'sth5800') {
        this._els.spBaysWrap.innerHTML = renderBayRow('sth5800', sthArr, 'SEMES STH-5800', false);
      } else {
        this._els.spBaysWrap.innerHTML = renderBayRow('m6242p', m62Arr, 'Advantest M6242P', false);
      }
    }

    if (this._els.spSummary) {
      if (activeM === 'compare') {
        this._els.spSummary.innerHTML =
          summarize('M6242P', m62Arr, 'dot-m62') + summarize('STH-5800', sthArr, 'dot-sth');
      } else if (activeM === 'sth5800') {
        this._els.spSummary.innerHTML = summarize('', sthArr, 'dot-sth');
      } else {
        this._els.spSummary.innerHTML = summarize('', m62Arr, 'dot-m62');
      }
    }
  }

  _syncTimingPopover(state) {
    const pop = this._els.timingPopover;
    if (!pop) return;

    const mode = state.timingMode || 'physics';
    const isPhysics = mode === 'physics';
    const m62Snap = computePhysicsSnapshot(state, 'm6242p');
    const sthSnap = computePhysicsSnapshot(state, 'sth5800');
    const activeSnap = state.activeMachine === 'sth5800' ? sthSnap : m62Snap;

    pop.querySelectorAll('[data-timing-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.timingMode === mode);
    });

    if (this._els.tpVisualNote) this._els.tpVisualNote.hidden = isPhysics;
    if (this._els.tpPhysicsControls) {
      this._els.tpPhysicsControls.classList.toggle('is-dimmed', !isPhysics);
    }

    // Highlight matching engineering preset
    pop.querySelectorAll('[data-timing-preset]').forEach((btn) => {
      const p = this.timingPresets.find((item) => item.id === btn.dataset.timingPreset);
      const match =
        Boolean(p) &&
        isPhysics &&
        Math.abs(p.testTimeSec - activeSnap.testTimeSec) < 0.05 &&
        Number(p.parallelism) === activeSnap.parallelism &&
        Math.abs((p.indexTimeSec?.m6242p ?? 3.7) - m62Snap.baseIdx) < 0.05 &&
        Math.abs((p.indexTimeSec?.sth5800 ?? 5.6) - sthSnap.baseIdx) < 0.05;
      btn.classList.toggle('active', match);
    });

    // Sliders & readouts
    if (this._els.tpTestVal) this._els.tpTestVal.textContent = `${activeSnap.testTimeSec.toFixed(1)}s`;
    if (this._els.tpTestSlider && Math.abs(Number(this._els.tpTestSlider.value) - activeSnap.testTimeSec) > 0.05) {
      this._els.tpTestSlider.value = String(activeSnap.testTimeSec);
    }
    if (this._els.tpIdxM62Val) this._els.tpIdxM62Val.textContent = `${m62Snap.baseIdx.toFixed(1)}s`;
    if (this._els.tpIdxM62Slider && Math.abs(Number(this._els.tpIdxM62Slider.value) - m62Snap.baseIdx) > 0.02) {
      this._els.tpIdxM62Slider.value = String(m62Snap.baseIdx);
    }
    if (this._els.tpIdxSthVal) this._els.tpIdxSthVal.textContent = `${sthSnap.baseIdx.toFixed(1)}s`;
    if (this._els.tpIdxSthSlider && Math.abs(Number(this._els.tpIdxSthSlider.value) - sthSnap.baseIdx) > 0.02) {
      this._els.tpIdxSthSlider.value = String(sthSnap.baseIdx);
    }

    pop.querySelectorAll('[data-parallelism]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.parallelism) === activeSnap.parallelism);
    });

    // Breakdown bar & bottleneck badge
    const testPct = activeSnap.tactTimeSec > 0 ? (activeSnap.testTimeSec / activeSnap.tactTimeSec) * 100 : 90;
    const idxPct = Math.max(0, 100 - testPct);
    if (this._els.tpBarTest) this._els.tpBarTest.style.width = `${testPct.toFixed(1)}%`;
    if (this._els.tpBarIdx) this._els.tpBarIdx.style.width = `${idxPct.toFixed(1)}%`;
    if (this._els.tpPctTest) this._els.tpPctTest.textContent = `${testPct.toFixed(1)}%`;
    if (this._els.tpPctIdx) this._els.tpPctIdx.textContent = `${idxPct.toFixed(1)}%`;

    if (this._els.tpBottleneckBadge) {
      let bnText = '균형';
      let bnCls = 'bn-balanced';
      if (testPct > 75) {
        bnText = 'Test Time 지배';
        bnCls = 'bn-test';
      } else if (testPct < 50) {
        bnText = 'Index 병목';
        bnCls = 'bn-index';
      }
      this._els.tpBottleneckBadge.textContent = bnText;
      this._els.tpBottleneckBadge.className = `tp-bottleneck-badge ${bnCls}`;
    }

    // Exact live formula lines for both M6242P & STH-5800 (including P&P mechanical ceiling)
    if (this._els.tpFormulaBox) {
      const m62Tag = m62Snap.isCapped ? ' (P&P 상한)' : '';
      const sthTag = sthSnap.isCapped ? ' (P&P 상한)' : '';
      this._els.tpFormulaBox.innerHTML = `
        <div class="tp-formula-line ${state.activeMachine === 'm6242p' ? 'is-focused' : ''}">
          <span class="ms-dot dot-m62"></span>
          <span class="tp-fm-name">M6242P</span>
          <code>3600 × ${m62Snap.parallelism}P ÷ (${m62Snap.testTimeSec.toFixed(1)}s + ${m62Snap.effectiveIndexSec.toFixed(1)}s)${m62Tag}</code>
          <strong class="qs-m62">= ${formatUphCompact(m62Snap.theoreticalUph)} UPH</strong>
        </div>
        <div class="tp-formula-line ${state.activeMachine === 'sth5800' ? 'is-focused' : ''}">
          <span class="ms-dot dot-sth"></span>
          <span class="tp-fm-name">STH-5800</span>
          <code>3600 × ${sthSnap.parallelism}P ÷ (${sthSnap.testTimeSec.toFixed(1)}s + ${sthSnap.effectiveIndexSec.toFixed(1)}s)${sthTag}</code>
          <strong class="qs-sth">= ${formatUphCompact(sthSnap.theoreticalUph)} UPH</strong>
        </div>
      `;
    }
  }

  /**
   * 60fps floating 3D label projection updater (reuses DOM nodes, zero per-frame creation).
   * Automatically declutters in compare mode and avoids overlapping open HUD chrome.
   *
   * @param {Array<{ id: string, machineId: string, x: number, y: number, visible: boolean, distance: number, meta: object }>} projectedPositions
   */
  updateLabels(projectedPositions) {
    if (!this.labelsLayer) return;

    // Hide all labels cleanly when any modal is open or empty list
    if (
      !projectedPositions ||
      projectedPositions.length === 0 ||
      this._activeModal ||
      this.detailModal?.isOpen() ||
      this.innovationModal?.isOpen()
    ) {
      for (const node of this._labelNodes.values()) {
        if (node.style.display !== 'none') node.style.display = 'none';
      }
      return;
    }

    const state = this.simState.get();
    const isCompare = state.activeMachine === 'compare';
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    // Keep entire pill (accounting for translate(-50%, -50%)) strictly inside unobstructed 3D viewport
    const safeLeft = this._leftOpen ? 308 : 44;
    const safeRight = this._rightOpen ? vw - 362 : vw - 44;
    const safeTop = 148;
    const safeBottom = vh - 166;
    const defaultEstW = isCompare ? 196 : 168;

    // Score & prioritize candidates: Selected > Hovered > Active Stage > Closest distance
    const candidates = [];
    for (let i = 0; i < projectedPositions.length; i++) {
      const item = projectedPositions[i];
      if (!item.visible) continue;

      const existingNode = this._labelNodes.get(item.id);
      const cachedW = existingNode
        ? Number(existingNode.dataset[isCompare ? 'wCmp' : 'wSgl'] || existingNode.offsetWidth || defaultEstW)
        : defaultEstW;
      const halfW = cachedW * 0.5 + 8;

      if (
        item.x - halfW < safeLeft ||
        item.x + halfW > safeRight ||
        item.y - 14 < safeTop ||
        item.y + 14 > safeBottom
      ) {
        continue;
      }

      const isSelected = item.id === state.selectedId;
      const isHovered = item.id === state.hoveredId;
      const isStageActive = item.meta?.subsystemKey === state.activeSubsystemKey;
      const isEnclosure = Boolean(item.meta?.isEnclosure);

      // Skip outer enclosure pill unless selected/hovered so internal modules breathe cleanly
      if (isEnclosure && !isSelected && !isHovered) continue;

      const priority =
        (isSelected ? 1000 : 0) +
        (isHovered ? 500 : 0) +
        (isStageActive ? 200 : 0) -
        (item.distance || 0);

      candidates.push({ item, priority, isSelected, isHovered, isStageActive, existingNode, estW: cachedW });
    }

    candidates.sort((a, b) => b.priority - a.priority);

    // Greedy screen-space collision decluttering using actual pill bounding widths
    const maxLabels = isCompare ? 12 : 10;
    const minDy = 30;
    const placed = [];
    const visibleIds = new Set();

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (placed.length >= maxLabels && !c.isSelected && !c.isHovered) break;

      let overlaps = false;
      if (!c.isSelected && !c.isHovered) {
        for (let j = 0; j < placed.length; j++) {
          const p = placed[j];
          const minDx = (c.estW + p.w) * 0.5 + 12;
          if (Math.abs(c.item.x - p.x) < minDx && Math.abs(c.item.y - p.y) < minDy) {
            overlaps = true;
            break;
          }
        }
      }
      if (overlaps) continue;

      let node = c.existingNode;
      if (!node) {
        node = this._createLabelNode(c.item);
        this.labelsLayer.appendChild(node);
        this._labelNodes.set(c.item.id, node);
      }

      node.classList.toggle('is-selected', c.isSelected);
      node.classList.toggle('is-hovered', c.isHovered);
      node.classList.toggle('is-stage-active', c.isStageActive);
      const wasCompare = node.classList.contains('is-compare');
      if (wasCompare !== isCompare) {
        node.classList.toggle('is-compare', isCompare);
        if (COMPARE_LABEL_OVERRIDES[c.item.id]) {
          const txtEl = node.querySelector('.label-txt');
          if (txtEl) {
            txtEl.textContent = isCompare
              ? COMPARE_LABEL_OVERRIDES[c.item.id]
              : SHORT_LABEL_OVERRIDES[c.item.id] || txtEl.textContent;
          }
        }
      }

      if (node.style.display !== 'flex') node.style.display = 'flex';
      const wKey = isCompare ? 'wCmp' : 'wSgl';
      let finalW = Number(node.dataset[wKey] || 0);
      if (!finalW) {
        finalW = node.offsetWidth || c.estW;
        if (node.offsetWidth > 0) node.dataset[wKey] = String(node.offsetWidth);
      }

      // Final exact edge check on first measurement so even frame 1 never clips HUD edges
      const finalHalfW = finalW * 0.5 + 8;
      if (c.item.x - finalHalfW < safeLeft || c.item.x + finalHalfW > safeRight) {
        node.style.display = 'none';
        continue;
      }

      placed.push({ x: c.item.x, y: c.item.y, w: finalW });
      visibleIds.add(c.item.id);

      node.style.transform = `translate3d(${c.item.x.toFixed(1)}px, ${c.item.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }

    for (const [id, node] of this._labelNodes.entries()) {
      if (!visibleIds.has(id) && node.style.display !== 'none') {
        node.style.display = 'none';
      }
    }
  }

  _createLabelNode(item) {
    const isM62 = item.machineId === 'm6242p';
    const mod = this._moduleMap.get(item.id) || item.meta || {};
    const rawName = mod.nameKo || item.id;
    const shortName =
      SHORT_LABEL_OVERRIDES[item.id] ||
      rawName.split('(')[0].split('&')[0].split('·')[0].trim();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `label-pill ${isM62 ? 'label-m62' : 'label-sth'}`;
    btn.dataset.labelId = item.id;
    btn.innerHTML = `
      <span class="label-mtag">${isM62 ? 'M62' : 'STH'}</span>
      <span class="label-dot"></span>
      <span class="label-txt">${escapeHtml(shortName)}</span>
    `;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const alreadySelected = item.id === this.simState.selectedId;
      this.sceneManager.selectComponent(item.id, { focus: true });
      this._setRightOpen(true);
      if (alreadySelected) {
        this._maybeOpenDetailPopupForModule(item.id);
      }
    });
    return btn;
  }

  dispose() {
    this._unsub?.();
    this._unsubMechTiers?.();
    this._unsubMechApplied?.();
    if (this._hwPulseTimer) {
      clearTimeout(this._hwPulseTimer);
      this._hwPulseTimer = null;
    }
    if (this._noticeTimer) {
      clearTimeout(this._noticeTimer);
      this._noticeTimer = null;
    }
    this.detailModal?.dispose?.();
    this.innovationModal?.dispose?.();
    if (this.container) {
      this.container.removeEventListener('click', this._onClick);
      this.container.removeEventListener('input', this._onInput);
      this.container.removeEventListener('change', this._onChange);
      this.container.innerHTML = '';
    }
    document.removeEventListener('pointerdown', this._onDocumentPointerDown);
    window.removeEventListener('keydown', this._onKeyDown);
    if (this.labelsLayer) {
      this.labelsLayer.innerHTML = '';
    }
    this._labelNodes.clear();
  }
}
