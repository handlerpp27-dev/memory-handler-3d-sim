import { SceneManager } from './scene/SceneManager.js';
import { createSharedMaterials } from './models/shared/materials.js';
import {
  MACHINES,
  MODULE_CATALOG,
  MODULE_GROUPS,
  PROCESS_STAGES,
  CAMERA_PRESETS,
  COMPARISON_MATRIX,
  HANDLER_ENCYCLOPEDIA,
  TIMING_PRESETS,
  STOCKER_ROLES,
  STOCKER_ROLE_ORDER,
  DEFAULT_STOCKER_CONFIG,
  STOCKER_PRESETS,
  getModuleBySubsystem,
} from './data/handlerSpecs.js';
import {
  MECHATRONICS_MODULES,
  MECHATRONICS_PRESETS,
  MECHATRONICS_TIERS,
  MECHATRONICS_TIER_ORDER,
  getDefaultMechatronicsMap,
  normalizeMechatronicsMap,
  evaluateMechatronicsConfig,
} from './data/mechatronicsCatalog.js';
import { buildM6242PModel } from './models/m6242p/index.js';
import { buildSTH5800Model } from './models/sth5800/index.js';
import { UIManager } from './ui/UIManager.js';

export const MIN_SPEED = 0.25;
export const MAX_SPEED = 20.0;
export const VISUAL_CYCLE_DURATION_SEC = 12.0;
export const MIN_TEST_TIME_SEC = 1.0;
export const MAX_TEST_TIME_SEC = 120.0;
export const MIN_INDEX_TIME_SEC = 0.5;
export const MAX_INDEX_TIME_SEC = 15.0;
export const VALID_PARALLELISM = Object.freeze([128, 256, 512, 768, 1024]);
export const DEFAULT_INDEX_TIME_SEC = Object.freeze({ m6242p: 3.7, sth5800: 5.6 });

const EQUAL_STAGE_BOUNDS = Object.freeze(
  Array.from({ length: PROCESS_STAGES.length + 1 }, (_, i) => i / PROCESS_STAGES.length)
);

function clampSpeed(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 5.0;
  return Math.round(Math.min(MAX_SPEED, Math.max(MIN_SPEED, num)) * 100) / 100;
}

function clampTestTime(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 40.0;
  return Math.round(Math.min(MAX_TEST_TIME_SEC, Math.max(MIN_TEST_TIME_SEC, num)) * 10) / 10;
}

function clampIndexTime(value, fallback = 3.7) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(MAX_INDEX_TIME_SEC, Math.max(MIN_INDEX_TIME_SEC, num)) * 10) / 10;
}

function normalizeParallelism(value) {
  const num = Number(value);
  if (VALID_PARALLELISM.includes(num)) return num;
  if (num <= 192) return 128;
  if (num <= 384) return 256;
  if (num <= 640) return 512;
  if (num <= 896) return 768;
  return 1024;
}

function normalizeStockerArray(machineId, arr) {
  const fallback = DEFAULT_STOCKER_CONFIG[machineId] || DEFAULT_STOCKER_CONFIG.m6242p;
  if (!Array.isArray(arr) || arr.length !== fallback.length) {
    return [...fallback];
  }
  return arr.map((r, i) => (Object.prototype.hasOwnProperty.call(STOCKER_ROLES, r) ? r : fallback[i]));
}

/**
 * Computes thermal-adjusted effective Index Time in seconds.
 * Zero thermal overhead at 25°C ambient; up to +10% overhead at extreme temperatures.
 */
export function computeEffectiveIndexSec(machineId, state) {
  const baseIdx =
    state.indexTimeSec?.[machineId] ??
    DEFAULT_INDEX_TIME_SEC[machineId] ??
    3.7;
  const thermalOverhead = Math.min(0.10, (Math.abs(state.temperature - 25) / 135) * 0.08);
  return Math.round(baseIdx * (1 + thermalOverhead) * 100) / 100;
}

/**
 * Computes Tact Time = Test Time + Effective Index Time (seconds).
 */
export function computeTactTimeSec(machineId, state) {
  const effIdx = computeEffectiveIndexSec(machineId, state);
  return Math.round((state.testTimeSec + effIdx) * 100) / 100;
}

/**
 * Computes stage cumulative boundary fractions [0, ..., 1] (length 10).
 * In 'visual' mode: 9 equal slices.
 * In 'physics' mode: Stage 6 (index 5, parallel test) receives
 *   testShare = clamp(testTimeSec / tactTimeSec, 0.28, 0.80),
 *   and the remaining 8 pipelined/index stages split (1 - testShare) evenly.
 */
export function computeStageBounds(machineId, state) {
  if (state.timingMode === 'visual') {
    return [...EQUAL_STAGE_BOUNDS];
  }
  const tact = computeTactTimeSec(machineId, state);
  const rawShare = tact > 0 ? state.testTimeSec / tact : 0.5;
  const testShare = Math.min(0.80, Math.max(0.28, rawShare));
  const otherShare = (1 - testShare) / 8;

  const bounds = [0];
  let acc = 0;
  for (let i = 0; i < PROCESS_STAGES.length; i++) {
    acc += i === 5 ? testShare : otherShare;
    bounds.push(i === PROCESS_STAGES.length - 1 ? 1.0 : Math.round(acc * 100000) / 100000);
  }
  return bounds;
}

/**
 * Maps a 0..1 cycle phase onto discrete stage index 0..8 using cumulative `stageBounds`.
 */
export function phaseToStageIndex(phase, stageBounds) {
  const p = ((phase % 1) + 1) % 1;
  const count = PROCESS_STAGES.length;
  for (let i = 0; i < count; i++) {
    if (p < stageBounds[i + 1]) return i;
  }
  return count - 1;
}

/**
 * Computes effective live UPH for a given machine.
 * - In 'physics' mode: Enforces max-plus mechanical P&P ceiling:
 *     UPH = min((3600 * parallelism) / tactTimeSec, handlerCeilingUph)
 *   where baseline handlerCeilingUph is 42,200 (M6242P) / 29,000 (STH-5800 @ 3BIN)
 *   and scales smoothly with effective Index Time upgrades (capped at 95,000 UPH).
 *   Independent of time-lapse playback `speed`!
 * - In 'visual' mode: Legacy visual-cycle UPH scaled by `speed`.
 */
export function computeMachineUph(machineId, state) {
  if (!state.playing || state.emoStop || !state.docked) return 0;
  if (state.timingMode === 'visual') {
    const spec = MACHINES[machineId];
    const baseUph = spec ? spec.maxUph : 20000;
    const absDelta = Math.abs(state.temperature - 25);
    const thermalFactor = 1 - Math.min(0.085, (absDelta / 135) * 0.08);
    return Math.round(baseUph * clampSpeed(state.speed) * thermalFactor);
  }
  const tact = computeTactTimeSec(machineId, state);
  if (tact <= 0) return 0;
  const siteUph = (3600 * state.parallelism) / tact;
  const baseCeiling = machineId === 'sth5800' ? 29000 : 42200;
  const baseIdx = DEFAULT_INDEX_TIME_SEC[machineId] ?? (machineId === 'sth5800' ? 5.6 : 3.7);
  const effIdx = Math.max(MIN_INDEX_TIME_SEC, computeEffectiveIndexSec(machineId, state));
  const upgradeGain = Math.max(0.45, Math.min(2.6, baseIdx / effIdx));
  const paraScale = state.parallelism > 512 ? state.parallelism / 512 : 1.0;
  const maxCeilingCap = state.parallelism >= 1024 ? 110000 : 95000;
  const handlerCeilingUph = Math.min(maxCeilingCap, baseCeiling * paraScale * upgradeGain);
  return Math.round(Math.min(siteUph, handlerCeilingUph));
}

function makeInitialMachineMetrics(machineId, state) {
  const effectiveIndexSec = computeEffectiveIndexSec(machineId, state);
  const tactTimeSec = computeTactTimeSec(machineId, state);
  return {
    uph: computeMachineUph(machineId, state),
    tactTimeSec,
    testTimeSec: state.testTimeSec,
    effectiveIndexSec,
    parallelism: state.parallelism,
    simClockSec: 0,
    passCount: 0,
    failCount: 0,
    retestCount: 0,
    yieldPct: 96.5,
    totalTested: 0,
    cycleCount: 0,
  };
}

/**
 * Creates the reactive `simState` store shared by SceneManager, both HandlerModels,
 * and UIManager. Supports both `simState.get()` / `simState.set(...)` AND direct
 * property reads (e.g. `simState.timingMode`, `simState.testTimeSec`, `simState.stageBounds`).
 */
export function createSimState(initialOverrides = {}) {
  const baseTiming = {
    timingMode: initialOverrides.timingMode === 'visual' ? 'visual' : 'physics',
    testTimeSec: clampTestTime(initialOverrides.testTimeSec ?? 40.0),
    parallelism: normalizeParallelism(initialOverrides.parallelism ?? 512),
    indexTimeSec: {
      m6242p: clampIndexTime(initialOverrides.indexTimeSec?.m6242p, DEFAULT_INDEX_TIME_SEC.m6242p),
      sth5800: clampIndexTime(initialOverrides.indexTimeSec?.sth5800, DEFAULT_INDEX_TIME_SEC.sth5800),
    },
    playing: initialOverrides.playing ?? true,
    emoStop: initialOverrides.emoStop ?? false,
    docked: initialOverrides.docked ?? true,
    temperature: initialOverrides.temperature ?? 85,
    speed: clampSpeed(initialOverrides.speed ?? 5.0),
  };

  const m6242pMetrics = makeInitialMachineMetrics('m6242p', baseTiming);
  const sth5800Metrics = makeInitialMachineMetrics('sth5800', baseTiming);
  const initialActiveMachine = initialOverrides.activeMachine || 'm6242p';
  const primaryMachine = initialActiveMachine === 'sth5800' ? 'sth5800' : 'm6242p';
  const primaryMetrics = primaryMachine === 'sth5800' ? sth5800Metrics : m6242pMetrics;

  const state = {
    activeMachine: initialActiveMachine, // 'm6242p' | 'sth5800' | 'compare'
    playing: baseTiming.playing,
    speed: baseTiming.speed, // 0.25 .. 20.0 (default 5.0x time-lapse playback)
    timingMode: baseTiming.timingMode, // 'physics' | 'visual'
    testTimeSec: baseTiming.testTimeSec, // 1.0 .. 120.0 (default 40.0s)
    parallelism: baseTiming.parallelism, // 128 | 256 | 512 (default 512)
    indexTimeSec: baseTiming.indexTimeSec, // { m6242p: 3.7, sth5800: 5.6 }
    cyclePhase: 0, // continuous 0..1 of active/primary machine
    activeStage: 0, // discrete 0..8
    activeStageId: PROCESS_STAGES[0].id,
    activeSubsystemKey: PROCESS_STAGES[0].subsystemKey,
    machinePhases: { m6242p: 0, sth5800: 0 },
    machineStages: { m6242p: 0, sth5800: 0 },
    stageBounds: computeStageBounds(primaryMachine, baseTiming),
    stockerConfig: {
      m6242p: normalizeStockerArray('m6242p', initialOverrides.stockerConfig?.m6242p),
      sth5800: normalizeStockerArray('sth5800', initialOverrides.stockerConfig?.sth5800),
    },
    mechatronicsTiers: {
      m6242p: normalizeMechatronicsMap(initialOverrides.mechatronicsTiers?.m6242p),
      sth5800: normalizeMechatronicsMap(initialOverrides.mechatronicsTiers?.sth5800),
    },
    mechatronicsAppliedAt: {
      m6242p: Number(initialOverrides.mechatronicsAppliedAt?.m6242p) || 0,
      sth5800: Number(initialOverrides.mechatronicsAppliedAt?.sth5800) || 0,
    },
    yieldOverride: { m6242p: null, sth5800: null },
    retestOverride: { m6242p: null, sth5800: null },
    temperature: baseTiming.temperature, // °C (-60 .. +160)
    docked: baseTiming.docked,
    testerType: 'advantest', // 'advantest' | 'teradyne'
    autoTeaching: false,
    autoTeachOffset: { dx: 0.0, dy: 0.0, dTheta: 0.0 },
    emoStop: baseTiming.emoStop,
    viewMode: 'cutaway', // 'normal' | 'cutaway' | 'exploded'
    showLabels: true,
    autoOrbit: false,
    selectedId: null,
    hoveredId: null,
    metrics: {
      m6242p: m6242pMetrics,
      sth5800: sth5800Metrics,
      uph: primaryMetrics.uph,
      tactTimeSec: primaryMetrics.tactTimeSec,
      testTimeSec: baseTiming.testTimeSec,
      effectiveIndexSec: primaryMetrics.effectiveIndexSec,
      parallelism: baseTiming.parallelism,
      simClockSec: 0,
      passCount: 0,
      failCount: 0,
      retestCount: 0,
      yieldPct: 96.5,
      totalTested: 0,
      cycleStep: 0,
      cycleTimeSec: 0,
    },
    ...initialOverrides,
  };

  // Re-enforce normalized fields after initialOverrides spread
  state.speed = clampSpeed(state.speed);
  state.timingMode = state.timingMode === 'visual' ? 'visual' : 'physics';
  state.testTimeSec = clampTestTime(state.testTimeSec);
  state.parallelism = normalizeParallelism(state.parallelism);
  state.indexTimeSec = {
    m6242p: clampIndexTime(state.indexTimeSec?.m6242p, DEFAULT_INDEX_TIME_SEC.m6242p),
    sth5800: clampIndexTime(state.indexTimeSec?.sth5800, DEFAULT_INDEX_TIME_SEC.sth5800),
  };
  state.stockerConfig = {
    m6242p: normalizeStockerArray('m6242p', state.stockerConfig?.m6242p),
    sth5800: normalizeStockerArray('sth5800', state.stockerConfig?.sth5800),
  };
  state.mechatronicsTiers = {
    m6242p: normalizeMechatronicsMap(state.mechatronicsTiers?.m6242p),
    sth5800: normalizeMechatronicsMap(state.mechatronicsTiers?.sth5800),
  };
  state.mechatronicsAppliedAt = {
    m6242p: Number(state.mechatronicsAppliedAt?.m6242p) || 0,
    sth5800: Number(state.mechatronicsAppliedAt?.sth5800) || 0,
  };
  state.stageBounds = computeStageBounds(
    state.activeMachine === 'sth5800' ? 'sth5800' : 'm6242p',
    state
  );

  const globalListeners = new Set();
  const keyListeners = new Map();

  function refreshDerivedTimingMetrics() {
    for (const mId of ['m6242p', 'sth5800']) {
      const m = state.metrics[mId];
      m.effectiveIndexSec = computeEffectiveIndexSec(mId, state);
      m.tactTimeSec = computeTactTimeSec(mId, state);
      m.testTimeSec = state.testTimeSec;
      m.parallelism = state.parallelism;
      m.uph = computeMachineUph(mId, state);
    }
    const focusId = state.activeMachine === 'sth5800' ? 'sth5800' : 'm6242p';
    state.stageBounds = computeStageBounds(focusId, state);
    syncActiveMetricsMirror();
  }

  function syncActiveMetricsMirror() {
    const m = state.metrics;
    const focusId = state.activeMachine === 'sth5800' ? 'sth5800' : 'm6242p';
    const focusSrc = m[focusId] || m.m6242p;

    m.tactTimeSec = focusSrc.tactTimeSec;
    m.testTimeSec = state.testTimeSec;
    m.effectiveIndexSec = focusSrc.effectiveIndexSec;
    m.parallelism = state.parallelism;

    if (state.activeMachine === 'compare') {
      const pass = m.m6242p.passCount + m.sth5800.passCount;
      const fail = m.m6242p.failCount + m.sth5800.failCount;
      const retest = m.m6242p.retestCount + m.sth5800.retestCount;
      const total = pass + fail + retest;
      m.uph = m.m6242p.uph + m.sth5800.uph;
      m.passCount = pass;
      m.failCount = fail;
      m.retestCount = retest;
      m.totalTested = total;
      m.yieldPct = total > 0 ? Number(((pass / total) * 100).toFixed(1)) : 96.5;
      m.simClockSec = Math.max(m.m6242p.simClockSec, m.sth5800.simClockSec);
    } else {
      m.uph = focusSrc.uph;
      m.passCount = focusSrc.passCount;
      m.failCount = focusSrc.failCount;
      m.retestCount = focusSrc.retestCount;
      m.totalTested = focusSrc.totalTested;
      m.yieldPct = focusSrc.yieldPct;
      m.simClockSec = focusSrc.simClockSec;
    }
  }

  function notify(changedKeys) {
    if (changedKeys.length === 0) return;
    for (const fn of globalListeners) {
      fn(state, changedKeys);
    }
    for (const key of changedKeys) {
      const bucket = keyListeners.get(key);
      if (bucket) {
        for (const fn of bucket) {
          fn(state[key], state, key);
        }
      }
    }
  }

  const TIMING_TRIGGER_KEYS = new Set([
    'timingMode',
    'testTimeSec',
    'indexTimeSec',
    'parallelism',
    'temperature',
    'speed',
    'playing',
    'emoStop',
    'docked',
    'activeMachine',
  ]);

  const store = {
    get() {
      return state;
    },

    set(partial) {
      if (!partial || typeof partial !== 'object') return;
      const changed = [];
      let timingDirty = false;

      for (const [key, value] of Object.entries(partial)) {
        if (key === 'metrics' && value && typeof value === 'object') {
          let dirty = false;
          for (const [mk, mv] of Object.entries(value)) {
            if ((mk === 'm6242p' || mk === 'sth5800') && mv && typeof mv === 'object') {
              for (const [subK, subV] of Object.entries(mv)) {
                if (state.metrics[mk][subK] !== subV) {
                  state.metrics[mk][subK] = subV;
                  dirty = true;
                }
              }
            } else if (state.metrics[mk] !== mv) {
              state.metrics[mk] = mv;
              dirty = true;
            }
          }
          if (dirty) {
            syncActiveMetricsMirror();
            changed.push('metrics');
          }
        } else if (key === 'indexTimeSec' && value && typeof value === 'object') {
          const nextIdx = {
            m6242p: clampIndexTime(value.m6242p ?? state.indexTimeSec.m6242p, DEFAULT_INDEX_TIME_SEC.m6242p),
            sth5800: clampIndexTime(value.sth5800 ?? state.indexTimeSec.sth5800, DEFAULT_INDEX_TIME_SEC.sth5800),
          };
          if (
            nextIdx.m6242p !== state.indexTimeSec.m6242p ||
            nextIdx.sth5800 !== state.indexTimeSec.sth5800
          ) {
            state.indexTimeSec = nextIdx;
            changed.push('indexTimeSec');
            timingDirty = true;
          }
        } else {
          let nextValue = value;
          if (key === 'speed') nextValue = clampSpeed(value);
          else if (key === 'testTimeSec') nextValue = clampTestTime(value);
          else if (key === 'parallelism') nextValue = normalizeParallelism(value);
          else if (key === 'timingMode') nextValue = value === 'visual' ? 'visual' : 'physics';

          if (state[key] !== nextValue) {
            state[key] = nextValue;
            changed.push(key);
            if (TIMING_TRIGGER_KEYS.has(key)) timingDirty = true;
          }
        }
      }

      if (timingDirty) {
        refreshDerivedTimingMetrics();
        if (!changed.includes('stageBounds')) changed.push('stageBounds');
        if (!changed.includes('metrics')) changed.push('metrics');
      }

      notify(changed);
    },

    updateMetrics(partialMetrics) {
      this.set({ metrics: partialMetrics });
    },

    resetMetrics() {
      const m6 = makeInitialMachineMetrics('m6242p', state);
      const s5 = makeInitialMachineMetrics('sth5800', state);
      this.set({
        cyclePhase: 0,
        activeStage: 0,
        activeStageId: PROCESS_STAGES[0].id,
        activeSubsystemKey: PROCESS_STAGES[0].subsystemKey,
        machinePhases: { m6242p: 0, sth5800: 0 },
        machineStages: { m6242p: 0, sth5800: 0 },
        metrics: {
          m6242p: m6,
          sth5800: s5,
          simClockSec: 0,
          cycleStep: 0,
          cycleTimeSec: 0,
        },
      });
    },

    setMachine(mode) {
      if (mode !== 'm6242p' && mode !== 'sth5800' && mode !== 'compare') return;
      this.set({ activeMachine: mode });
    },

    setTimingMode(mode) {
      if (mode !== 'physics' && mode !== 'visual') return;
      this.set({ timingMode: mode });
    },

    setTestTime(sec) {
      this.set({ testTimeSec: clampTestTime(sec) });
    },

    setIndexTime(machineId, sec) {
      if (machineId !== 'm6242p' && machineId !== 'sth5800') return;
      this.set({
        indexTimeSec: {
          ...state.indexTimeSec,
          [machineId]: clampIndexTime(sec, DEFAULT_INDEX_TIME_SEC[machineId]),
        },
      });
    },

    setParallelism(p) {
      this.set({ parallelism: normalizeParallelism(p) });
    },

    applyTimingPreset(presetId) {
      const preset = TIMING_PRESETS.find((p) => p.id === presetId);
      if (!preset) return null;
      this.set({
        timingMode: 'physics',
        testTimeSec: preset.testTimeSec,
        indexTimeSec: { ...preset.indexTimeSec },
        parallelism: preset.parallelism,
      });
      return preset;
    },

    setStockerBayRole(machineId, bayIndex, role) {
      if (machineId !== 'm6242p' && machineId !== 'sth5800') return false;
      if (!Object.prototype.hasOwnProperty.call(STOCKER_ROLES, role)) return false;
      const curArr = state.stockerConfig[machineId];
      const idx = Math.floor(Number(bayIndex));
      if (!Number.isFinite(idx) || idx < 0 || idx >= curArr.length) return false;
      if (curArr[idx] === role) return true;

      const nextArr = [...curArr];
      nextArr[idx] = role;
      this.set({
        stockerConfig: {
          ...state.stockerConfig,
          [machineId]: nextArr,
        },
      });
      return true;
    },

    cycleStockerBayRole(machineId, bayIndex) {
      if (machineId !== 'm6242p' && machineId !== 'sth5800') return null;
      const curArr = state.stockerConfig[machineId];
      const idx = Math.floor(Number(bayIndex));
      if (!Number.isFinite(idx) || idx < 0 || idx >= curArr.length) return null;
      const curIdx = STOCKER_ROLE_ORDER.indexOf(curArr[idx]);
      const nextRole = STOCKER_ROLE_ORDER[(curIdx + 1) % STOCKER_ROLE_ORDER.length];
      this.setStockerBayRole(machineId, idx, nextRole);
      return nextRole;
    },

    applyStockerPreset(machineId, presetId) {
      const preset = STOCKER_PRESETS.find((p) => p.id === presetId);
      if (!preset) return null;
      const next = { ...state.stockerConfig };
      if (!machineId || machineId === 'compare' || machineId === 'all') {
        next.m6242p = [...preset.m6242p];
        next.sth5800 = [...preset.sth5800];
      } else if (machineId === 'm6242p' || machineId === 'sth5800') {
        next[machineId] = [...preset[machineId]];
      } else {
        return null;
      }
      this.set({ stockerConfig: next });
      return preset;
    },

    resetStockerConfig(machineId) {
      const next = { ...state.stockerConfig };
      if (!machineId || machineId === 'compare' || machineId === 'all') {
        next.m6242p = [...DEFAULT_STOCKER_CONFIG.m6242p];
        next.sth5800 = [...DEFAULT_STOCKER_CONFIG.sth5800];
      } else if (machineId === 'm6242p' || machineId === 'sth5800') {
        next[machineId] = [...DEFAULT_STOCKER_CONFIG[machineId]];
      } else {
        return;
      }
      this.set({ stockerConfig: next });
    },

    setMechatronicsTier(machineId, moduleKey, tier) {
      if (machineId !== 'm6242p' && machineId !== 'sth5800') return false;
      if (!MECHATRONICS_TIER_ORDER.includes(tier)) return false;
      const curMap = state.mechatronicsTiers[machineId];
      if (!Object.prototype.hasOwnProperty.call(curMap, moduleKey)) return false;
      if (curMap[moduleKey] === tier) return true;

      const stamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.set({
        mechatronicsTiers: {
          ...state.mechatronicsTiers,
          [machineId]: {
            ...curMap,
            [moduleKey]: tier,
          },
        },
        mechatronicsAppliedAt: {
          ...state.mechatronicsAppliedAt,
          [machineId]: stamp,
        },
      });
      return true;
    },

    applyMechatronicsPreset(machineId, presetId) {
      const preset = MECHATRONICS_PRESETS.find((p) => p.id === presetId);
      if (!preset) return null;
      const next = { ...state.mechatronicsTiers };
      const nextApplied = { ...state.mechatronicsAppliedAt };
      const stamp = typeof performance !== 'undefined' ? performance.now() : Date.now();

      if (!machineId || machineId === 'compare' || machineId === 'all') {
        next.m6242p = normalizeMechatronicsMap(preset.states);
        next.sth5800 = normalizeMechatronicsMap(preset.states);
        nextApplied.m6242p = stamp;
        nextApplied.sth5800 = stamp;
      } else if (machineId === 'm6242p' || machineId === 'sth5800') {
        next[machineId] = normalizeMechatronicsMap(preset.states);
        nextApplied[machineId] = stamp;
      } else {
        return null;
      }
      this.set({
        mechatronicsTiers: next,
        mechatronicsAppliedAt: nextApplied,
      });
      return preset;
    },

    resetMechatronicsTiers(machineId) {
      const nextTiers = { ...state.mechatronicsTiers };
      const nextApplied = { ...state.mechatronicsAppliedAt };
      const nextYield = { ...state.yieldOverride };
      const nextRetest = { ...state.retestOverride };
      const nextIdx = { ...state.indexTimeSec };
      const targets =
        !machineId || machineId === 'compare' || machineId === 'all'
          ? ['m6242p', 'sth5800']
          : machineId === 'm6242p' || machineId === 'sth5800'
            ? [machineId]
            : [];
      if (targets.length === 0) return;

      const stamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
      for (const mId of targets) {
        nextTiers[mId] = getDefaultMechatronicsMap();
        nextApplied[mId] = stamp;
        nextYield[mId] = null;
        nextRetest[mId] = null;
        nextIdx[mId] = DEFAULT_INDEX_TIME_SEC[mId];
      }
      this.set({
        mechatronicsTiers: nextTiers,
        mechatronicsAppliedAt: nextApplied,
        yieldOverride: nextYield,
        retestOverride: nextRetest,
        indexTimeSec: nextIdx,
      });
    },

    applyMechatronicsToSim(machineId) {
      const targets =
        !machineId || machineId === 'compare' || machineId === 'all'
          ? ['m6242p', 'sth5800']
          : machineId === 'm6242p' || machineId === 'sth5800'
            ? [machineId]
            : [];
      if (targets.length === 0) return null;

      const nextIdx = { ...state.indexTimeSec };
      const nextYield = { ...state.yieldOverride };
      const nextRetest = { ...state.retestOverride };
      const nextApplied = { ...state.mechatronicsAppliedAt };
      const stamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
      let lastResult = null;

      for (const mId of targets) {
        const res = evaluateMechatronicsConfig(mId, state.mechatronicsTiers[mId], {
          testTimeSec: state.testTimeSec,
          parallelism: state.parallelism,
          temperature: state.temperature,
        });
        nextIdx[mId] = clampIndexTime(res.current.indexTimeSec, DEFAULT_INDEX_TIME_SEC[mId]);
        nextYield[mId] = res.current.yieldPct;
        nextRetest[mId] = res.current.retestPct;
        nextApplied[mId] = stamp;
        lastResult = res;
      }

      this.set({
        timingMode: 'physics',
        indexTimeSec: nextIdx,
        yieldOverride: nextYield,
        retestOverride: nextRetest,
        mechatronicsAppliedAt: nextApplied,
      });
      return lastResult;
    },

    applyMechatronicsPresetAndCommit(machineId, presetId) {
      if (presetId === 'baseline') {
        this.resetMechatronicsTiers(machineId);
      } else {
        const applied = this.applyMechatronicsPreset(machineId, presetId);
        if (!applied) return null;
      }
      return this.applyMechatronicsToSim(machineId);
    },

    jumpToStage(stageIndex) {
      const count = PROCESS_STAGES.length;
      const idx = ((Math.floor(stageIndex) % count) + count) % count;
      const stage = PROCESS_STAGES[idx];

      const boundsM6 = computeStageBounds('m6242p', state);
      const boundsS5 = computeStageBounds('sth5800', state);
      const phaseM6 = (boundsM6[idx] + boundsM6[idx + 1]) * 0.5;
      const phaseS5 = (boundsS5[idx] + boundsS5[idx + 1]) * 0.5;
      const activePhase = state.activeMachine === 'sth5800' ? phaseS5 : phaseM6;

      this.set({
        cyclePhase: activePhase,
        activeStage: idx,
        activeStageId: stage.id,
        activeSubsystemKey: stage.subsystemKey,
        machinePhases: { m6242p: phaseM6, sth5800: phaseS5 },
        machineStages: { m6242p: idx, sth5800: idx },
        metrics: { cycleStep: idx },
      });
      return stage;
    },

    stepStage(delta = 1) {
      this.set({ playing: false });
      return this.jumpToStage(state.activeStage + delta);
    },

    triggerAutoTeaching() {
      if (state.emoStop) return false;
      if (state.activeMachine === 'm6242p') {
        const vTier = state.mechatronicsTiers?.m6242p?.vision_autoteach || 'baseline';
        if (vTier === 'baseline' || vTier === 'removed') {
          return false;
        }
      }
      this.set({ autoTeaching: true });
      return true;
    },

    toggleEmo() {
      const next = !state.emoStop;
      this.set({
        emoStop: next,
        playing: next ? false : state.playing,
        autoTeaching: next ? false : state.autoTeaching,
      });
    },

    subscribe(listener) {
      globalListeners.add(listener);
      return () => globalListeners.delete(listener);
    },

    on(key, listener) {
      if (key === '*') return this.subscribe(listener);
      if (!keyListeners.has(key)) keyListeners.set(key, new Set());
      keyListeners.get(key).add(listener);
      return () => keyListeners.get(key)?.delete(listener);
    },
  };

  // Expose convenient top-level read-only getters on `simState`
  for (const key of Object.keys(state)) {
    Object.defineProperty(store, key, {
      enumerable: true,
      get: () => state[key],
    });
  }

  return store;
}

/**
 * Simulates one or more completed parallel test batches for a given machine
 * using `state.parallelism` (128 | 256 | 512) per cycle.
 */
function advanceMachineBatchMetrics(machineId, currentMetrics, state, completedCycles = 1) {
  const cycles = Math.max(1, Math.floor(completedCycles));
  const batchSize = state.parallelism * cycles;
  const yieldOvr = state.yieldOverride?.[machineId];
  const retestOvr = state.retestOverride?.[machineId];

  let failRate;
  let retestRate;
  if (typeof yieldOvr === 'number' && typeof retestOvr === 'number') {
    const jitter = (Math.random() - 0.5) * 0.002;
    retestRate = Math.max(0.001, retestOvr / 100 + jitter * 0.5);
    failRate = Math.max(0.001, (100 - yieldOvr) / 100 - retestRate * 0.35 + jitter * 0.5);
  } else {
    const tempPenalty = Math.abs(state.temperature - 25) > 100 ? 0.007 : 0;
    failRate = 0.011 + tempPenalty + Math.random() * 0.005;
    retestRate = 0.018 + Math.random() * 0.006;
  }

  const failBatch = Math.round(batchSize * failRate);
  const retestBatch = Math.round(batchSize * retestRate);
  const passBatch = Math.max(0, batchSize - failBatch - retestBatch);

  const passCount = currentMetrics.passCount + passBatch;
  const failCount = currentMetrics.failCount + failBatch;
  const retestCount = currentMetrics.retestCount + retestBatch;
  const totalTested = passCount + failCount + retestCount;
  const yieldPct = totalTested > 0 ? Number(((passCount / totalTested) * 100).toFixed(1)) : 96.5;

  return {
    uph: computeMachineUph(machineId, state),
    tactTimeSec: computeTactTimeSec(machineId, state),
    testTimeSec: state.testTimeSec,
    effectiveIndexSec: computeEffectiveIndexSec(machineId, state),
    parallelism: state.parallelism,
    simClockSec: currentMetrics.simClockSec,
    passCount,
    failCount,
    retestCount,
    totalTested,
    yieldPct,
    cycleCount: currentMetrics.cycleCount + cycles,
  };
}

/**
 * Maps a true physical cycle phase (where Stage 6 spans `testShare` of 0..1) into
 * the canonical 9-equal-slice `0..1` phase expected by 3D model kinematics so every
 * stage animation aligns 1:1 with `stageBounds` in both 'physics' and 'visual' modes.
 */
function remapPhaseForModel(rawPhase, stageIdx, bounds) {
  const start = bounds[stageIdx] ?? stageIdx / PROCESS_STAGES.length;
  const end = bounds[stageIdx + 1] ?? (stageIdx + 1) / PROCESS_STAGES.length;
  const span = Math.max(1e-6, end - start);
  const localU = Math.min(1, Math.max(0, (rawPhase - start) / span));
  return (stageIdx + localU) / PROCESS_STAGES.length;
}

/**
 * Creates a lightweight machine-scoped view over `simState` so both 3D HandlerModels
 * animate at their own independent physical tact times in `compare` mode without
 * requiring any changes inside `model-m6242p` or `model-sth5800`.
 */
function createMachineSimProxy(store, machineId) {
  const rawState = store.get();
  const getModelPhase = () => {
    const rawPhase = rawState.machinePhases[machineId] ?? 0;
    const stageIdx = rawState.machineStages[machineId] ?? 0;
    const bounds = computeStageBounds(machineId, rawState);
    return remapPhaseForModel(rawPhase, stageIdx, bounds);
  };

  const stateView = new Proxy(rawState, {
    get(target, prop, receiver) {
      if (prop === 'cyclePhase') return getModelPhase();
      if (prop === 'activeStage') return target.machineStages[machineId];
      if (prop === 'activeStageId') {
        const s = PROCESS_STAGES[target.machineStages[machineId]];
        return s ? s.id : target.activeStageId;
      }
      if (prop === 'activeTiers') return target.mechatronicsTiers[machineId];
      if (prop === 'appliedAt') return target.mechatronicsAppliedAt[machineId];
      return Reflect.get(target, prop, receiver);
    },
  });

  return new Proxy(store, {
    get(target, prop, receiver) {
      if (prop === 'cyclePhase') return getModelPhase();
      if (prop === 'activeStage') return rawState.machineStages[machineId];
      if (prop === 'activeStageId') {
        const s = PROCESS_STAGES[rawState.machineStages[machineId]];
        return s ? s.id : rawState.activeStageId;
      }
      if (prop === 'activeTiers') return rawState.mechatronicsTiers[machineId];
      if (prop === 'appliedAt') return rawState.mechatronicsAppliedAt[machineId];
      if (prop === 'get') return () => stateView;
      const val = Reflect.get(target, prop, receiver);
      return typeof val === 'function' ? val.bind(target) : val;
    },
  });
}

/**
 * Bootstraps the Dual Memory Test Handler 3D Operating Simulator.
 */
function initApp() {
  const canvas = document.getElementById('scene-canvas');
  const uiRoot = document.getElementById('ui-root');
  const labelsLayer = document.getElementById('labels-layer');

  const simState = createSimState();
  const sharedMaterials = createSharedMaterials();

  const sceneManager = new SceneManager({
    canvas,
    simState,
    onSelect: (id) => {
      simState.set({ selectedId: id });
    },
    onHover: (id) => {
      simState.set({ hoveredId: id });
    },
  });

  // Build both HandlerModels against the shared material library
  const m6242pModel = buildM6242PModel(sharedMaterials);
  const sth5800Model = buildSTH5800Model(sharedMaterials);

  sceneManager.registerMachine('m6242p', m6242pModel);
  sceneManager.registerMachine('sth5800', sth5800Model);

  const machineProxies = {
    m6242p: createMachineSimProxy(simState, 'm6242p'),
    sth5800: createMachineSimProxy(simState, 'sth5800'),
  };

  // Set initial active machine & view mode
  sceneManager.setActiveMachine(simState.activeMachine, { animateCamera: false });
  sceneManager.setViewMode(simState.viewMode);

  const mechatronics = {
    modules: MECHATRONICS_MODULES,
    presets: MECHATRONICS_PRESETS,
    tiers: MECHATRONICS_TIERS,
    tierOrder: MECHATRONICS_TIER_ORDER,
    evaluate: evaluateMechatronicsConfig,
  };

  // Build HUD & interactive controls
  const uiManager = new UIManager({
    container: uiRoot,
    labelsLayer,
    sceneManager,
    simState,
    machines: MACHINES,
    moduleCatalog: MODULE_CATALOG,
    moduleGroups: MODULE_GROUPS,
    stages: PROCESS_STAGES,
    cameraPresets: CAMERA_PRESETS,
    comparisonMatrix: COMPARISON_MATRIX,
    encyclopedia: HANDLER_ENCYCLOPEDIA,
    timingPresets: TIMING_PRESETS,
    stockerRoles: STOCKER_ROLES,
    stockerPresets: STOCKER_PRESETS,
    mechatronics,
  });

  // Reactive simState -> SceneManager bindings
  simState.on('activeMachine', (mode) => {
    sceneManager.setActiveMachine(mode, { animateCamera: true });
    // Sync top-level phase/stage pointer to the newly focused machine
    const s = simState.get();
    const focusId = mode === 'sth5800' ? 'sth5800' : 'm6242p';
    const stageIdx = s.machineStages[focusId] ?? 0;
    const stage = PROCESS_STAGES[stageIdx] || PROCESS_STAGES[0];
    simState.set({
      cyclePhase: s.machinePhases[focusId] ?? 0,
      activeStage: stageIdx,
      activeStageId: stage.id,
      activeSubsystemKey: stage.subsystemKey,
      metrics: { cycleStep: stageIdx },
    });
  });

  simState.on('viewMode', (mode) => {
    sceneManager.setViewMode(mode);
  });

  simState.on('autoOrbit', (enabled) => {
    sceneManager.setAutoOrbit(enabled);
  });

  simState.on('emoStop', (emo) => {
    if (emo && simState.playing) {
      simState.set({ playing: false });
    }
  });

  simState.on('docked', (docked) => {
    if (!docked && simState.playing) {
      simState.set({ playing: false });
    }
  });

  simState.on('selectedId', (selectedId) => {
    if (sceneManager.selectedId !== selectedId) {
      sceneManager.selectComponent(selectedId, { focus: false, silent: true });
    }
  });

  // Auto-Teaching interactive 3.2s alignment calibration demo
  let autoTeachTimer = 0;
  simState.on('autoTeaching', (active) => {
    if (active) {
      if (simState.activeMachine === 'm6242p') {
        const vTier = simState.mechatronicsTiers?.m6242p?.vision_autoteach || 'baseline';
        if (vTier === 'baseline' || vTier === 'removed') {
          simState.set({ autoTeaching: false });
          return;
        }
      }
      autoTeachTimer = 0;
      const targetMachine = simState.activeMachine === 'compare' ? 'sth5800' : simState.activeMachine;
      const visionMod = getModuleBySubsystem(targetMachine, 'vision-autoteach');
      if (visionMod) {
        sceneManager.focusOnComponent(visionMod.id, 0.75);
      }
    }
  });

  // Real Physics-Based (Test Time + Index Time) & Visual Cycle Engine
  let telemetryThrottle = 0;

  sceneManager.addUpdatable((dt, store) => {
    const state = store.get();

    // Auto-Teaching convergence readout
    if (state.autoTeaching) {
      autoTeachTimer += dt;
      const t = Math.min(1, autoTeachTimer / 3.2);
      const decay = Math.pow(1 - t, 2.2);
      store.set({
        autoTeachOffset: {
          dx: Number(((Math.sin(autoTeachTimer * 11) * 0.14 + 0.012) * decay + 0.006).toFixed(3)),
          dy: Number(((Math.cos(autoTeachTimer * 9) * 0.12 - 0.009) * decay - 0.005).toFixed(3)),
          dTheta: Number((Math.sin(autoTeachTimer * 7) * 0.18 * decay + 0.003).toFixed(3)),
        },
      });
      if (autoTeachTimer >= 3.2) {
        store.set({ autoTeaching: false });
      }
    }

    // Advance independent per-machine cycle phases when running & docked & not EMO stopped
    if (state.playing && !state.emoStop && state.docked) {
      const scaledDt = dt * state.speed;
      const activeIds =
        state.activeMachine === 'compare' ? ['m6242p', 'sth5800'] : [state.activeMachine];
      const focusId = state.activeMachine === 'sth5800' ? 'sth5800' : 'm6242p';

      let anyWrapped = false;
      let focusStageChanged = false;
      const metricsPatch = {
        cycleTimeSec: state.metrics.cycleTimeSec + scaledDt,
      };

      for (const mId of activeIds) {
        const cycleDur =
          state.timingMode === 'visual'
            ? VISUAL_CYCLE_DURATION_SEC
            : computeTactTimeSec(mId, state);
        const rawPhase = state.machinePhases[mId] + scaledDt / Math.max(0.1, cycleDur);
        const completedCycles = Math.floor(rawPhase);
        const nextPhase = completedCycles >= 1 ? rawPhase % 1.0 : rawPhase;
        const bounds = computeStageBounds(mId, state);
        const nextStageIdx = phaseToStageIndex(nextPhase, bounds);

        if (mId === focusId && nextStageIdx !== state.machineStages[mId]) {
          focusStageChanged = true;
        }

        state.machinePhases[mId] = nextPhase;
        state.machineStages[mId] = nextStageIdx;
        state.metrics[mId].simClockSec += scaledDt;

        if (completedCycles >= 1) {
          anyWrapped = true;
          metricsPatch[mId] = advanceMachineBatchMetrics(
            mId,
            state.metrics[mId],
            state,
            completedCycles
          );
        }
      }

      const focusPhase = state.machinePhases[focusId];
      const focusStageIdx = state.machineStages[focusId];
      const focusStage = PROCESS_STAGES[focusStageIdx] || PROCESS_STAGES[0];
      state.cyclePhase = focusPhase;
      metricsPatch.cycleStep = focusStageIdx;

      telemetryThrottle += dt;
      if (anyWrapped || focusStageChanged || telemetryThrottle >= 0.12) {
        telemetryThrottle = 0;
        store.set({
          cyclePhase: focusPhase,
          activeStage: focusStageIdx,
          activeStageId: focusStage.id,
          activeSubsystemKey: focusStage.subsystemKey,
          metrics: metricsPatch,
        });
      }
    }

    // Update active 3D HandlerModel(s) with independent per-machine cyclePhase & activeStage
    const activeModels = sceneManager.getActiveModels();
    for (const model of activeModels) {
      const proxy = machineProxies[model.id] || store;
      model.update?.(dt, proxy);
    }
  });

  // Project 3D component anchors into 2D floating labels each frame
  sceneManager.onFrame = () => {
    if (uiManager && typeof uiManager.updateLabels === 'function') {
      if (simState.showLabels) {
        uiManager.updateLabels(sceneManager.getProjectedLabelPositions());
      } else {
        uiManager.updateLabels([]);
      }
    }
  };

  // Expose debug handle for automated inspection
  window.__SIM__ = {
    sceneManager,
    simState,
    sharedMaterials,
    models: {
      m6242p: m6242pModel,
      sth5800: sth5800Model,
    },
    uiManager,
    mechatronics,
    specs: {
      MACHINES,
      MODULE_CATALOG,
      PROCESS_STAGES,
      CAMERA_PRESETS,
      COMPARISON_MATRIX,
      HANDLER_ENCYCLOPEDIA,
      TIMING_PRESETS,
      STOCKER_ROLES,
      STOCKER_ROLE_ORDER,
      DEFAULT_STOCKER_CONFIG,
      STOCKER_PRESETS,
    },
  };

  sceneManager.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
