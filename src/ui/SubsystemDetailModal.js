import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createLoaderScene } from './detailScenes/loaderScene.js';
import { createLoadingScene } from './detailScenes/loadingScene.js';
import { createSoakScene } from './detailScenes/soakScene.js';
import { createContactScene } from './detailScenes/contactScene.js';
import { createUnloadingScene } from './detailScenes/unloadingScene.js';
import { createTestTrayScene } from './detailScenes/testTrayScene.js';
import { createCTrayDirectScene } from './detailScenes/ctrayDirectScene.js';
import { ZONE_CONTENT } from './detailScenes/zoneContent.js';
import {
  MECHATRONICS_MODULES,
  MECHATRONICS_PRESETS,
  MECHATRONICS_TIERS,
  MECHATRONICS_TIER_ORDER,
  getDefaultMechatronicsMap,
  evaluateMechatronicsConfig,
} from '../data/mechatronicsCatalog.js';

/**
 * Exact Export Contract — 7 Interactive Close-Up Subsystem Zones.
 */
export const DETAIL_ZONES = [
  { key: 'loader', labelKo: '스토커부', labelEn: 'Tray Stocker (Load/BIN)', icon: '📦' },
  { key: 'loading', labelKo: '로딩부', labelEn: 'Loading P&P', icon: '🦾' },
  { key: 'soak', labelKo: 'SOAK부', labelEn: 'Soak Chamber', icon: '🌡️' },
  { key: 'contact', labelKo: '컨택부', labelEn: 'Test Site & Contact', icon: '⚡' },
  { key: 'unloading', labelKo: '언로딩부', labelEn: 'Unloading & BIN Sort', icon: '🎯' },
  { key: 'test-tray', labelKo: '테스트 트레이', labelEn: '512P Carrier Tray', icon: '🔲' },
  { key: 'ctray-direct', labelKo: 'C-Tray 직결', labelEn: 'C-Tray Direct', icon: '🗂️' },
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
  'ctray-direct': 'ctray-direct',
};

const VALID_ZONE_KEYS = new Set(DETAIL_ZONES.map((z) => z.key));

const SCENE_BUILDERS = {
  loader: createLoaderScene,
  loading: createLoadingScene,
  soak: createSoakScene,
  contact: createContactScene,
  unloading: createUnloadingScene,
  'test-tray': createTestTrayScene,
  'ctray-direct': createCTrayDirectScene,
};

const ZONE_FOCUS_MODULE_ID = {
  loader: { m6242p: 'm6242p-loader-stocker', sth5800: 'sth5800-input-loader' },
  loading: { m6242p: 'm6242p-load-complex-arm', sth5800: 'sth5800-input-picker' },
  soak: { m6242p: 'm6242p-soak-chamber', sth5800: 'sth5800-soak-chamber' },
  contact: { m6242p: 'm6242p-test-site-contact', sth5800: 'sth5800-test-site-chamber' },
  unloading: { m6242p: 'm6242p-unload-complex-arm', sth5800: 'sth5800-output-picker' },
  'test-tray': { m6242p: 'm6242p-test-tray-shuttle', sth5800: 'sth5800-test-tray-loop' },
  'ctray-direct': { m6242p: 'm6242p-test-site-contact', sth5800: 'sth5800-test-site-chamber' },
};

const TIER_SHORT_LABELS = {
  removed: '제거',
  baseline: '현재',
  available: '현존 고급',
  future: '미래 혁신',
};

const CATEGORY_LABELS = {
  motor: { text: '모터', cls: 'cat-motor' },
  sensor: { text: '센서', cls: 'cat-sensor' },
  mechanism: { text: '기구', cls: 'cat-mech' },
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

function fmtSigned(val, digits = 2, suffix = '') {
  const n = Number(val) || 0;
  const fixed = Math.abs(n).toFixed(digits);
  if (Math.abs(n) < Math.pow(10, -digits) * 0.5) return `0${digits > 0 ? '.' + '0'.repeat(digits) : ''}${suffix}`;
  return `${n > 0 ? '+' : '-'}${fixed}${suffix}`;
}

function fmtCompactK(n) {
  const v = Number(n) || 0;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(Math.round(v));
}

function getModKey(mod) {
  return mod.key || mod.id;
}

function getModState(mod, tier) {
  return (mod.states && mod.states[tier]) || (mod.tiers && mod.tiers[tier]) || {};
}

function getModZoneKeys(mod) {
  if (Array.isArray(mod.zoneKeys) && mod.zoneKeys.length > 0) return mod.zoneKeys;
  const out = new Set();
  const linked = mod.linked3dModules || {};
  for (const list of Object.values(linked)) {
    if (!Array.isArray(list)) continue;
    for (const id of list) {
      const z = resolveDetailZone(id);
      if (z) out.add(z);
    }
  }
  return Array.from(out);
}

const SDM_STYLES = `
/* ==========================================================================
   SubsystemDetailModal (.sdm-*) — Cleanroom 3D Close-Up + 4-Tier Upgrade UI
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
  background: rgba(10, 16, 28, 0.97);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 16px;
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(56, 189, 248, 0.08) inset;
  overflow: hidden;
  transform: translateY(10px) scale(0.985);
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), width 0.22s ease, height 0.22s ease;
}

.sdm-dialog.is-upgrade-mode {
  width: min(96vw, 1380px);
  height: min(90vh, 860px);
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
  padding: 11px 18px;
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

/* 7-Zone Tab Bar */
.sdm-tabs {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 14px;
  background: rgba(8, 14, 25, 0.92);
  border-bottom: 1px solid rgba(148, 163, 184, 0.16);
  overflow-x: auto;
  flex-shrink: 0;
}

.sdm-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  color: #94a3b8;
  background: rgba(18, 28, 46, 0.65);
  border: 1px solid rgba(148, 163, 184, 0.16);
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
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

/* Main Split Body: Structure 64%/36%, Upgrade Mode 47%/53% */
.sdm-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 64% 36%;
  overflow: hidden;
  transition: grid-template-columns 0.22s ease;
}

.sdm-dialog.is-upgrade-mode .sdm-body {
  grid-template-columns: 47% 53%;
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
  gap: 8px;
  pointer-events: none;
  z-index: 6;
  flex-wrap: wrap;
}

.sdm-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px;
  border-radius: 10px;
  background: rgba(8, 14, 26, 0.86);
  border: 1px solid rgba(56, 189, 248, 0.34);
  backdrop-filter: blur(8px);
  font-size: 11.5px;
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

.sdm-vp-right-pills {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}

.sdm-telemetry-pill {
  padding: 5px 10px;
  border-radius: 9px;
  background: rgba(8, 14, 26, 0.84);
  border: 1px solid rgba(148, 163, 184, 0.24);
  backdrop-filter: blur(8px);
  font-family: var(--font-mono, 'JetBrains Mono', monospace);
  font-size: 10.8px;
  font-weight: 600;
  color: #bae6fd;
  text-align: right;
}

.sdm-speed-mult-pill {
  display: none;
  padding: 4px 9px;
  border-radius: 999px;
  font-family: var(--font-mono, monospace);
  font-size: 10.5px;
  font-weight: 800;
  color: #6ee7b7;
  background: rgba(6, 78, 59, 0.72);
  border: 1px solid rgba(52, 211, 153, 0.55);
  box-shadow: 0 0 12px rgba(16, 185, 129, 0.24);
}

.sdm-speed-mult-pill.is-slow {
  color: #fca5a5;
  background: rgba(127, 29, 29, 0.75);
  border-color: rgba(248, 113, 113, 0.55);
}

.sdm-hw-mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.01em;
  color: #cbd5e1;
  background: rgba(15, 23, 42, 0.84);
  border: 1px solid rgba(148, 163, 184, 0.34);
  backdrop-filter: blur(8px);
  box-shadow: 0 6px 18px rgba(2, 6, 23, 0.45);
}

.sdm-hw-mode-pill.mode-future {
  color: #ede9fe;
  background: linear-gradient(135deg, rgba(109, 40, 217, 0.82), rgba(14, 116, 144, 0.78));
  border-color: rgba(167, 139, 250, 0.8);
  box-shadow: 0 0 18px rgba(139, 92, 246, 0.45);
}

.sdm-hw-mode-pill.mode-available {
  color: #d1fae5;
  background: rgba(6, 95, 70, 0.82);
  border-color: rgba(52, 211, 153, 0.75);
  box-shadow: 0 0 16px rgba(16, 185, 129, 0.38);
}

.sdm-hw-mode-pill.mode-removed {
  color: #fee2e2;
  background: rgba(153, 27, 27, 0.84);
  border-color: rgba(248, 113, 113, 0.75);
  box-shadow: 0 0 14px rgba(239, 68, 68, 0.35);
}

.sdm-view-main-btn {
  display: none;
  align-items: center;
  gap: 5px;
  padding: 8px 11px;
  border-radius: 9px;
  font-size: 11.8px;
  font-weight: 800;
  color: #ecfdf5;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(139, 92, 246, 0.38));
  border: 1px solid rgba(110, 231, 183, 0.72);
  box-shadow: 0 0 14px rgba(16, 185, 129, 0.28);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}

.sdm-view-main-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 0 18px rgba(52, 211, 153, 0.48);
}

.sdm-view-main-btn.is-shown {
  display: inline-flex;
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
  max-width: calc(100% - 16px);
  flex-wrap: nowrap;
  justify-content: center;
}

.sdm-ctrl-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 7px;
  font-size: 11.2px;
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
  font-size: 10.8px;
  font-weight: 700;
  color: #94a3b8;
  font-family: var(--font-mono, 'JetBrains Mono', monospace);
  white-space: nowrap;
}

.sdm-slider-group input[type="range"] {
  width: 54px;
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

/* Right Engineering & Upgrade Analyzer Shell */
.sdm-right-shell {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: rgba(10, 16, 28, 0.94);
  overflow: hidden;
}

/* Sticky 2-Tab Toggle Pill at top of Right Panel */
.sdm-panel-tabs {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 6px;
  padding: 10px 14px 9px;
  background: rgba(8, 13, 24, 0.96);
  border-bottom: 1px solid rgba(148, 163, 184, 0.16);
  flex-shrink: 0;
}

.sdm-panel-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 800;
  color: #94a3b8;
  background: rgba(20, 31, 52, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.18);
  cursor: pointer;
  transition: all 0.16s ease;
  white-space: nowrap;
}

.sdm-panel-tab:hover {
  color: #f8fafc;
  border-color: rgba(148, 163, 184, 0.36);
}

.sdm-panel-tab.is-active[data-panel-tab="structure"] {
  color: #f8fafc;
  background: rgba(30, 58, 95, 0.62);
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: 0 0 12px rgba(56, 189, 248, 0.18);
}

.sdm-panel-tab.is-active[data-panel-tab="upgrade"] {
  color: #ecfdf5;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(14, 165, 233, 0.28));
  border-color: rgba(52, 211, 153, 0.78);
  box-shadow: 0 0 16px rgba(16, 185, 129, 0.26);
}

.sdm-mod-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-family: var(--font-mono, monospace);
  font-size: 10px;
  font-weight: 800;
  color: #052e16;
  background: #34d399;
  box-shadow: 0 0 8px rgba(52, 211, 153, 0.55);
}

.sdm-mod-badge.is-zero {
  color: #94a3b8;
  background: rgba(51, 65, 85, 0.85);
  box-shadow: none;
}

.sdm-info-panel {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Sticky Upgrade Footer */
.sdm-upgrade-footer {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: linear-gradient(180deg, rgba(11, 18, 32, 0.96), rgba(7, 12, 22, 0.98));
  border-top: 1px solid rgba(148, 163, 184, 0.2);
  flex-shrink: 0;
}

.sdm-upgrade-footer.is-visible {
  display: flex;
}

.sdm-apply-btn {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 800;
  color: #031b14;
  background: linear-gradient(135deg, #34d399, #38bdf8);
  border: 1px solid rgba(167, 243, 208, 0.8);
  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.34);
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}

.sdm-apply-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 24px rgba(16, 185, 129, 0.48);
}

.sdm-reset-btn {
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  color: #cbd5e1;
  background: rgba(30, 41, 59, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.28);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.sdm-reset-btn:hover {
  color: #fff;
  border-color: rgba(248, 113, 113, 0.55);
  background: rgba(127, 29, 29, 0.35);
}

.sdm-apply-toast {
  display: none;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  font-weight: 700;
  color: #6ee7b7;
  background: rgba(6, 78, 59, 0.58);
  border: 1px solid rgba(52, 211, 153, 0.45);
  padding: 4px 9px;
  border-radius: 8px;
  white-space: nowrap;
}

.sdm-apply-toast.is-shown {
  display: inline-flex;
  align-items: center;
}

/* ==================== STRUCTURE TAB STYLES ==================== */
.sdm-summary {
  font-size: 12.6px;
  line-height: 1.6;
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

/* ==================== UPGRADE ANALYZER TAB (HIGH VISIBILITY) ==================== */
.sdm-up-toolbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sdm-up-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.sdm-scope-switch {
  display: inline-flex;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 8px;
  padding: 2px;
  gap: 2px;
}

.sdm-scope-btn {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 700;
  color: #94a3b8;
  background: transparent;
  cursor: pointer;
  transition: all 0.14s ease;
}

.sdm-scope-btn.is-active {
  color: #f8fafc;
  background: rgba(56, 189, 248, 0.26);
  box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.5) inset;
}

.sdm-up-context-tag {
  font-family: var(--font-mono, monospace);
  font-size: 10.5px;
  font-weight: 700;
  color: #94a3b8;
}

.sdm-preset-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.sdm-preset-pill {
  padding: 5px 9px;
  border-radius: 7px;
  font-size: 11.2px;
  font-weight: 700;
  color: #cbd5e1;
  background: rgba(20, 31, 52, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.22);
  cursor: pointer;
  transition: all 0.14s ease;
  white-space: nowrap;
}

.sdm-preset-pill:hover {
  color: #ffffff;
  border-color: rgba(56, 189, 248, 0.52);
  background: rgba(30, 48, 78, 0.9);
}

.sdm-preset-pill.is-active {
  color: #041522;
  background: #38bdf8;
  border-color: #7dd3fc;
  box-shadow: 0 0 12px rgba(56, 189, 248, 0.35);
}

.sdm-preset-pill[data-preset="cost_down"].is-active {
  color: #fff;
  background: #dc2626;
  border-color: #f87171;
  box-shadow: 0 0 12px rgba(239, 68, 68, 0.35);
}

.sdm-preset-pill[data-preset="high_roi"].is-active {
  color: #032215;
  background: #34d399;
  border-color: #6ee7b7;
  box-shadow: 0 0 12px rgba(52, 211, 153, 0.38);
}

.sdm-preset-pill[data-preset="future_vision"].is-active {
  color: #fff;
  background: #8b5cf6;
  border-color: #c4b5fd;
  box-shadow: 0 0 12px rgba(139, 92, 246, 0.38);
}

/* 6-Card Executive Before -> After KPI Grid */
.sdm-kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.sdm-kpi-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 11px;
  border-radius: 10px;
  background: linear-gradient(180deg, rgba(19, 30, 50, 0.92), rgba(13, 21, 36, 0.92));
  border: 1px solid rgba(148, 163, 184, 0.2);
  font-variant-numeric: tabular-nums;
}

.sdm-kpi-card.is-hero {
  border-color: rgba(56, 189, 248, 0.45);
  background: linear-gradient(145deg, rgba(16, 36, 62, 0.94), rgba(12, 22, 40, 0.94));
}

.sdm-kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.sdm-kpi-label {
  font-size: 10.8px;
  font-weight: 700;
  color: #94a3b8;
  white-space: nowrap;
}

.sdm-delta-pill {
  font-family: var(--font-mono, monospace);
  font-size: 10.2px;
  font-weight: 800;
  padding: 1.5px 6px;
  border-radius: 999px;
  white-space: nowrap;
}

.sdm-delta-pill.is-good {
  color: #6ee7b7;
  background: rgba(16, 185, 129, 0.2);
  border: 1px solid rgba(52, 211, 153, 0.45);
}

.sdm-delta-pill.is-bad {
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.22);
  border: 1px solid rgba(248, 113, 113, 0.5);
}

.sdm-delta-pill.is-neutral {
  color: #94a3b8;
  background: rgba(51, 65, 85, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.24);
}

.sdm-kpi-ba {
  display: flex;
  align-items: baseline;
  gap: 5px;
  flex-wrap: wrap;
}

.sdm-kpi-before {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-decoration: line-through;
  text-decoration-color: rgba(148, 163, 184, 0.45);
}

.sdm-kpi-arrow {
  font-size: 10px;
  color: #64748b;
}

.sdm-kpi-after {
  font-family: var(--font-mono, monospace);
  font-size: 16.5px;
  font-weight: 800;
  color: #f8fafc;
  letter-spacing: -0.02em;
}

.sdm-kpi-card.is-hero .sdm-kpi-after {
  font-size: 18px;
}

.sdm-kpi-after.is-good { color: #4ade80; }
.sdm-kpi-after.is-bad { color: #f87171; }

.sdm-kpi-sub {
  font-family: var(--font-mono, monospace);
  font-size: 10.2px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sdm-bar-track {
  position: relative;
  height: 5px;
  border-radius: 999px;
  background: rgba(30, 41, 59, 0.9);
  overflow: hidden;
  margin-top: 2px;
}

.sdm-bar-base {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: rgba(148, 163, 184, 0.35);
  border-radius: 999px;
}

.sdm-bar-cur {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: #38bdf8;
  border-radius: 999px;
  transition: width 0.22s ease;
}

.sdm-bar-cur.is-good { background: linear-gradient(90deg, #22c55e, #38bdf8); }
.sdm-bar-cur.is-bad { background: linear-gradient(90deg, #ef4444, #f97316); }

/* Synergy & Risk Alert Strip */
.sdm-alerts {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sdm-alert-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  font-size: 11.4px;
  line-height: 1.42;
  font-weight: 600;
}

.sdm-alert-banner.is-danger {
  color: #fecaca;
  background: rgba(127, 29, 29, 0.42);
  border: 1px solid rgba(248, 113, 113, 0.55);
}

.sdm-alert-banner.is-warning {
  color: #fde68a;
  background: rgba(120, 53, 15, 0.42);
  border: 1px solid rgba(251, 191, 36, 0.5);
}

.sdm-alert-banner.is-synergy {
  color: #a7f3d0;
  background: rgba(6, 78, 59, 0.45);
  border: 1px solid rgba(52, 211, 153, 0.55);
}

/* 4-Tier Component Cards */
.sdm-comp-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sdm-comp-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(15, 24, 42, 0.84);
  border: 1px solid rgba(148, 163, 184, 0.18);
  transition: border-color 0.16s ease, background 0.16s ease;
}

.sdm-comp-card.tier-removed {
  border-color: rgba(248, 113, 113, 0.52);
  background: rgba(45, 16, 24, 0.52);
}

.sdm-comp-card.tier-available {
  border-color: rgba(52, 211, 153, 0.52);
  background: rgba(10, 36, 36, 0.52);
}

.sdm-comp-card.tier-future {
  border-color: rgba(167, 139, 250, 0.55);
  background: rgba(30, 20, 56, 0.56);
}

.sdm-comp-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.sdm-comp-name {
  font-size: 12.6px;
  font-weight: 800;
  color: #f8fafc;
}

.sdm-cat-tag {
  font-size: 10px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 5px;
}

.sdm-cat-tag.cat-motor { color: #93c5fd; background: rgba(37, 99, 235, 0.25); border: 1px solid rgba(96, 165, 250, 0.4); }
.sdm-cat-tag.cat-sensor { color: #67e8f9; background: rgba(8, 145, 178, 0.25); border: 1px solid rgba(34, 211, 238, 0.4); }
.sdm-cat-tag.cat-mech { color: #fcd34d; background: rgba(180, 83, 9, 0.25); border: 1px solid rgba(251, 191, 36, 0.4); }

.sdm-trl-pill {
  margin-left: auto;
  font-family: var(--font-mono, monospace);
  font-size: 10px;
  font-weight: 800;
  padding: 2px 7px;
  border-radius: 999px;
}

.sdm-trl-pill.tier-removed { color: #fecaca; background: rgba(220, 38, 38, 0.32); border: 1px solid rgba(248, 113, 113, 0.55); }
.sdm-trl-pill.tier-baseline { color: #cbd5e1; background: rgba(51, 65, 85, 0.65); border: 1px solid rgba(148, 163, 184, 0.3); }
.sdm-trl-pill.tier-available { color: #a7f3d0; background: rgba(16, 185, 129, 0.26); border: 1px solid rgba(52, 211, 153, 0.55); }
.sdm-trl-pill.tier-future { color: #ddd6fe; background: rgba(139, 92, 246, 0.3); border: 1px solid rgba(167, 139, 250, 0.6); }

/* 4-Button Segmented Tier Switch */
.sdm-tier-seg {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 3px;
  border-radius: 8px;
  background: rgba(7, 12, 22, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.16);
}

.sdm-tier-btn {
  padding: 5px 4px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #94a3b8;
  background: transparent;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.14s ease;
  text-align: center;
  white-space: nowrap;
}

.sdm-tier-btn:hover {
  color: #f1f5f9;
  background: rgba(148, 163, 184, 0.1);
}

.sdm-tier-btn.is-active[data-tier="removed"] {
  color: #fff;
  background: rgba(220, 38, 38, 0.72);
  border-color: #f87171;
}

.sdm-tier-btn.is-active[data-tier="baseline"] {
  color: #f8fafc;
  background: rgba(71, 85, 105, 0.85);
  border-color: #94a3b8;
}

.sdm-tier-btn.is-active[data-tier="available"] {
  color: #032215;
  background: #34d399;
  border-color: #6ee7b7;
}

.sdm-tier-btn.is-active[data-tier="future"] {
  color: #fff;
  background: #8b5cf6;
  border-color: #c4b5fd;
}

/* Compact Before -> After Spec Strip */
.sdm-spec-ba {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 7px;
  background: rgba(8, 13, 24, 0.7);
  border: 1px solid rgba(148, 163, 184, 0.12);
  font-size: 11.2px;
  line-height: 1.35;
  flex-wrap: wrap;
}

.sdm-spec-old {
  color: #64748b;
}

.sdm-spec-arr {
  color: #38bdf8;
  font-weight: 800;
}

.sdm-spec-new {
  color: #f8fafc;
  font-weight: 700;
}

/* Delta Impact Chips */
.sdm-impact-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.sdm-imp-chip {
  font-family: var(--font-mono, monospace);
  font-size: 10.4px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 5px;
  background: rgba(30, 41, 59, 0.85);
  color: #cbd5e1;
  border: 1px solid rgba(148, 163, 184, 0.2);
}

.sdm-imp-chip.is-good {
  color: #6ee7b7;
  background: rgba(6, 78, 59, 0.5);
  border-color: rgba(52, 211, 153, 0.42);
}

.sdm-imp-chip.is-bad {
  color: #fca5a5;
  background: rgba(127, 29, 29, 0.48);
  border-color: rgba(248, 113, 113, 0.45);
}

.sdm-imp-chip.is-cost {
  color: #fde68a;
  background: rgba(120, 53, 15, 0.42);
  border-color: rgba(251, 191, 36, 0.42);
}

.sdm-why-line {
  font-size: 11px;
  line-height: 1.42;
  color: #94a3b8;
}

/* Future Innovation Terminology & Verified Sources Block (shown when tier === 'future') */
.sdm-future-meta {
  margin-top: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  background: linear-gradient(135deg, rgba(88, 28, 135, 0.24), rgba(15, 23, 42, 0.82));
  border: 1px solid rgba(167, 139, 250, 0.42);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.sdm-future-meta-title {
  font-size: 10.6px;
  font-weight: 800;
  color: #ddd6fe;
  letter-spacing: 0.02em;
  display: flex;
  align-items: center;
  gap: 5px;
}

.sdm-future-terms {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sdm-future-term-item {
  font-size: 10.6px;
  line-height: 1.42;
  color: #cbd5e1;
}

.sdm-future-term-key {
  font-weight: 800;
  color: #7dd3fc;
}

.sdm-future-source {
  font-size: 10.3px;
  line-height: 1.4;
  color: #a7f3d0;
  padding-top: 4px;
  border-top: 1px dashed rgba(167, 139, 250, 0.28);
}

.sdm-future-source strong {
  color: #6ee7b7;
  font-weight: 800;
}

.sdm-struct-future-box {
  padding: 10px 12px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(88, 28, 135, 0.28), rgba(14, 24, 44, 0.88));
  border: 1px solid rgba(167, 139, 250, 0.5);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sdm-struct-future-head {
  font-size: 11.5px;
  font-weight: 800;
  color: #e9d5ff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.sdm-struct-future-item {
  padding: 7px 9px;
  border-radius: 7px;
  background: rgba(8, 13, 24, 0.62);
  border: 1px solid rgba(148, 163, 184, 0.16);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sdm-struct-future-mod {
  font-size: 11px;
  font-weight: 800;
  color: #f8fafc;
}

@media (max-width: 1080px) {
  .sdm-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 980px) {
  .sdm-body,
  .sdm-dialog.is-upgrade-mode .sdm-body {
    grid-template-columns: 1fr;
    grid-template-rows: 46% 54%;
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
 * Interactive 3D Close-Up Subsystem Detail Modal with Integrated
 * 4-Tier Motor/Sensor Upgrade & Removal Before→After UPEH Analyzer.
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
    this._activePanelTab = 'structure'; // 'structure' | 'upgrade'
    this._upgradeScope = 'zone'; // 'zone' | 'all'
    this._playing = true;
    this._exploded = false;
    this._explodeFactor = 0;
    this._showCallouts = true;
    this._speed = this._readSimSpeed();
    this._lastStepIndex = -1;
    this._mechaSpeedMult = 1.0;
    this._applyToastTimer = null;

    // Local fallback tier map if simState doesn't expose mechatronicsTiers
    this._localTiers = {
      m6242p: getDefaultMechatronicsMap(),
      sth5800: getDefaultMechatronicsMap(),
    };

    // DOM elements
    this._backdrop = null;
    this._dialog = null;
    this._canvasHost = null;
    this._calloutsLayer = null;
    this._calloutNodes = [];
    this._panelTabs = null;
    this._modBadgeEl = null;
    this._infoPanel = null;
    this._upgradeFooter = null;
    this._applyToastEl = null;
    this._viewMainBtn = null;
    this._hwModePill = null;
    this._statusEl = null;
    this._liveDotEl = null;
    this._telemetryEl = null;
    this._speedMultPill = null;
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

  _getTierMap(machineId = this._machineId) {
    const m = machineId === 'sth5800' ? 'sth5800' : 'm6242p';
    const fromSim = this.simState?.mechatronicsTiers?.[m];
    if (fromSim && typeof fromSim === 'object') return fromSim;
    return this._localTiers[m];
  }

  _countModifiedTiers(machineId = this._machineId) {
    const map = this._getTierMap(machineId);
    let count = 0;
    for (const mod of MECHATRONICS_MODULES) {
      const k = getModKey(mod);
      if ((map[k] || 'baseline') !== 'baseline') count++;
    }
    return count;
  }

  _evaluateCurrent(machineId = this._machineId) {
    const map = this._getTierMap(machineId);
    const opts = {
      testTimeSec: Number(this.simState?.testTimeSec) || 40.0,
      parallelism: Number(this.simState?.parallelism) || 512,
      temperature: this._readSimTemp(),
    };
    const res = evaluateMechatronicsConfig(machineId, map, opts);
    const baseIdx = Number(res?.baseline?.indexTimeSec) || (machineId === 'm6242p' ? 3.7 : 5.6);
    const curIdx = Number(res?.current?.indexTimeSec) || baseIdx;
    this._mechaSpeedMult = Math.min(2.2, Math.max(0.55, baseIdx / Math.max(0.5, curIdx)));
    return res;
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
        if (this._open && this._activePanelTab === 'upgrade') {
          this._renderInfoPanel();
        }
      })
    );
    this._unsubSim.push(
      this.simState.on('mechatronicsTiers', () => {
        if (this._open) {
          this._syncPanelTabs();
          this._updateSpeedMultBadge();
          if (this._activePanelTab === 'upgrade') {
            this._renderInfoPanel();
          }
        }
      })
    );
    this._unsubSim.push(
      this.simState.on('testTimeSec', () => {
        if (this._open && this._activePanelTab === 'upgrade') {
          this._renderInfoPanel();
        }
      })
    );
    this._unsubSim.push(
      this.simState.on('parallelism', () => {
        if (this._open && this._activePanelTab === 'upgrade') {
          this._renderInfoPanel();
        }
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
              <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-start;">
                <div class="sdm-status-pill">
                  <span class="sdm-live-dot" data-sdm="live-dot"></span>
                  <span data-sdm="status">동작 시뮬레이션 준비 중...</span>
                </div>
                <div class="sdm-hw-mode-pill" data-sdm="hw-mode-pill">⚙️ 표준 기준 3D 하드웨어</div>
              </div>
              <div class="sdm-vp-right-pills">
                <div class="sdm-telemetry-pill" data-sdm="telemetry">READY</div>
                <div class="sdm-speed-mult-pill" data-sdm="speed-mult">⚡ 기구 속도 1.00×</div>
              </div>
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

          <aside class="sdm-right-shell">
            <div class="sdm-panel-tabs" data-sdm="panel-tabs">
              <button type="button" class="sdm-panel-tab is-active" data-panel-tab="structure">
                🔧 구조 · 동작 원리
              </button>
              <button type="button" class="sdm-panel-tab" data-panel-tab="upgrade">
                ⚡ 모터·센서 업그레이드 · UPEH
                <span class="sdm-mod-badge is-zero" data-sdm="mod-badge">0</span>
              </button>
            </div>

            <div class="sdm-info-panel" data-sdm="info-panel"></div>

            <div class="sdm-upgrade-footer" data-sdm="upgrade-footer">
              <button type="button" class="sdm-apply-btn" data-sdm="apply-sim">
                🚀 3D 본체에 즉시 적용
              </button>
              <button type="button" class="sdm-view-main-btn" data-sdm="view-main-3d" title="팝업을 닫고 메인 3D 설비의 해당 부위로 카메라 이동">
                ✓ 적용 완료 · 본체에서 바로 확인 →
              </button>
              <span class="sdm-apply-toast" data-sdm="apply-toast">✓ 적용 완료</span>
              <button type="button" class="sdm-reset-btn" data-sdm="reset-tiers" title="모든 모터·센서를 현재 기준으로 초기화">
                ↺ 초기화
              </button>
            </div>
          </aside>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    this._backdrop = backdrop;
    this._dialog = backdrop.querySelector('.sdm-dialog');
    this._canvasHost = backdrop.querySelector('[data-sdm="canvas-host"]');
    this._calloutsLayer = backdrop.querySelector('[data-sdm="callouts"]');
    this._panelTabs = backdrop.querySelector('[data-sdm="panel-tabs"]');
    this._modBadgeEl = backdrop.querySelector('[data-sdm="mod-badge"]');
    this._infoPanel = backdrop.querySelector('[data-sdm="info-panel"]');
    this._upgradeFooter = backdrop.querySelector('[data-sdm="upgrade-footer"]');
    this._applyToastEl = backdrop.querySelector('[data-sdm="apply-toast"]');
    this._viewMainBtn = backdrop.querySelector('[data-sdm="view-main-3d"]');
    this._hwModePill = backdrop.querySelector('[data-sdm="hw-mode-pill"]');
    this._statusEl = backdrop.querySelector('[data-sdm="status"]');
    this._liveDotEl = backdrop.querySelector('[data-sdm="live-dot"]');
    this._telemetryEl = backdrop.querySelector('[data-sdm="telemetry"]');
    this._speedMultPill = backdrop.querySelector('[data-sdm="speed-mult"]');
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

    // Backdrop & close
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });
    backdrop.querySelector('[data-sdm="close"]').addEventListener('click', () => this.close());

    // Zone tabs
    this._tabsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-zone]');
      if (!btn) return;
      const nextZone = btn.getAttribute('data-zone');
      if (nextZone && nextZone !== this._zoneKey) {
        this._switchZoneOrMachine(nextZone, this._machineId);
      }
    });

    // Machine switcher
    this._machineSwitch.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-machine]');
      if (!btn) return;
      const nextMachine = btn.getAttribute('data-machine');
      if (nextMachine && nextMachine !== this._machineId) {
        this._switchZoneOrMachine(this._zoneKey, nextMachine);
      }
    });

    // Right panel 2-Tab switcher (Structure vs Motor/Sensor Upgrade)
    this._panelTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-panel-tab]');
      if (!btn) return;
      const nextTab = btn.getAttribute('data-panel-tab');
      if (nextTab === 'structure' || nextTab === 'upgrade') {
        this._setActivePanelTab(nextTab);
      }
    });

    // Delegated click handler inside right panel for Scope, Presets, and 4-Tier Switches
    this._infoPanel.addEventListener('click', (e) => {
      const scopeBtn = e.target.closest('[data-up-scope]');
      if (scopeBtn) {
        const nextScope = scopeBtn.getAttribute('data-up-scope');
        if (nextScope === 'zone' || nextScope === 'all') {
          this._upgradeScope = nextScope;
          this._renderInfoPanel();
        }
        return;
      }

      const presetBtn = e.target.closest('[data-preset]');
      if (presetBtn) {
        const presetId = presetBtn.getAttribute('data-preset');
        this._applyPreset(presetId);
        return;
      }

      const tierBtn = e.target.closest('[data-mod-key][data-tier]');
      if (tierBtn) {
        const modKey = tierBtn.getAttribute('data-mod-key');
        const tier = tierBtn.getAttribute('data-tier');
        this._setModuleTier(modKey, tier);
      }
    });

    // Footer buttons: Apply to 3D Main Sim + View on Main 3D Machine + Reset
    backdrop.querySelector('[data-sdm="apply-sim"]').addEventListener('click', () => {
      this._applyToMainSimulator();
    });
    this._viewMainBtn.addEventListener('click', () => {
      this._closeAndFocusMainMachine();
    });
    backdrop.querySelector('[data-sdm="reset-tiers"]').addEventListener('click', () => {
      this._resetTiers();
    });

    // 3D viewport controls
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

  _setModuleTier(modKey, tier) {
    if (!modKey || !MECHATRONICS_TIER_ORDER.includes(tier)) return;
    if (this.simState && typeof this.simState.setMechatronicsTier === 'function') {
      this.simState.setMechatronicsTier(this._machineId, modKey, tier);
    } else {
      this._localTiers[this._machineId] = {
        ...this._localTiers[this._machineId],
        [modKey]: tier,
      };
    }
    this._syncPanelTabs();
    this._updateSpeedMultBadge();
    this._renderInfoPanel();
  }

  _applyPreset(presetId) {
    if (!presetId) return;
    if (this.simState && typeof this.simState.applyMechatronicsPreset === 'function') {
      this.simState.applyMechatronicsPreset(this._machineId, presetId);
    } else {
      const preset = MECHATRONICS_PRESETS.find((p) => (p.id || p.key) === presetId);
      if (preset && preset.tiers) {
        this._localTiers[this._machineId] = { ...getDefaultMechatronicsMap(), ...preset.tiers };
      }
    }
    this._syncPanelTabs();
    this._updateSpeedMultBadge();
    this._renderInfoPanel();
  }

  _resetTiers() {
    if (this.simState && typeof this.simState.resetMechatronicsTiers === 'function') {
      this.simState.resetMechatronicsTiers(this._machineId);
    } else {
      this._localTiers[this._machineId] = getDefaultMechatronicsMap();
    }
    this._syncPanelTabs();
    this._updateSpeedMultBadge();
    this._renderInfoPanel();
  }

  _applyToMainSimulator() {
    const evalRes = this._evaluateCurrent(this._machineId);
    if (this.simState && typeof this.simState.applyMechatronicsToSim === 'function') {
      this.simState.applyMechatronicsToSim(this._machineId);
    } else if (this.simState && typeof this.simState.setIndexTime === 'function') {
      this.simState.setIndexTime(this._machineId, evalRes.current.indexTimeSec);
    }
    const idx = Number(evalRes?.current?.indexTimeSec || 0).toFixed(2);
    const upeh = Math.round(evalRes?.current?.effectiveUpeh ?? evalRes?.current?.upeh ?? 0).toLocaleString();
    this._viewMainBtn.textContent = `✓ 적용 완료 (Idx ${idx}s · UPEH ${upeh}) — 본체에서 바로 확인 →`;
    this._viewMainBtn.classList.add('is-shown');
    this._applyToastEl.classList.remove('is-shown');
    clearTimeout(this._applyToastTimer);
    this._applyToastTimer = setTimeout(() => {
      this._viewMainBtn?.classList.remove('is-shown');
    }, 9000);
  }

  _closeAndFocusMainMachine() {
    const targetMachine = this._machineId;
    const targetZone = this._zoneKey;
    this.close();

    // Ensure target machine is visible (preserve 'compare' if already comparing)
    if (this.simState && this.simState.activeMachine !== 'compare' && this.simState.activeMachine !== targetMachine) {
      this.simState.setMachine?.(targetMachine);
    }
    const modId = ZONE_FOCUS_MODULE_ID[targetZone]?.[targetMachine];
    const sm = typeof window !== 'undefined' ? window.__SIM__?.sceneManager : null;
    if (sm && modId && typeof sm.focusOnComponent === 'function') {
      setTimeout(() => sm.focusOnComponent(modId, 0.85), 60);
    }
  }

  _setActivePanelTab(tab) {
    const next = tab === 'upgrade' ? 'upgrade' : 'structure';
    this._activePanelTab = next;
    this._syncPanelTabs();
    this._renderInfoPanel();
    // Ensure Three.js canvas resizes cleanly after CSS grid transition
    requestAnimationFrame(() => this._handleResize());
    setTimeout(() => this._handleResize(), 240);
  }

  _syncPanelTabs() {
    const isUp = this._activePanelTab === 'upgrade';
    this._dialog.classList.toggle('is-upgrade-mode', isUp);
    this._upgradeFooter.classList.toggle('is-visible', isUp);

    for (const btn of this._panelTabs.querySelectorAll('[data-panel-tab]')) {
      btn.classList.toggle('is-active', btn.getAttribute('data-panel-tab') === this._activePanelTab);
    }

    const modCount = this._countModifiedTiers(this._machineId);
    this._modBadgeEl.textContent = modCount > 0 ? `${modCount} 변경` : '0';
    this._modBadgeEl.classList.toggle('is-zero', modCount === 0);
  }

  _updateSpeedMultBadge() {
    const res = this._evaluateCurrent(this._machineId);
    const mult = this._mechaSpeedMult;
    if (Math.abs(mult - 1.0) > 0.02) {
      this._speedMultPill.style.display = 'inline-flex';
      this._speedMultPill.classList.toggle('is-slow', mult < 1.0);
      this._speedMultPill.textContent =
        mult >= 1.0
          ? `⚡ 업그레이드 구동 ${mult.toFixed(2)}× (Idx ${res.current.indexTimeSec.toFixed(2)}s)`
          : `⚠️ 저하 구동 ${mult.toFixed(2)}× (Idx ${res.current.indexTimeSec.toFixed(2)}s)`;
    } else {
      this._speedMultPill.style.display = 'none';
    }

    // Update live 3D Hardware Mode Pill inside left viewport
    if (this._hwModePill) {
      const tiers = this._getTierMap(this._machineId);
      let cFuture = 0;
      let cAvail = 0;
      let cRemoved = 0;
      for (const mod of MECHATRONICS_MODULES) {
        const t = tiers[getModKey(mod)] || 'baseline';
        if (t === 'future') cFuture++;
        else if (t === 'available') cAvail++;
        else if (t === 'removed') cRemoved++;
      }
      this._hwModePill.classList.remove('mode-future', 'mode-available', 'mode-removed');
      if (cFuture > 0) {
        this._hwModePill.classList.add('mode-future');
        this._hwModePill.textContent = `🚀 미래 혁신 3D 하드웨어 표시 중 (${cFuture}개 모듈)`;
      } else if (cAvail > 0 && cAvail >= cRemoved) {
        this._hwModePill.classList.add('mode-available');
        this._hwModePill.textContent = `🟢 현존 고급 3D 표시 중 (${cAvail}개 모듈)`;
      } else if (cRemoved > 0) {
        this._hwModePill.classList.add('mode-removed');
        this._hwModePill.textContent = `⚠️ 제거/단순화 3D 표시 중 (${cRemoved}개 모듈)`;
      } else {
        this._hwModePill.textContent = '⚙️ 표준 기준 3D 하드웨어';
      }
    }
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
   * @param {{ tab?: 'structure'|'upgrade', scope?: 'zone'|'all' }} [opts={}]
   */
  open(zoneKey = 'loader', machineId = null, opts = {}) {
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
    this._activePanelTab = opts?.tab === 'upgrade' ? 'upgrade' : 'structure';
    this._upgradeScope = opts?.scope === 'all' ? 'all' : 'zone';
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

    this._syncHeaderAndTabs();
    this._syncPanelTabs();
    this._updateSpeedMultBadge();

    if (!wasOpen) {
      window.addEventListener('keydown', this._onKeyDown);
      this._initWebGL();
    }

    this._renderInfoPanel();
    this._syncControlButtons();
    this._mountDiorama();

    if (!wasOpen) {
      this._lastTime = performance.now();
      this._startLoop();
    } else {
      requestAnimationFrame(() => this._handleResize());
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
    clearTimeout(this._applyToastTimer);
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
    this._syncPanelTabs();
    this._updateSpeedMultBadge();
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
      const isAct = btn.getAttribute('data-zone') === this._zoneKey;
      btn.classList.toggle('is-active', isAct);
      if (isAct && typeof btn.scrollIntoView === 'function') {
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }

    for (const btn of this._machineSwitch.querySelectorAll('[data-machine]')) {
      btn.classList.toggle('is-active', btn.getAttribute('data-machine') === this._machineId);
    }

    // Show interactive live temperature slider inside SOAK and C-Tray Direct zones!
    this._tempGroup.style.display =
      this._zoneKey === 'soak' || this._zoneKey === 'ctray-direct' ? 'inline-flex' : 'none';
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
    if (this._activePanelTab === 'upgrade') {
      this._renderUpgradePanel();
    } else {
      this._renderStructurePanel();
    }
  }

  _renderStructurePanel() {
    const content = ZONE_CONTENT[this._zoneKey] || ZONE_CONTENT.loader;
    const isM62 = this._machineId === 'm6242p';
    const chips = content.specChips?.[this._machineId] || [];
    const tierMap = this._getTierMap(this._machineId);
    const activeFutureZoneMods = MECHATRONICS_MODULES.filter((mod) => {
      const zks = getModZoneKeys(mod);
      return zks.includes(this._zoneKey) && (tierMap[getModKey(mod)] || 'baseline') === 'future';
    });

    const futureStructHtml =
      activeFutureZoneMods.length > 0
        ? `
      <div class="sdm-struct-future-box" data-sdm="structure-future-refs">
        <div class="sdm-struct-future-head">
          <span>🚀 미래 혁신 적용 기술 — 용어 풀이 & 검증 출처</span>
          <span class="sdm-trl-pill tier-future">${activeFutureZoneMods.length}개 모듈</span>
        </div>
        ${activeFutureZoneMods
          .map((mod) => {
            const fst = getModState(mod, 'future');
            const terms = Array.isArray(fst.termsKo) ? fst.termsKo : [];
            const src = fst.sourceKo || '';
            return `
            <div class="sdm-struct-future-item">
              <div class="sdm-struct-future-mod">${escapeHtml(mod.nameKo)} · <span style="color:#c4b5fd;font-weight:700;">${escapeHtml(fst.shortSpecKo || '')}</span></div>
              ${
                terms.length > 0
                  ? `<div class="sdm-future-terms">
                      ${terms
                        .map(
                          (t) =>
                            `<div class="sdm-future-term-item">📖 <span class="sdm-future-term-key">${escapeHtml(t.term)}</span>: ${escapeHtml(t.desc)}</div>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
              ${
                src
                  ? `<div class="sdm-future-source">📚 <strong>출처:</strong> ${escapeHtml(src)}</div>`
                  : ''
              }
            </div>`;
          })
          .join('')}
      </div>`
        : '';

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

      ${futureStructHtml}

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

  _detectActivePreset(tierMap) {
    for (const preset of MECHATRONICS_PRESETS) {
      const pTiers = preset.tiers || preset.states || {};
      let match = true;
      for (const mod of MECHATRONICS_MODULES) {
        const k = getModKey(mod);
        if ((tierMap[k] || 'baseline') !== (pTiers[k] || 'baseline')) {
          match = false;
          break;
        }
      }
      if (match) return preset.id || preset.key;
    }
    return null;
  }

  _renderUpgradePanel() {
    const tierMap = this._getTierMap(this._machineId);
    const evalRes = this._evaluateCurrent(this._machineId);
    const base = evalRes.baseline || {};
    const cur = evalRes.current || {};
    const delta = evalRes.delta || {};
    const warnings = Array.isArray(evalRes.warnings) ? evalRes.warnings : [];
    const perImpactMap = new Map();
    if (Array.isArray(evalRes.perModuleImpacts)) {
      for (const item of evalRes.perModuleImpacts) {
        if (item && (item.key || item.id)) perImpactMap.set(item.key || item.id, item);
      }
    } else if (evalRes.perModuleImpacts && typeof evalRes.perModuleImpacts === 'object') {
      for (const [k, v] of Object.entries(evalRes.perModuleImpacts)) perImpactMap.set(k, v);
    }

    const zoneModules = MECHATRONICS_MODULES.filter((m) => getModZoneKeys(m).includes(this._zoneKey));
    const displayModules =
      this._upgradeScope === 'all' || zoneModules.length === 0 ? MECHATRONICS_MODULES : zoneModules;

    const activePresetId = this._detectActivePreset(tierMap);
    const zoneMeta = DETAIL_ZONES.find((z) => z.key === this._zoneKey) || DETAIL_ZONES[0];

    // Normalized KPI values (resilient to minor property naming variations)
    const baseUpeh = Math.round(base.effectiveUpeh ?? base.upeh ?? 0);
    const curUpeh = Math.round(cur.effectiveUpeh ?? cur.upeh ?? 0);
    const upehPct =
      typeof delta.effectiveUpehPct === 'number'
        ? delta.effectiveUpehPct
        : baseUpeh > 0
        ? ((curUpeh - baseUpeh) / baseUpeh) * 100
        : 0;
    const baseUph = Math.round(base.idealUph ?? base.uph ?? 0);
    const curUph = Math.round(cur.idealUph ?? cur.uph ?? 0);

    const baseIdx = Number(base.indexTimeSec ?? 3.7);
    const curIdx = Number(cur.indexTimeSec ?? baseIdx);
    const dIdx = curIdx - baseIdx;
    const baseTact = Number(base.tactTimeSec ?? (Number(this.simState?.testTimeSec) || 40) + baseIdx);
    const curTact = Number(cur.tactTimeSec ?? (Number(this.simState?.testTimeSec) || 40) + curIdx);

    const baseYield = Number(base.yieldPct ?? 96.5);
    const curYield = Number(cur.yieldPct ?? baseYield);
    const dYield = curYield - baseYield;
    const baseRetest = Number(base.retestPct ?? 1.8);
    const curRetest = Number(cur.retestPct ?? baseRetest);

    const baseJamInv = Number(base.jamRateInverse ?? 12000);
    const curJamInv = Number(cur.jamRateInverse ?? baseJamInv);
    const jamDeltaPct = baseJamInv > 0 && curJamInv > 0 ? ((baseJamInv / curJamInv) - 1) * 100 : 0;
    const baseMtba = Number(base.mtbaMin ?? 20);
    const curMtba = Number(cur.mtbaMin ?? baseMtba);

    const baseUm = Number(base.placementUm ?? 25);
    const curUm = Number(cur.placementUm ?? baseUm);
    const baseTh = Number(base.thermalC ?? 1.5);
    const curTh = Number(cur.thermalC ?? baseTh);

    const bomDelta = Number(cur.bomCostDeltaPct ?? delta.bomCostDeltaPct ?? 0);

    const upehCls = upehPct > 0.05 ? 'is-good' : upehPct < -0.05 ? 'is-bad' : 'is-neutral';
    const idxCls = dIdx < -0.01 ? 'is-good' : dIdx > 0.01 ? 'is-bad' : 'is-neutral';
    const yieldCls = dYield > 0.005 ? 'is-good' : dYield < -0.005 ? 'is-bad' : 'is-neutral';
    const jamCls = jamDeltaPct < -1 ? 'is-good' : jamDeltaPct > 1 ? 'is-bad' : 'is-neutral';
    const precImproved = curUm < baseUm - 0.1 || curTh < baseTh - 0.01;
    const precWorse = curUm > baseUm + 0.1 || curTh > baseTh + 0.01;
    const precCls = precImproved && !precWorse ? 'is-good' : precWorse ? 'is-bad' : 'is-neutral';
    const bomCls = bomDelta < -0.1 ? 'is-good' : bomDelta > 20 ? 'is-bad' : 'is-neutral';

    const maxUpehScale = Math.max(baseUpeh * 1.35, curUpeh * 1.05, 1);
    const baseBarW = Math.min(100, (baseUpeh / maxUpehScale) * 100).toFixed(1);
    const curBarW = Math.min(100, (curUpeh / maxUpehScale) * 100).toFixed(1);

    const testSec = Number(this.simState?.testTimeSec) || 40;
    const para = Number(this.simState?.parallelism) || 512;
    const temp = Math.round(this._readSimTemp());

    this._infoPanel.innerHTML = `
      <div class="sdm-up-toolbar">
        <div class="sdm-up-top-row">
          <div class="sdm-scope-switch">
            <button type="button" class="sdm-scope-btn ${this._upgradeScope === 'zone' ? 'is-active' : ''}" data-up-scope="zone">
              ${escapeHtml(zoneMeta.labelKo)} 부품 (${zoneModules.length})
            </button>
            <button type="button" class="sdm-scope-btn ${this._upgradeScope === 'all' ? 'is-active' : ''}" data-up-scope="all">
              전체 설비 통합 (${MECHATRONICS_MODULES.length})
            </button>
          </div>
          <span class="sdm-up-context-tag">Test ${testSec.toFixed(0)}s · ${para}P · ${temp > 0 ? '+' : ''}${temp}°C</span>
        </div>

        <div class="sdm-preset-row">
          ${MECHATRONICS_PRESETS.map((p) => {
            const pid = p.id || p.key;
            const label = p.shortLabelKo || p.labelKo || p.nameKo || pid;
            return `<button type="button" class="sdm-preset-pill ${activePresetId === pid ? 'is-active' : ''}" data-preset="${escapeHtml(pid)}">${escapeHtml(label)}</button>`;
          }).join('')}
        </div>
      </div>

      <div class="sdm-kpi-grid">
        <div class="sdm-kpi-card is-hero">
          <div class="sdm-kpi-head">
            <span class="sdm-kpi-label">실효 UPEH</span>
            <span class="sdm-delta-pill ${upehCls}">${upehPct > 0.05 ? '▲ ' : upehPct < -0.05 ? '▼ ' : ''}${fmtSigned(upehPct, 1, '%')}</span>
          </div>
          <div class="sdm-kpi-ba">
            <span class="sdm-kpi-before">${baseUpeh.toLocaleString()}</span>
            <span class="sdm-kpi-arrow">→</span>
            <span class="sdm-kpi-after ${upehCls}">${curUpeh.toLocaleString()}</span>
          </div>
          <div class="sdm-bar-track">
            <div class="sdm-bar-base" style="width:${baseBarW}%"></div>
            <div class="sdm-bar-cur ${upehCls}" style="width:${curBarW}%"></div>
          </div>
          <div class="sdm-kpi-sub">순간 UPH ${baseUph.toLocaleString()} → ${curUph.toLocaleString()}</div>
        </div>

        <div class="sdm-kpi-card">
          <div class="sdm-kpi-head">
            <span class="sdm-kpi-label">Index Time</span>
            <span class="sdm-delta-pill ${idxCls}">${dIdx < -0.01 ? '▼ ' : dIdx > 0.01 ? '▲ ' : ''}${fmtSigned(dIdx, 2, 's')}</span>
          </div>
          <div class="sdm-kpi-ba">
            <span class="sdm-kpi-before">${baseIdx.toFixed(2)}s</span>
            <span class="sdm-kpi-arrow">→</span>
            <span class="sdm-kpi-after ${idxCls}">${curIdx.toFixed(2)}s</span>
          </div>
          <div class="sdm-kpi-sub">Tact ${baseTact.toFixed(1)}s → ${curTact.toFixed(1)}s</div>
        </div>

        <div class="sdm-kpi-card">
          <div class="sdm-kpi-head">
            <span class="sdm-kpi-label">실효 수율 (Yield)</span>
            <span class="sdm-delta-pill ${yieldCls}">${dYield > 0.005 ? '▲ ' : dYield < -0.005 ? '▼ ' : ''}${fmtSigned(dYield, 2, '%p')}</span>
          </div>
          <div class="sdm-kpi-ba">
            <span class="sdm-kpi-before">${baseYield.toFixed(2)}%</span>
            <span class="sdm-kpi-arrow">→</span>
            <span class="sdm-kpi-after ${yieldCls}">${curYield.toFixed(2)}%</span>
          </div>
          <div class="sdm-kpi-sub">재검률 ${baseRetest.toFixed(2)}% → ${curRetest.toFixed(2)}%</div>
        </div>

        <div class="sdm-kpi-card">
          <div class="sdm-kpi-head">
            <span class="sdm-kpi-label">Jam Rate · MTBA</span>
            <span class="sdm-delta-pill ${jamCls}">Jam ${fmtSigned(jamDeltaPct, 0, '%')}</span>
          </div>
          <div class="sdm-kpi-ba">
            <span class="sdm-kpi-before">1/${fmtCompactK(baseJamInv)}</span>
            <span class="sdm-kpi-arrow">→</span>
            <span class="sdm-kpi-after ${jamCls}">1/${fmtCompactK(curJamInv)}</span>
          </div>
          <div class="sdm-kpi-sub">MTBA ${baseMtba.toFixed(1)}분 → ${curMtba.toFixed(1)}분</div>
        </div>

        <div class="sdm-kpi-card">
          <div class="sdm-kpi-head">
            <span class="sdm-kpi-label">정밀도 (배치 · 온도)</span>
            <span class="sdm-delta-pill ${precCls}">${precImproved && !precWorse ? '고정밀' : precWorse ? '정밀 저하' : '기준'}</span>
          </div>
          <div class="sdm-kpi-ba">
            <span class="sdm-kpi-before">±${baseUm.toFixed(0)}µm</span>
            <span class="sdm-kpi-arrow">→</span>
            <span class="sdm-kpi-after ${precCls}">±${curUm.toFixed(1)}µm</span>
          </div>
          <div class="sdm-kpi-sub">온도 ±${baseTh.toFixed(2)}°C → ±${curTh.toFixed(2)}°C</div>
        </div>

        <div class="sdm-kpi-card">
          <div class="sdm-kpi-head">
            <span class="sdm-kpi-label">설비 원가 (BOM Δ)</span>
            <span class="sdm-delta-pill ${bomCls}">${bomDelta > 0.05 ? '투자' : bomDelta < -0.05 ? '절감' : '기준'}</span>
          </div>
          <div class="sdm-kpi-ba">
            <span class="sdm-kpi-after ${bomDelta < -0.05 ? 'is-good' : ''}">${fmtSigned(bomDelta, 1, '%')}</span>
          </div>
          <div class="sdm-kpi-sub">가동률 ${Number(cur.availabilityPct ?? 92).toFixed(1)}% · 셋업 ${Number(cur.changeoverMin ?? 30).toFixed(0)}분</div>
        </div>
      </div>

      ${
        warnings.length > 0
          ? `<div class="sdm-alerts">
              ${warnings
                .map((w) => {
                  const title = typeof w === 'object' ? w.titleKo || '' : '';
                  const detail = typeof w === 'string' ? w : w.detailKo || w.messageKo || w.text || w.message || '';
                  const sev = typeof w === 'object' ? w.severity || w.type || 'warning' : 'warning';
                  const cls =
                    sev === 'synergy' || sev === 'success' || sev === 'info'
                      ? 'is-synergy'
                      : sev === 'danger' || sev === 'critical' || sev === 'error'
                      ? 'is-danger'
                      : 'is-warning';
                  const icon = cls === 'is-synergy' ? '✨' : cls === 'is-danger' ? '🚨' : '⚠️';
                  return `<div class="sdm-alert-banner ${cls}">
                    <span>${icon}</span>
                    <div>
                      ${title ? `<div style="font-weight:800;margin-bottom:2px;">${escapeHtml(title)}</div>` : ''}
                      <div style="opacity:0.9;font-weight:500;">${escapeHtml(detail)}</div>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>`
          : ''
      }

      <div class="sdm-comp-list">
        ${displayModules
          .map((mod) => {
            const key = getModKey(mod);
            const activeTier = tierMap[key] || 'baseline';
            const baseSt = getModState(mod, 'baseline');
            const curSt = getModState(mod, activeTier);
            const eff = perImpactMap.get(key) || curSt;
            const cat = CATEGORY_LABELS[mod.category] || { text: '모듈', cls: 'cat-mech' };
            const tierMeta = MECHATRONICS_TIERS?.[activeTier] || {};
            const trlBadge = eff.synergyActive
              ? '✨ 비전 시너지'
              : curSt.trlLabel ||
                tierMeta.badgeKo ||
                (activeTier === 'available'
                  ? '즉시 적용 · TRL 9'
                  : activeTier === 'future'
                  ? '미래 혁신 · TRL 5~7'
                  : activeTier === 'removed'
                  ? '제거 경고'
                  : '기준선');

            const dIdxMod = Number(eff.deltaIndexSec ?? curSt.deltaIndexSec ?? 0);
            const dYldMod = Number(eff.deltaYieldPct ?? curSt.deltaYieldPct ?? 0);
            const jamMult = Number(eff.jamRateMultiplier ?? curSt.jamRateMultiplier ?? 1);
            const jamPctMod = Math.round((jamMult - 1) * 100);
            const bomMod = Number(eff.bomCostDeltaPct ?? curSt.bomCostDeltaPct ?? 0);
            const whyText = eff.whyKo || curSt.whyKo || '';

            const chips = [];
            if (Math.abs(dIdxMod) >= 0.01) {
              chips.push(
                `<span class="sdm-imp-chip ${dIdxMod < 0 ? 'is-good' : 'is-bad'}">Index ${fmtSigned(dIdxMod, 2, 's')}</span>`
              );
            }
            if (Math.abs(dYldMod) >= 0.01) {
              chips.push(
                `<span class="sdm-imp-chip ${dYldMod > 0 ? 'is-good' : 'is-bad'}">수율 ${fmtSigned(dYldMod, 2, '%p')}</span>`
              );
            }
            if (Math.abs(jamPctMod) >= 1) {
              chips.push(
                `<span class="sdm-imp-chip ${jamPctMod < 0 ? 'is-good' : 'is-bad'}">Jam ${fmtSigned(jamPctMod, 0, '%')}</span>`
              );
            }
            if (Math.abs(bomMod) >= 0.1) {
              chips.push(
                `<span class="sdm-imp-chip ${bomMod < 0 ? 'is-good' : 'is-cost'}">BOM ${fmtSigned(bomMod, 1, '%')}</span>`
              );
            }
            if (chips.length === 0) {
              chips.push(`<span class="sdm-imp-chip">기준 사양 (변동 없음)</span>`);
            }

            const baseSpec = baseSt.shortSpecKo || '표준 기준 사양';
            const curSpec = curSt.shortSpecKo || baseSpec;

            return `
              <article class="sdm-comp-card tier-${escapeHtml(activeTier)}">
                <div class="sdm-comp-head">
                  <span class="sdm-comp-name">${escapeHtml(mod.nameKo)}</span>
                  <span class="sdm-cat-tag ${cat.cls}">${cat.text}</span>
                  <span class="sdm-trl-pill tier-${escapeHtml(activeTier)}">${escapeHtml(trlBadge)}</span>
                </div>

                <div class="sdm-tier-seg" role="group" aria-label="${escapeHtml(mod.nameKo)} 단계 선택">
                  ${MECHATRONICS_TIER_ORDER.map(
                    (t) => `
                    <button type="button" class="sdm-tier-btn ${activeTier === t ? 'is-active' : ''}" data-mod-key="${escapeHtml(key)}" data-tier="${escapeHtml(t)}">
                      ${escapeHtml(TIER_SHORT_LABELS[t] || MECHATRONICS_TIERS?.[t]?.shortLabelKo || t)}
                    </button>
                  `
                  ).join('')}
                </div>

                <div class="sdm-spec-ba">
                  ${
                    activeTier === 'baseline'
                      ? `<span class="sdm-spec-new">${escapeHtml(baseSpec)}</span>`
                      : `<span class="sdm-spec-old">${escapeHtml(baseSpec)}</span>
                         <span class="sdm-spec-arr">→</span>
                         <span class="sdm-spec-new">${escapeHtml(curSpec)}</span>`
                  }
                </div>

                <div class="sdm-impact-row">${chips.join('')}</div>
                ${whyText ? `<div class="sdm-why-line">${escapeHtml(whyText)}</div>` : ''}
                ${
                  activeTier === 'future' && ((Array.isArray(curSt.termsKo) && curSt.termsKo.length > 0) || curSt.sourceKo)
                    ? `<div class="sdm-future-meta" data-sdm-future-ref="${escapeHtml(key)}">
                        <div class="sdm-future-meta-title">📖 용어 풀이 & 📚 검증 출처 (미래 혁신)</div>
                        ${
                          Array.isArray(curSt.termsKo) && curSt.termsKo.length > 0
                            ? `<div class="sdm-future-terms">
                                ${curSt.termsKo
                                  .map(
                                    (t) =>
                                      `<div class="sdm-future-term-item">• <span class="sdm-future-term-key">${escapeHtml(t.term)}</span>: ${escapeHtml(t.desc)}</div>`
                                  )
                                  .join('')}
                              </div>`
                            : ''
                        }
                        ${
                          curSt.sourceKo
                            ? `<div class="sdm-future-source">📚 <strong>출처:</strong> ${escapeHtml(curSt.sourceKo)}</div>`
                            : ''
                        }
                      </div>`
                    : ''
                }
              </article>
            `;
          })
          .join('')}
      </div>
    `;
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
    this._diorama = builder({ machineId: this._machineId, tiers: this._getTierMap(this._machineId) });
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
      this._calloutNodes.push({ el, pos: c.pos, callout: c });
    }
    this._calloutsLayer.style.display = this._showCallouts ? '' : 'none';
  }

  _updateCalloutPositions() {
    if (!this._showCallouts || !this._camera || !this._canvasHost || this._calloutNodes.length === 0) return;
    const w = this._canvasHost.clientWidth;
    const h = this._canvasHost.clientHeight;
    if (w < 10 || h < 10) return;

    for (const item of this._calloutNodes) {
      if (item.callout && item.el.textContent !== item.callout.label) {
        item.el.textContent = item.callout.label;
      }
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
    if (this._activePanelTab !== 'structure') return;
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
        const effectiveSpeed = this._speed * this._mechaSpeedMult;
        const result = this._diorama.update(dt, {
          playing: this._playing,
          speed: effectiveSpeed,
          explodeFactor: this._explodeFactor,
          temperature: this._readSimTemp(),
          machineId: this._machineId,
          tiers: this._getTierMap(this._machineId),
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
