import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createLoaderScene } from './detailScenes/loaderScene.js';
import { createLoadingScene } from './detailScenes/loadingScene.js';
import { createSoakScene } from './detailScenes/soakScene.js';
import { createContactScene } from './detailScenes/contactScene.js';
import { createUnloadingScene } from './detailScenes/unloadingScene.js';
import { createTestTrayScene } from './detailScenes/testTrayScene.js';
import { ZONE_CONTENT } from './detailScenes/zoneContent.js';

/**
 * Exact Export Contract — 6 Interactive Close-Up Subsystem Zones.
 */
export const DETAIL_ZONES = [
  { key: 'loader', labelKo: '스토커부', labelEn: 'Tray Stocker (Load/BIN)', icon: '📦' },
  { key: 'loading', labelKo: '로딩부', labelEn: 'Loading P&P', icon: '🦾' },
  { key: 'soak', labelKo: 'SOAK부', labelEn: 'Soak Chamber', icon: '🌡️' },
  { key: 'contact', labelKo: '컨택부', labelEn: 'Test Site & Contact', icon: '⚡' },
  { key: 'unloading', labelKo: '언로딩부', labelEn: 'Unloading & BIN Sort', icon: '🎯' },
  { key: 'test-tray', labelKo: '테스트 트레이', labelEn: '512P Carrier Tray', icon: '🔲' },
];

/**
 * Exact Export Contract — Module/Spec ID -> Detail Zone Key mapping.
 */
export const DETAIL_ZONE_MAP = {
  'loader-stocker': 'loader',
  'input-loader': 'loader',
  'unloader-bin-stocker': 'loader',
  'output-unloader': 'loader',
  'load-complex-arm': 'loading',
  'input-picker': 'loading',
  'align-vision-unit': 'loading',
  'vision-autoteach': 'loading',
  'soak-chamber': 'soak',
  'desoak-chamber': 'soak',
  'test-site-contact': 'contact',
  'pusher-match-kit': 'contact',
  'tester-docking': 'contact',
  'test-site-chamber': 'contact',
  'pusher-matchplate': 'contact',
  'vertical-docking': 'contact',
  'unload-complex-arm': 'unloading',
  'output-picker': 'unloading',
  'test-tray-shuttle': 'test-tray',
  'test-tray-loop': 'test-tray',
};

const VALID_ZONE_KEYS = new Set(DETAIL_ZONES.map((z) => z.key));

const SCENE_BUILDERS = {
  loader: createLoaderScene,
  loading: createLoadingScene,
  soak: createSoakScene,
  contact: createContactScene,
  unloading: createUnloadingScene,
  'test-tray': createTestTrayScene,
};

/**
 * Resolves a module ID (`m6242p-soak-chamber`), spec ID (`soak-chamber`), or direct
 * detail zone key (`soak`) into a canonical `zoneKey`, or `null` if unmapped.
 *
 * @param {string|null|undefined} moduleIdOrSpecId
 * @returns {string|null}
 */
export function resolveDetailZone(moduleIdOrSpecId) {
  if (!moduleIdOrSpecId || typeof moduleIdOrSpecId !== 'string') return null;
  if (VALID_ZONE_KEYS.has(moduleIdOrSpecId)) return moduleIdOrSpecId;
  const stripped = moduleIdOrSpecId.replace(/^(m6242p|sth5800)-/, '');
  return DETAIL_ZONE_MAP[stripped] || DETAIL_ZONE_MAP[moduleIdOrSpecId] || null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SDM_STYLES = `
/* ==========================================================================
   SubsystemDetailModal (.sdm-*) — Cleanroom 3D Close-Up Engineering Popup
   ========================================================================== */
.sdm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(4, 9, 18, 0.78);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s ease;
  font-family: var(--font-sans, 'Pretendard', 'Noto Sans KR', 'Malgun Gothic', 'Segoe UI', system-ui, sans-serif);
  color: #f1f5f9;
}

.sdm-backdrop.is-open {
  opacity: 1;
  pointer-events: auto;
}

.sdm-dialog {
  width: min(92vw, 1320px);
  height: min(88vh, 840px);
  display: flex;
  flex-direction: column;
  background: rgba(10, 16, 28, 0.96);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 16px;
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(56, 189, 248, 0.08) inset;
  overflow: hidden;
  transform: translateY(10px) scale(0.985);
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.sdm-backdrop.is-open .sdm-dialog {
  transform: translateY(0) scale(1);
}

/* Header */
.sdm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  background: linear-gradient(180deg, rgba(16, 26, 44, 0.96), rgba(11, 18, 32, 0.94));
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  flex-shrink: 0;
}

.sdm-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.sdm-title-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.3);
  flex-shrink: 0;
}

.sdm-title-block {
  min-width: 0;
}

.sdm-kicker {
  font-family: var(--font-mono, 'JetBrains Mono', 'Consolas', monospace);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #38bdf8;
  text-transform: uppercase;
  line-height: 1.2;
}

.sdm-title {
  font-size: 16px;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sdm-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

/* Machine Switcher */
.sdm-machine-switch {
  display: inline-flex;
  align-items: center;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 9px;
  padding: 3px;
  gap: 3px;
}

.sdm-machine-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  color: #94a3b8;
  background: transparent;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.16s ease;
}

.sdm-machine-btn:hover {
  color: #f1f5f9;
  background: rgba(148, 163, 184, 0.1);
}

.sdm-machine-btn.is-active[data-machine="m6242p"] {
  color: #fff;
  background: rgba(166, 25, 46, 0.36);
  border-color: rgba(251, 113, 133, 0.65);
  box-shadow: 0 0 12px rgba(166, 25, 46, 0.35);
}

.sdm-machine-btn.is-active[data-machine="sth5800"] {
  color: #fff;
  background: rgba(11, 77, 162, 0.42);
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: 0 0 12px rgba(11, 77, 162, 0.35);
}

.sdm-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.sdm-dot-m62 { background: #fb7185; box-shadow: 0 0 6px #fb7185; }
.sdm-dot-sth { background: #38bdf8; box-shadow: 0 0 6px #38bdf8; }

.sdm-close-btn {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 700;
  color: #cbd5e1;
  background: rgba(30, 41, 59, 0.75);
  border: 1px solid rgba(148, 163, 184, 0.24);
  cursor: pointer;
  transition: all 0.15s ease;
}

.sdm-close-btn:hover {
  color: #fff;
  background: rgba(239, 68, 68, 0.28);
  border-color: rgba(248, 113, 113, 0.6);
}

/* 6-Zone Tab Bar */
.sdm-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: rgba(8, 14, 25, 0.92);
  border-bottom: 1px solid rgba(148, 163, 184, 0.16);
  overflow-x: auto;
  flex-shrink: 0;
}

.sdm-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 700;
  color: #94a3b8;
  background: rgba(18, 28, 46, 0.65);
  border: 1px solid rgba(148, 163, 184, 0.16);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.16s ease;
}

.sdm-tab-btn:hover {
  color: #f1f5f9;
  border-color: rgba(148, 163, 184, 0.36);
  background: rgba(30, 44, 68, 0.85);
}

.sdm-tab-btn.is-active {
  color: #ffffff;
  background: linear-gradient(135deg, rgba(14, 165, 233, 0.28), rgba(37, 99, 235, 0.3));
  border-color: rgba(56, 189, 248, 0.72);
  box-shadow: 0 0 14px rgba(56, 189, 248, 0.22);
}

.sdm-tab-en {
  font-size: 10.5px;
  font-weight: 600;
  color: #64748b;
  font-family: var(--font-mono, 'JetBrains Mono', monospace);
}

.sdm-tab-btn.is-active .sdm-tab-en {
  color: #bae6fd;
}

/* Main Split Body: Left 64% 3D Viewport / Right 36% Engineering Panel */
.sdm-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 64% 36%;
  overflow: hidden;
}

/* Left 3D Viewport */
.sdm-viewport-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: radial-gradient(circle at 50% 42%, #132038 0%, #0b1322 72%, #070d18 100%);
  border-right: 1px solid rgba(148, 163, 184, 0.18);
  overflow: hidden;
}

.sdm-canvas-host {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.sdm-canvas-host canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
}

.sdm-canvas-host canvas:active {
  cursor: grabbing;
}

/* 3D Callout Overlay Layer */
.sdm-callouts-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 4;
}

.sdm-callout-pin {
  position: absolute;
  transform: translate(-50%, -100%);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: #e2e8f0;
  background: rgba(9, 15, 28, 0.84);
  border: 1px solid rgba(56, 189, 248, 0.45);
  box-shadow: 0 4px 14px rgba(2, 6, 23, 0.65);
  white-space: nowrap;
  backdrop-filter: blur(6px);
  transition: opacity 0.15s ease;
}

.sdm-callout-pin::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 6px #38bdf8;
}

/* Top-Left Live Status Overlay */
.sdm-vp-top {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  pointer-events: none;
  z-index: 6;
}

.sdm-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 10px;
  background: rgba(8, 14, 26, 0.86);
  border: 1px solid rgba(56, 189, 248, 0.34);
  backdrop-filter: blur(8px);
  font-size: 12px;
  font-weight: 700;
  color: #f8fafc;
  box-shadow: 0 8px 20px rgba(2, 6, 23, 0.45);
}

.sdm-live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 8px #22c55e;
  animation: sdmPulse 1.6s ease-in-out infinite;
}

.sdm-live-dot.is-paused {
  background: #f59e0b;
  box-shadow: 0 0 6px #f59e0b;
  animation: none;
}

@keyframes sdmPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.85); }
}

.sdm-telemetry-pill {
  padding: 6px 11px;
  border-radius: 10px;
  background: rgba(8, 14, 26, 0.84);
  border: 1px solid rgba(148, 163, 184, 0.24);
  backdrop-filter: blur(8px);
  font-family: var(--font-mono, 'JetBrains Mono', monospace);
  font-size: 11px;
  font-weight: 600;
  color: #bae6fd;
  text-align: right;
}

/* Bottom Viewport Controls Bar */
.sdm-vp-controls {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border-radius: 11px;
  background: rgba(8, 14, 26, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.24);
  backdrop-filter: blur(10px);
  box-shadow: 0 12px 28px rgba(2, 6, 23, 0.56);
  z-index: 6;
  max-width: calc(100% - 20px);
  flex-wrap: nowrap;
  justify-content: center;
}

.sdm-ctrl-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 700;
  color: #cbd5e1;
  background: rgba(30, 41, 59, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.2);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.sdm-ctrl-btn:hover {
  color: #ffffff;
  border-color: rgba(56, 189, 248, 0.5);
  background: rgba(30, 58, 95, 0.7);
}

.sdm-ctrl-btn.is-active {
  color: #061322;
  background: #38bdf8;
  border-color: #7dd3fc;
}

.sdm-ctrl-divider {
  width: 1px;
  height: 18px;
  background: rgba(148, 163, 184, 0.22);
  margin: 0 2px;
  flex-shrink: 0;
}

.sdm-slider-group {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 3px;
  font-size: 11px;
  font-weight: 700;
  color: #94a3b8;
  font-family: var(--font-mono, 'JetBrains Mono', monospace);
  white-space: nowrap;
}

.sdm-slider-group input[type="range"] {
  width: 60px;
  accent-color: #38bdf8;
  cursor: pointer;
}

.sdm-vp-hint {
  position: absolute;
  bottom: 52px;
  right: 14px;
  font-size: 10px;
  color: rgba(148, 163, 184, 0.65);
  pointer-events: none;
  z-index: 5;
}

/* Right Engineering Explanation Panel */
.sdm-info-panel {
  height: 100%;
  overflow-y: auto;
  padding: 16px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: rgba(10, 16, 28, 0.92);
}

.sdm-summary {
  font-size: 12.8px;
  line-height: 1.62;
  color: #cbd5e1;
  background: rgba(18, 28, 46, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 10px;
  padding: 11px 13px;
}

.sdm-spec-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 9px;
}

.sdm-spec-chip {
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  color: #e0f2fe;
  background: rgba(14, 165, 233, 0.16);
  border: 1px solid rgba(56, 189, 248, 0.34);
}

.sdm-spec-chip.is-m62 {
  color: #ffe4e6;
  background: rgba(166, 25, 46, 0.24);
  border-color: rgba(251, 113, 133, 0.44);
}

.sdm-sec-title {
  font-size: 12px;
  font-weight: 800;
  color: #f8fafc;
  letter-spacing: 0.02em;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 7px;
}

.sdm-sec-sub {
  font-family: var(--font-mono, monospace);
  font-size: 10px;
  font-weight: 600;
  color: #64748b;
}

/* Operating Steps */
.sdm-steps {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sdm-step-card {
  display: grid;
  grid-template-columns: 24px 1fr;
  gap: 9px;
  padding: 8px 10px;
  border-radius: 9px;
  background: rgba(15, 23, 42, 0.74);
  border: 1px solid rgba(148, 163, 184, 0.14);
  transition: all 0.2s ease;
}

.sdm-step-card.is-current {
  background: rgba(14, 165, 233, 0.14);
  border-color: rgba(56, 189, 248, 0.58);
  box-shadow: 0 0 14px rgba(56, 189, 248, 0.14);
}

.sdm-step-num {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  font-weight: 800;
  color: #94a3b8;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.2);
}

.sdm-step-card.is-current .sdm-step-num {
  color: #061322;
  background: #38bdf8;
  border-color: #7dd3fc;
}

.sdm-step-title {
  font-size: 12.2px;
  font-weight: 700;
  color: #f1f5f9;
  margin-bottom: 2px;
}

.sdm-step-desc {
  font-size: 11.5px;
  line-height: 1.48;
  color: #94a3b8;
}

.sdm-step-card.is-current .sdm-step-desc {
  color: #dbeafe;
}

/* Color-Synced Legend */
.sdm-legend {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sdm-legend-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 6px 9px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.56);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.sdm-swatch {
  width: 11px;
  height: 11px;
  border-radius: 3px;
  margin-top: 3px;
  flex-shrink: 0;
  box-shadow: 0 0 6px rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.28);
}

.sdm-legend-name {
  font-size: 12px;
  font-weight: 700;
  color: #e2e8f0;
  line-height: 1.3;
}

.sdm-legend-desc {
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.4;
}

/* Machine Comparison Box */
.sdm-diff-grid {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.sdm-diff-card {
  padding: 9px 11px;
  border-radius: 9px;
  background: rgba(15, 23, 42, 0.65);
  border: 1px solid rgba(148, 163, 184, 0.16);
  transition: all 0.18s ease;
}

.sdm-diff-card.is-active-m62 {
  background: rgba(166, 25, 46, 0.16);
  border-color: rgba(251, 113, 133, 0.52);
}

.sdm-diff-card.is-active-sth {
  background: rgba(11, 77, 162, 0.2);
  border-color: rgba(56, 189, 248, 0.52);
}

.sdm-diff-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.8px;
  font-weight: 800;
  color: #f8fafc;
  margin-bottom: 4px;
}

.sdm-active-badge {
  margin-left: auto;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.22);
  color: #bae6fd;
}

.sdm-diff-card.is-active-m62 .sdm-active-badge {
  background: rgba(251, 113, 133, 0.24);
  color: #fecdd3;
}

.sdm-diff-text {
  font-size: 11.5px;
  line-height: 1.5;
  color: #cbd5e1;
}

@media (max-width: 980px) {
  .sdm-body {
    grid-template-columns: 1fr;
    grid-template-rows: 54% 46%;
  }
  .sdm-viewport-wrap {
    border-right: none;
    border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  }
}
`;

function injectScopedStyles() {
  if (document.getElementById('sdm-styles')) return;
  const styleEl = document.createElement('style');
  styleEl.id = 'sdm-styles';
  styleEl.textContent = SDM_STYLES;
  document.head.appendChild(styleEl);
}

/**
 * Interactive 3D Close-Up Subsystem Detail Modal.
 * Mounts a dedicated WebGLRenderer + OrbitControls on open() and fully disposes
 * every WebGL resource on close() so zero GPU contexts leak.
 */
export class SubsystemDetailModal {
  /**
   * @param {{ simState?: object, machines?: object }} options
   */
  constructor({ simState = null, machines = null } = {}) {
    this.simState = simState;
    this.machines = machines;

    this._open = false;
    this._disposed = false;
    this._zoneKey = 'loader';
    this._machineId = 'm6242p';
    this._playing = true;
    this._exploded = false;
    this._explodeFactor = 0;
    this._showCallouts = true;
    this._speed = this._readSimSpeed();
    this._lastStepIndex = -1;

    // DOM elements
    this._backdrop = null;
    this._dialog = null;
    this._canvasHost = null;
    this._calloutsLayer = null;
    this._calloutNodes = [];
    this._infoPanel = null;
    this._statusEl = null;
    this._liveDotEl = null;
    this._telemetryEl = null;
    this._titleIconEl = null;
    this._kickerEl = null;
    this._titleEl = null;
    this._tabsWrap = null;
    this._machineSwitch = null;
    this._playBtn = null;
    this._explodeBtn = null;
    this._calloutBtn = null;
    this._speedSlider = null;
    this._speedValEl = null;
    this._tempGroup = null;
    this._tempSlider = null;
    this._tempValEl = null;

    // Dedicated Three.js resources (allocated ONLY while modal is open!)
    this._renderer = null;
    this._scene = null;
    this._camera = null;
    this._controls = null;
    this._envTarget = null;
    this._diorama = null;
    this._rafId = null;
    this._resizeObserver = null;
    this._lastTime = 0;
    this._tmpVec3 = new THREE.Vector3();

    // Unsubscribe hooks
    this._unsubSim = [];
    this._onKeyDown = this._handleKeyDown.bind(this);

    injectScopedStyles();
    this._mountDom();
    this._bindSimState();
  }

  _readSimSpeed() {
    const s = Number(this.simState?.speed);
    return Number.isFinite(s) && s > 0 ? Math.min(4, Math.max(0.25, s)) : 1.0;
  }

  _readSimTemp() {
    const t = Number(this.simState?.temperature);
    return Number.isFinite(t) ? t : 85;
  }

  _bindSimState() {
    if (!this.simState || typeof this.simState.on !== 'function') return;
    this._unsubSim.push(
      this.simState.on('speed', (val) => {
        const clamped = Math.min(4, Math.max(0.25, Number(val) || 1));
        this._speed = clamped;
        if (this._speedSlider) this._speedSlider.value = String(clamped);
        if (this._speedValEl) this._speedValEl.textContent = `${clamped.toFixed(2).replace(/\.00$/, '.0')}×`;
      })
    );
    this._unsubSim.push(
      this.simState.on('temperature', (val) => {
        const t = Math.round(Number(val) || 85);
        if (this._tempSlider) this._tempSlider.value = String(t);
        if (this._tempValEl) this._tempValEl.textContent = `${t > 0 ? '+' : ''}${t}°C`;
      })
    );
  }

  _mountDom() {
    const backdrop = document.createElement('div');
    backdrop.className = 'sdm-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', '서브시스템 3D 상세 동작 팝업');

    backdrop.innerHTML = `
      <div class="sdm-dialog">
        <header class="sdm-header">
          <div class="sdm-header-left">
            <div class="sdm-title-icon" data-sdm="icon">📦</div>
            <div class="sdm-title-block">
              <div class="sdm-kicker" data-sdm="kicker">SUBSYSTEM 3D CLOSE-UP</div>
              <div class="sdm-title" data-sdm="title">스토커부 (공용 트레이 스토커 · 엘리베이터)</div>
            </div>
          </div>
          <div class="sdm-header-right">
            <div class="sdm-machine-switch" data-sdm="machine-switch">
              <button type="button" class="sdm-machine-btn" data-machine="m6242p">
                <span class="sdm-dot sdm-dot-m62"></span>Advantest M6242P
              </button>
              <button type="button" class="sdm-machine-btn" data-machine="sth5800">
                <span class="sdm-dot sdm-dot-sth"></span>SEMES STH-5800
              </button>
            </div>
            <button type="button" class="sdm-close-btn" data-sdm="close" title="닫기 (ESC)" aria-label="팝업 닫기">✕</button>
          </div>
        </header>

        <nav class="sdm-tabs" data-sdm="tabs" aria-label="서브시스템 영역 전환">
          ${DETAIL_ZONES.map(
            (z) => `
            <button type="button" class="sdm-tab-btn" data-zone="${z.key}">
              <span>${z.icon}</span>
              <span>${escapeHtml(z.labelKo)}</span>
              <span class="sdm-tab-en">${escapeHtml(z.labelEn)}</span>
            </button>
          `
          ).join('')}
        </nav>

        <div class="sdm-body">
          <section class="sdm-viewport-wrap">
            <div class="sdm-canvas-host" data-sdm="canvas-host"></div>
            <div class="sdm-callouts-layer" data-sdm="callouts"></div>

            <div class="sdm-vp-top">
              <div class="sdm-status-pill">
                <span class="sdm-live-dot" data-sdm="live-dot"></span>
                <span data-sdm="status">동작 시뮬레이션 준비 중...</span>
              </div>
              <div class="sdm-telemetry-pill" data-sdm="telemetry">READY</div>
            </div>

            <div class="sdm-vp-hint">좌클릭 드래그: 회전 · 우클릭: 이동 · 휠: 확대/축소</div>

            <div class="sdm-vp-controls">
              <button type="button" class="sdm-ctrl-btn" data-sdm="play">⏸ 일시정지</button>
              <button type="button" class="sdm-ctrl-btn" data-sdm="explode">🧩 분해 보기</button>
              <button type="button" class="sdm-ctrl-btn" data-sdm="reset-cam">↺ 시점 초기화</button>
              <button type="button" class="sdm-ctrl-btn is-active" data-sdm="toggle-callouts">🏷 라벨</button>
              <span class="sdm-ctrl-divider"></span>
              <label class="sdm-slider-group">
                <span>속도</span>
                <input type="range" min="0.25" max="4" step="0.25" value="1" data-sdm="speed-slider" />
                <span data-sdm="speed-val">1.0×</span>
              </label>
              <label class="sdm-slider-group" data-sdm="temp-group" style="display:none;">
                <span>온도</span>
                <input type="range" min="-60" max="160" step="5" value="85" data-sdm="temp-slider" />
                <span data-sdm="temp-val">+85°C</span>
              </label>
            </div>
          </section>

          <aside class="sdm-info-panel" data-sdm="info-panel"></aside>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    this._backdrop = backdrop;
    this._dialog = backdrop.querySelector('.sdm-dialog');
    this._canvasHost = backdrop.querySelector('[data-sdm="canvas-host"]');
    this._calloutsLayer = backdrop.querySelector('[data-sdm="callouts"]');
    this._infoPanel = backdrop.querySelector('[data-sdm="info-panel"]');
    this._statusEl = backdrop.querySelector('[data-sdm="status"]');
    this._liveDotEl = backdrop.querySelector('[data-sdm="live-dot"]');
    this._telemetryEl = backdrop.querySelector('[data-sdm="telemetry"]');
    this._titleIconEl = backdrop.querySelector('[data-sdm="icon"]');
    this._kickerEl = backdrop.querySelector('[data-sdm="kicker"]');
    this._titleEl = backdrop.querySelector('[data-sdm="title"]');
    this._tabsWrap = backdrop.querySelector('[data-sdm="tabs"]');
    this._machineSwitch = backdrop.querySelector('[data-sdm="machine-switch"]');
    this._playBtn = backdrop.querySelector('[data-sdm="play"]');
    this._explodeBtn = backdrop.querySelector('[data-sdm="explode"]');
    this._calloutBtn = backdrop.querySelector('[data-sdm="toggle-callouts"]');
    this._speedSlider = backdrop.querySelector('[data-sdm="speed-slider"]');
    this._speedValEl = backdrop.querySelector('[data-sdm="speed-val"]');
    this._tempGroup = backdrop.querySelector('[data-sdm="temp-group"]');
    this._tempSlider = backdrop.querySelector('[data-sdm="temp-slider"]');
    this._tempValEl = backdrop.querySelector('[data-sdm="temp-val"]');

    // Bind UI interactions
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });

    backdrop.querySelector('[data-sdm="close"]').addEventListener('click', () => this.close());

    this._tabsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-zone]');
      if (!btn) return;
      const nextZone = btn.getAttribute('data-zone');
      if (nextZone && nextZone !== this._zoneKey) {
        this._switchZoneOrMachine(nextZone, this._machineId);
      }
    });

    this._machineSwitch.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-machine]');
      if (!btn) return;
      const nextMachine = btn.getAttribute('data-machine');
      if (nextMachine && nextMachine !== this._machineId) {
        this._switchZoneOrMachine(this._zoneKey, nextMachine);
      }
    });

    this._playBtn.addEventListener('click', () => {
      this._playing = !this._playing;
      this._syncControlButtons();
    });

    this._explodeBtn.addEventListener('click', () => {
      this._exploded = !this._exploded;
      this._syncControlButtons();
    });

    backdrop.querySelector('[data-sdm="reset-cam"]').addEventListener('click', () => {
      this._resetCamera();
    });

    this._calloutBtn.addEventListener('click', () => {
      this._showCallouts = !this._showCallouts;
      this._syncControlButtons();
      this._calloutsLayer.style.display = this._showCallouts ? '' : 'none';
    });

    this._speedSlider.addEventListener('input', () => {
      const val = Number(this._speedSlider.value) || 1;
      this._speed = val;
      this._speedValEl.textContent = `${val.toFixed(2).replace(/\.00$/, '.0')}×`;
      if (this.simState && typeof this.simState.set === 'function') {
        this.simState.set({ speed: val });
      }
    });

    this._tempSlider.addEventListener('input', () => {
      const t = Number(this._tempSlider.value);
      this._tempValEl.textContent = `${t > 0 ? '+' : ''}${t}°C`;
      if (this.simState && typeof this.simState.set === 'function') {
        this.simState.set({ temperature: t });
      }
    });
  }

  _handleKeyDown(e) {
    if (e.key === 'Escape' && this._open) {
      e.preventDefault();
      this.close();
    }
  }

  /**
   * Opens the 3D close-up subsystem detail popup for a given zoneKey and optional machineId.
   * @param {string} zoneKey
   * @param {'m6242p'|'sth5800'|null} [machineId=null]
   */
  open(zoneKey = 'loader', machineId = null) {
    if (this._disposed) return;

    const resolvedZone = resolveDetailZone(zoneKey) || 'loader';
    const resolvedMachine =
      machineId === 'm6242p' || machineId === 'sth5800'
        ? machineId
        : this.simState?.activeMachine === 'sth5800'
        ? 'sth5800'
        : 'm6242p';

    this._zoneKey = resolvedZone;
    this._machineId = resolvedMachine;
    this._playing = true;
    this._exploded = false;
    this._explodeFactor = 0;
    this._speed = this._readSimSpeed();

    // Sync sliders to live simState
    this._speedSlider.value = String(this._speed);
    this._speedValEl.textContent = `${this._speed.toFixed(2).replace(/\.00$/, '.0')}×`;
    const curTemp = Math.round(this._readSimTemp());
    this._tempSlider.value = String(curTemp);
    this._tempValEl.textContent = `${curTemp > 0 ? '+' : ''}${curTemp}°C`;

    const wasOpen = this._open;
    this._open = true;
    this._backdrop.classList.add('is-open');

    if (!wasOpen) {
      window.addEventListener('keydown', this._onKeyDown);
      this._initWebGL();
    }

    this._syncHeaderAndTabs();
    this._renderInfoPanel();
    this._syncControlButtons();
    this._mountDiorama();

    if (!wasOpen) {
      this._lastTime = performance.now();
      this._startLoop();
    }
  }

  /**
   * Smoothly hides the modal and completely disposes the dedicated WebGLRenderer,
   * scene geometries/materials/textures, PMREM environment, OrbitControls, and RAF loop.
   */
  close() {
    if (!this._open) return;
    this._open = false;
    this._backdrop.classList.remove('is-open');
    window.removeEventListener('keydown', this._onKeyDown);
    this._teardownWebGL();
  }

  /**
   * Returns true if the popup modal is currently open.
   */
  isOpen() {
    return this._open;
  }

  /**
   * Full cleanup of DOM, listeners, simState subscriptions, and WebGL resources.
   */
  dispose() {
    if (this._disposed) return;
    this.close();
    this._disposed = true;
    for (const unsub of this._unsubSim) {
      try {
        unsub();
      } catch (_) {
        // ignore
      }
    }
    this._unsubSim.length = 0;
    if (this._backdrop && this._backdrop.parentNode) {
      this._backdrop.parentNode.removeChild(this._backdrop);
    }
    this._backdrop = null;
  }

  _switchZoneOrMachine(zoneKey, machineId) {
    this._zoneKey = resolveDetailZone(zoneKey) || 'loader';
    this._machineId = machineId === 'sth5800' ? 'sth5800' : 'm6242p';
    this._exploded = false;
    this._explodeFactor = 0;
    this._lastStepIndex = -1;

    this._syncHeaderAndTabs();
    this._renderInfoPanel();
    this._syncControlButtons();
    this._mountDiorama();
  }

  _syncHeaderAndTabs() {
    const zoneMeta = DETAIL_ZONES.find((z) => z.key === this._zoneKey) || DETAIL_ZONES[0];
    const content = ZONE_CONTENT[this._zoneKey] || ZONE_CONTENT.loader;

    this._titleIconEl.textContent = zoneMeta.icon;
    this._kickerEl.textContent = content.badge;
    this._titleEl.textContent = content.titleKo;

    for (const btn of this._tabsWrap.querySelectorAll('[data-zone]')) {
      btn.classList.toggle('is-active', btn.getAttribute('data-zone') === this._zoneKey);
    }

    for (const btn of this._machineSwitch.querySelectorAll('[data-machine]')) {
      btn.classList.toggle('is-active', btn.getAttribute('data-machine') === this._machineId);
    }

    // Show interactive live temperature slider inside SOAK zone!
    this._tempGroup.style.display = this._zoneKey === 'soak' ? 'inline-flex' : 'none';
  }

  _syncControlButtons() {
    this._playBtn.textContent = this._playing ? '⏸ 일시정지' : '▶ 재생';
    this._playBtn.classList.toggle('is-active', !this._playing);
    this._liveDotEl.classList.toggle('is-paused', !this._playing);

    this._explodeBtn.textContent = this._exploded ? '🧩 조립 보기' : '🧩 분해 보기';
    this._explodeBtn.classList.toggle('is-active', this._exploded);

    this._calloutBtn.classList.toggle('is-active', this._showCallouts);
  }

  _renderInfoPanel() {
    const content = ZONE_CONTENT[this._zoneKey] || ZONE_CONTENT.loader;
    const isM62 = this._machineId === 'm6242p';
    const chips = content.specChips?.[this._machineId] || [];

    this._infoPanel.innerHTML = `
      <div class="sdm-summary">
        <div>${escapeHtml(content.summaryKo)}</div>
        <div class="sdm-spec-chips">
          ${chips
            .map(
              (c) => `<span class="sdm-spec-chip ${isM62 ? 'is-m62' : ''}">${escapeHtml(c)}</span>`
            )
            .join('')}
        </div>
      </div>

      <div>
        <div class="sdm-sec-title">
          <span>단계별 동작 원리</span>
          <span class="sdm-sec-sub">LIVE SYNCED</span>
        </div>
        <div class="sdm-steps" data-sdm="steps-list">
          ${content.steps
            .map(
              (st, idx) => `
            <div class="sdm-step-card ${idx === 0 ? 'is-current' : ''}" data-step-idx="${idx}">
              <div class="sdm-step-num">0${idx + 1}</div>
              <div>
                <div class="sdm-step-title">${escapeHtml(st.title)}</div>
                <div class="sdm-step-desc">${escapeHtml(st.desc)}</div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div>
        <div class="sdm-sec-title">
          <span>기구 구성 요소 (색상 범례)</span>
          <span class="sdm-sec-sub">3D PART LEGEND</span>
        </div>
        <div class="sdm-legend">
          ${content.legend
            .map(
              (item) => `
            <div class="sdm-legend-item">
              <span class="sdm-swatch" style="background:${escapeHtml(item.color)}"></span>
              <div>
                <div class="sdm-legend-name">${escapeHtml(item.name)}</div>
                <div class="sdm-legend-desc">${escapeHtml(item.desc)}</div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div>
        <div class="sdm-sec-title">
          <span>M6242P vs STH-5800 핵심 차이점</span>
          <span class="sdm-sec-sub">ARCHITECTURE DIFF</span>
        </div>
        <div class="sdm-diff-grid">
          <div class="sdm-diff-card ${isM62 ? 'is-active-m62' : ''}">
            <div class="sdm-diff-head">
              <span class="sdm-dot sdm-dot-m62"></span>
              <span>Advantest M6242P</span>
              ${isM62 ? '<span class="sdm-active-badge">현재 표시 중</span>' : ''}
            </div>
            <div class="sdm-diff-text">${escapeHtml(content.diff.m6242p)}</div>
          </div>
          <div class="sdm-diff-card ${!isM62 ? 'is-active-sth' : ''}">
            <div class="sdm-diff-head">
              <span class="sdm-dot sdm-dot-sth"></span>
              <span>SEMES STH-5800</span>
              ${!isM62 ? '<span class="sdm-active-badge">현재 표시 중</span>' : ''}
            </div>
            <div class="sdm-diff-text">${escapeHtml(content.diff.sth5800)}</div>
          </div>
        </div>
      </div>
    `;

    this._lastStepIndex = 0;
  }

  _initWebGL() {
    this._teardownWebGL();

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', '서브시스템 3D 근접 확대 뷰포트');
    this._canvasHost.innerHTML = '';
    this._canvasHost.appendChild(canvas);

    const w = Math.max(200, this._canvasHost.clientWidth || 760);
    const h = Math.max(200, this._canvasHost.clientHeight || 560);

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
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this._renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1323);
    scene.fog = new THREE.FogExp2(0x0b1323, 0.036);
    this._scene = scene;

    // Procedural cleanroom CAD studio PMREM reflection environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x101c31);
    const panelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const panelGeo = new THREE.PlaneGeometry(10, 2.2);
    for (const z of [-3.8, 0, 3.8]) {
      const p = new THREE.Mesh(panelGeo, panelMat);
      p.position.set(0, 6.5, z);
      p.rotation.x = Math.PI / 2;
      envScene.add(p);
    }
    const leftStripGeo = new THREE.PlaneGeometry(8, 2.6);
    const leftStripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const leftStrip = new THREE.Mesh(leftStripGeo, leftStripMat);
    leftStrip.position.set(-8, 3.0, 0);
    leftStrip.rotation.y = Math.PI / 2;
    envScene.add(leftStrip);
    const rightStripMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const rightStrip = new THREE.Mesh(leftStripGeo, rightStripMat);
    rightStrip.position.set(8, 3.0, 0);
    rightStrip.rotation.y = -Math.PI / 2;
    envScene.add(rightStrip);

    this._envTarget = pmrem.fromScene(envScene, 0.04);
    scene.environment = this._envTarget.texture;
    pmrem.dispose();
    panelGeo.dispose();
    panelMat.dispose();
    leftStripGeo.dispose();
    leftStripMat.dispose();
    rightStripMat.dispose();

    // 3-point cleanroom studio lighting rig
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x1e293b, 1.05);
    hemi.position.set(0, 10, 0);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xf8fafc, 2.05);
    key.position.set(4.8, 7.6, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.camera.left = -4.2;
    key.shadow.camera.right = 4.2;
    key.shadow.camera.top = 4.2;
    key.shadow.camera.bottom = -4.2;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.9);
    fill.position.set(-5.5, 4.2, 3.5);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rim.position.set(-1.5, 4.8, -6.2);
    scene.add(rim);

    // Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.08, 40);
    camera.position.set(3.2, 2.6, 4.0);
    this._camera = camera;

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 1.65;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    this._controls = controls;

    // Responsive ResizeObserver
    this._resizeObserver = new ResizeObserver(() => {
      this._handleResize();
    });
    this._resizeObserver.observe(this._canvasHost);
  }

  _handleResize() {
    if (!this._renderer || !this._camera || !this._canvasHost) return;
    const w = Math.max(1, this._canvasHost.clientWidth);
    const h = Math.max(1, this._canvasHost.clientHeight);
    this._camera.aspect = w / h;
    this._camera.updateProjectionMatrix();
    this._renderer.setSize(w, h, false);
  }

  _mountDiorama() {
    if (!this._scene) return;

    // Dispose previous diorama cleanly
    if (this._diorama) {
      this._scene.remove(this._diorama.root);
      this._diorama.dispose();
      this._diorama = null;
    }

    const builder = SCENE_BUILDERS[this._zoneKey] || SCENE_BUILDERS.loader;
    this._diorama = builder({ machineId: this._machineId });
    this._scene.add(this._diorama.root);

    this._resetCamera();
    this._rebuildCalloutPins();
  }

  _resetCamera() {
    if (!this._camera || !this._controls || !this._diorama) return;
    const camDef = this._diorama.defaultCamera || {
      position: [3.2, 2.5, 4.0],
      target: [0, 1.1, 0],
    };
    this._camera.position.set(camDef.position[0], camDef.position[1], camDef.position[2]);
    this._controls.target.set(camDef.target[0], camDef.target[1], camDef.target[2]);
    this._controls.update();
  }

  _rebuildCalloutPins() {
    this._calloutsLayer.innerHTML = '';
    this._calloutNodes = [];
    const callouts = this._diorama?.callouts || [];
    for (const c of callouts) {
      const el = document.createElement('div');
      el.className = 'sdm-callout-pin';
      el.textContent = c.label;
      this._calloutsLayer.appendChild(el);
      this._calloutNodes.push({ el, pos: c.pos });
    }
    this._calloutsLayer.style.display = this._showCallouts ? '' : 'none';
  }

  _updateCalloutPositions() {
    if (!this._showCallouts || !this._camera || !this._canvasHost || this._calloutNodes.length === 0) return;
    const w = this._canvasHost.clientWidth;
    const h = this._canvasHost.clientHeight;
    if (w < 10 || h < 10) return;

    for (const item of this._calloutNodes) {
      this._tmpVec3.copy(item.pos);
      this._tmpVec3.project(this._camera);

      const inFront = this._tmpVec3.z >= -1 && this._tmpVec3.z <= 1;
      const sx = (this._tmpVec3.x * 0.5 + 0.5) * w;
      const sy = (-this._tmpVec3.y * 0.5 + 0.5) * h;

      if (!inFront || sx < 24 || sx > w - 24 || sy < 52 || sy > h - 66) {
        item.el.style.opacity = '0';
      } else {
        item.el.style.opacity = '1';
        item.el.style.left = `${sx.toFixed(1)}px`;
        item.el.style.top = `${sy.toFixed(1)}px`;
      }
    }
  }

  _highlightStep(stepIndex) {
    if (stepIndex === this._lastStepIndex) return;
    this._lastStepIndex = stepIndex;
    const cards = this._infoPanel?.querySelectorAll('[data-step-idx]');
    if (!cards) return;
    for (const card of cards) {
      const idx = Number(card.getAttribute('data-step-idx'));
      card.classList.toggle('is-current', idx === stepIndex);
    }
  }

  _startLoop() {
    if (this._rafId !== null) return;
    const tick = (now) => {
      if (!this._open || !this._renderer) {
        this._rafId = null;
        return;
      }
      this._rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;

      // Smoothly interpolate Explode factor
      const targetExplode = this._exploded ? 1 : 0;
      this._explodeFactor += (targetExplode - this._explodeFactor) * Math.min(1, dt * 8.5);
      if (Math.abs(targetExplode - this._explodeFactor) < 0.002) {
        this._explodeFactor = targetExplode;
      }

      if (this._diorama) {
        const result = this._diorama.update(dt, {
          playing: this._playing,
          speed: this._speed,
          explodeFactor: this._explodeFactor,
          temperature: this._readSimTemp(),
          machineId: this._machineId,
        });
        if (result) {
          if (result.statusLabel && this._statusEl.textContent !== result.statusLabel) {
            this._statusEl.textContent = result.statusLabel;
          }
          if (result.telemetry && this._telemetryEl.textContent !== result.telemetry) {
            this._telemetryEl.textContent = result.telemetry;
          }
          if (typeof result.stepIndex === 'number') {
            this._highlightStep(result.stepIndex);
          }
        }
      }

      this._controls.update();
      this._renderer.render(this._scene, this._camera);
      this._updateCalloutPositions();
    };
    this._rafId = requestAnimationFrame(tick);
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

    if (this._diorama) {
      if (this._scene) this._scene.remove(this._diorama.root);
      this._diorama.dispose();
      this._diorama = null;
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

    if (this._canvasHost) {
      this._canvasHost.innerHTML = '';
    }
    if (this._calloutsLayer) {
      this._calloutsLayer.innerHTML = '';
    }
    this._calloutNodes = [];
  }
}
